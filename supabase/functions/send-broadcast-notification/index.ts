/**
 * Supabase Edge Function — Broadcast Push Notifications
 * Sends web-push notifications to groups of users:
 *   - all_users      → every user with an active push subscription
 *   - cafe_customers → users who ordered from a specific cafe in the last 30 days
 *   - cafe_reopened  → same as cafe_customers (convenience alias)
 *
 * Required Supabase secrets (same as send-push-notification):
 *   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// ─── Config ──────────────────────────────────────────
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') || 'mailto:contact@mujfoodclub.in';
const VAPID_PUBLIC_KEY = Deno.env.get('VAPID_PUBLIC_KEY') || '';
const VAPID_PRIVATE_KEY = Deno.env.get('VAPID_PRIVATE_KEY') || '';
const DEFAULT_ALLOWED_ORIGINS = ['https://mujfoodclub.in', 'http://localhost:8080', 'http://localhost:5173'];
const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

function resolveCorsOrigin(req: Request): string {
  const origin = req.headers.get('origin') || '';
  const allowlist = ALLOWED_ORIGINS.length > 0 ? ALLOWED_ORIGINS : DEFAULT_ALLOWED_ORIGINS;
  return origin && allowlist.includes(origin) ? origin : allowlist[0];
}

// ─── Crypto helpers (same as send-push-notification) ─
const te = new TextEncoder();

function b64urlEncode(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(s: string): Uint8Array {
  const padded = s + '='.repeat((4 - (s.length % 4)) % 4);
  const bin = atob(padded.replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function concat(...arrs: Uint8Array[]): Uint8Array {
  const len = arrs.reduce((s, a) => s + a.length, 0);
  const out = new Uint8Array(len);
  let off = 0;
  for (const a of arrs) { out.set(a, off); off += a.length; }
  return out;
}

async function vapidAuthHeader(endpoint: string): Promise<string> {
  const pubBytes = b64urlDecode(VAPID_PUBLIC_KEY);
  const x = b64urlEncode(pubBytes.slice(1, 33));
  const y = b64urlEncode(pubBytes.slice(33, 65));

  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', x, y, d: VAPID_PRIVATE_KEY },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  );

  const header = b64urlEncode(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const payload = b64urlEncode(te.encode(JSON.stringify({
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: VAPID_SUBJECT,
  })));

  const unsigned = `${header}.${payload}`;
  const sig = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    te.encode(unsigned),
  );

  return `vapid t=${unsigned}.${b64urlEncode(sig)}, k=${VAPID_PUBLIC_KEY}`;
}

async function encryptPayload(plaintext: string, subPubB64: string, subAuthB64: string): Promise<Uint8Array> {
  const data = te.encode(plaintext);
  const ephemeral = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const serverPub = new Uint8Array(await crypto.subtle.exportKey('raw', ephemeral.publicKey));
  const subPubBytes = b64urlDecode(subPubB64);
  const subPubKey = await crypto.subtle.importKey('raw', subPubBytes, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: subPubKey }, ephemeral.privateKey, 256));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const auth = b64urlDecode(subAuthB64);
  const ikmInfo = concat(te.encode('WebPush: info\0'), subPubBytes, serverPub);
  const sharedKey = await crypto.subtle.importKey('raw', shared, 'HKDF', false, ['deriveBits']);
  const ikm = new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: auth, info: ikmInfo }, sharedKey, 256));
  const ikmKey = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  const cek = new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info: te.encode('Content-Encoding: aes128gcm\0') }, ikmKey, 128));
  const nonce = new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info: te.encode('Content-Encoding: nonce\0') }, ikmKey, 96));
  const padded = concat(data, new Uint8Array([2]));
  const aesKey = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aesKey, padded));
  const rs = new Uint8Array(4);
  new DataView(rs.buffer).setUint32(0, 4096, false);
  return concat(salt, rs, new Uint8Array([65]), serverPub, cipher);
}

async function pushToSubscription(
  sub: { endpoint: string; keys: { p256dh: string; auth: string } },
  payload: string,
): Promise<{ success: boolean; status?: number; error?: string }> {
  try {
    const authHdr = await vapidAuthHeader(sub.endpoint);
    const body = await encryptPayload(payload, sub.keys.p256dh, sub.keys.auth);
    const res = await fetch(sub.endpoint, {
      method: 'POST',
      headers: {
        'Authorization': authHdr,
        'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream',
        'Content-Length': String(body.length),
        'TTL': '86400',
        'Urgency': 'normal',
      },
      body,
    });
    if (res.status === 201 || res.status === 200) return { success: true, status: res.status };
    if (res.status === 410 || res.status === 404) return { success: false, status: res.status, error: 'Subscription expired' };
    return { success: false, status: res.status, error: await res.text() };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : String(err) };
  }
}

// ─── Main handler ────────────────────────────────────
interface BroadcastRequest {
  type: 'promotional' | 'cafe_reopened';
  targetType?: 'all_users' | 'cafe_customers';
  cafeId?: string;
  heading: string;
  content: string;
  data?: Record<string, unknown>;
  url?: string;
}

serve(async (req) => {
  const corsOrigin = resolveCorsOrigin(req);
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': corsOrigin,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    });
  }

  const corsHeaders = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': corsOrigin };

  try {
    const authHeader = req.headers.get('Authorization');
    const jwt = authHeader?.replace(/^Bearer\s+/i, '').trim();
    if (!jwt) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: missing bearer token' }),
        { status: 401, headers: corsHeaders },
      );
    }

    const sb = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const { data: authData, error: authError } = await sb.auth.getUser(jwt);
    const caller = authData?.user;
    if (authError || !caller) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: invalid token' }),
        { status: 401, headers: corsHeaders },
      );
    }

    const { data: profile } = await sb
      .from('profiles')
      .select('id, user_type')
      .eq('id', caller.id)
      .maybeSingle();

    if (profile?.user_type !== 'super_admin') {
      return new Response(
        JSON.stringify({ error: 'Forbidden: super_admin access required' }),
        { status: 403, headers: corsHeaders },
      );
    }

    if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
      return new Response(
        JSON.stringify({ error: 'VAPID keys not configured' }),
        { status: 500, headers: corsHeaders },
      );
    }

    const body: BroadcastRequest = await req.json();
    const { type, targetType, cafeId, heading, content, data, url } = body;

    // ── Determine target user IDs ──────────────
    let userIds: string[] = [];

    if (type === 'cafe_reopened' || targetType === 'cafe_customers') {
      // Get users who ordered from this cafe in the last 30 days
      if (!cafeId) {
        return new Response(
          JSON.stringify({ error: 'cafeId required for cafe_customers / cafe_reopened' }),
          { status: 400, headers: corsHeaders },
        );
      }

      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const { data: orders, error: oErr } = await sb
        .from('orders')
        .select('user_id')
        .eq('cafe_id', cafeId)
        .gte('created_at', thirtyDaysAgo)
        .not('user_id', 'is', null);

      if (oErr) {
        console.error('Error fetching cafe orders:', oErr);
      } else if (orders) {
        const uniqueIds = [...new Set(orders.map((o: any) => o.user_id).filter(Boolean))];
        userIds = uniqueIds as string[];
      }

      console.log(`📢 Broadcast to ${userIds.length} recent customers of cafe ${cafeId}`);
    } else {
      // All users with active push subscriptions
      const { data: subs, error: sErr } = await sb
        .from('push_subscriptions')
        .select('user_id')
        .eq('is_active', true)
        .eq('platform', 'web');

      if (sErr) {
        console.error('Error fetching all subscriptions:', sErr);
      } else if (subs) {
        const uniqueIds = [...new Set(subs.map((s: any) => s.user_id).filter(Boolean))];
        userIds = uniqueIds as string[];
      }

      console.log(`📢 Broadcast to ALL ${userIds.length} subscribed users`);
    }

    if (userIds.length === 0) {
      return new Response(
        JSON.stringify({ success: false, message: 'No target users found', sent: 0 }),
        { status: 200, headers: corsHeaders },
      );
    }

    // ── Fetch subscriptions for target users ───
    // Process in batches of 100 to avoid hitting query limits
    const allSubs: any[] = [];
    for (let i = 0; i < userIds.length; i += 100) {
      const batch = userIds.slice(i, i + 100);
      const { data: rows, error: rErr } = await sb
        .from('push_subscriptions')
        .select('id, token, platform, user_id')
        .in('user_id', batch)
        .eq('is_active', true)
        .eq('platform', 'web');

      if (!rErr && rows) allSubs.push(...rows);
    }

    // Filter valid subscriptions
    const valid = allSubs.filter((s) => {
      try {
        const p = JSON.parse(s.token);
        return p.endpoint && p.keys?.p256dh && p.keys?.auth;
      } catch {
        return false;
      }
    });

    if (valid.length === 0) {
      return new Response(
        JSON.stringify({ success: false, message: 'No valid push subscriptions', sent: 0 }),
        { status: 200, headers: corsHeaders },
      );
    }

    // ── Build payload and send ─────────────────
    const payload = JSON.stringify({
      title: heading || 'Food Club',
      body: content || '',
      data: { ...(data || {}), url: url || '/' },
    });

    console.log(`📤 Broadcasting to ${valid.length} subscriptions`);

    // Fan-out (process in batches of 50 to avoid overwhelming)
    let sent = 0;
    let failed = 0;

    for (let i = 0; i < valid.length; i += 50) {
      const batch = valid.slice(i, i + 50);
      const results = await Promise.allSettled(
        batch.map(async (row: any) => {
          const sub = JSON.parse(row.token);
          const result = await pushToSubscription(sub, payload);
          if (result.status === 410 || result.status === 404) {
            await sb.from('push_subscriptions').update({ is_active: false }).eq('id', row.id);
          }
          return result;
        }),
      );

      for (const r of results) {
        if (r.status === 'fulfilled' && r.value.success) sent++;
        else failed++;
      }
    }

    console.log(`✅ Broadcast done — sent: ${sent}, failed: ${failed}, total: ${valid.length}`);

    return new Response(
      JSON.stringify({ success: true, sent, failed, total: valid.length, targetUsers: userIds.length }),
      { status: 200, headers: corsHeaders },
    );
  } catch (err) {
    console.error('❌ send-broadcast-notification error:', err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : String(err) }),
      { status: 500, headers: corsHeaders },
    );
  }
});

