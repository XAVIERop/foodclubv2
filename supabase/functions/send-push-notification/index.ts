/**
 * Supabase Edge Function — Send Web Push Notifications
 * Uses the standard Web Push protocol (VAPID + aes128gcm).
 * Zero third-party dependencies — only Web Crypto API + fetch.
 *
 * Required Supabase secrets:
 *   VAPID_PUBLIC_KEY   – base64url-encoded uncompressed P-256 public key (65 bytes)
 *   VAPID_PRIVATE_KEY  – base64url-encoded P-256 private scalar (32 bytes)
 *   VAPID_SUBJECT      – mailto: or https: contact URI
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// ────────────────────────────────────────────────────
// Config
// ────────────────────────────────────────────────────
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') || 'mailto:contact@mujfoodclub.in';
const VAPID_PUBLIC_KEY = Deno.env.get('VAPID_PUBLIC_KEY') || '';
const VAPID_PRIVATE_KEY = Deno.env.get('VAPID_PRIVATE_KEY') || '';

// ────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────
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

// ────────────────────────────────────────────────────
// VAPID JWT (ES256)
// ────────────────────────────────────────────────────
async function vapidAuthHeader(
  endpoint: string,
  subject: string,
  pubKeyB64: string,
  privKeyB64: string,
): Promise<string> {
  const pubBytes = b64urlDecode(pubKeyB64); // 65 bytes: 0x04 || x || y
  const x = b64urlEncode(pubBytes.slice(1, 33));
  const y = b64urlEncode(pubBytes.slice(33, 65));

  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', x, y, d: privKeyB64 },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  );

  const header = b64urlEncode(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const payload = b64urlEncode(te.encode(JSON.stringify({
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: subject,
  })));

  const unsigned = `${header}.${payload}`;
  const sig = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    te.encode(unsigned),
  );

  return `vapid t=${unsigned}.${b64urlEncode(sig)}, k=${pubKeyB64}`;
}

// ────────────────────────────────────────────────────
// aes128gcm payload encryption (RFC 8291)
// ────────────────────────────────────────────────────
async function encryptPayload(
  plaintext: string,
  subPubB64: string,
  subAuthB64: string,
): Promise<Uint8Array> {
  const data = te.encode(plaintext);

  // Ephemeral ECDH key pair
  const ephemeral = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits'],
  );
  const serverPub = new Uint8Array(await crypto.subtle.exportKey('raw', ephemeral.publicKey));

  // Subscriber public key
  const subPubBytes = b64urlDecode(subPubB64);
  const subPubKey = await crypto.subtle.importKey(
    'raw', subPubBytes, { name: 'ECDH', namedCurve: 'P-256' }, false, [],
  );

  // Shared secret (ECDH)
  const shared = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'ECDH', public: subPubKey }, ephemeral.privateKey, 256),
  );

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const auth = b64urlDecode(subAuthB64);

  // Step 1: IKM = HKDF(salt=auth, ikm=shared, info="WebPush: info\0" || uaKey || asKey, 32)
  const ikmInfo = concat(te.encode('WebPush: info\0'), subPubBytes, serverPub);
  const sharedKey = await crypto.subtle.importKey('raw', shared, 'HKDF', false, ['deriveBits']);
  const ikm = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: auth, info: ikmInfo }, sharedKey, 256),
  );

  // Step 2: CEK + nonce
  const ikmKey = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  const cek = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'HKDF', hash: 'SHA-256', salt, info: te.encode('Content-Encoding: aes128gcm\0') },
      ikmKey, 128,
    ),
  );
  const nonce = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'HKDF', hash: 'SHA-256', salt, info: te.encode('Content-Encoding: nonce\0') },
      ikmKey, 96,
    ),
  );

  // Pad payload  (plaintext || 0x02)
  const padded = concat(data, new Uint8Array([2]));

  // AES-128-GCM
  const aesKey = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aesKey, padded),
  );

  // aes128gcm header: salt(16) || rs(4) || idlen(1) || keyid(65) || ciphertext
  const rs = new Uint8Array(4);
  new DataView(rs.buffer).setUint32(0, 4096, false);

  return concat(salt, rs, new Uint8Array([65]), serverPub, cipher);
}

// ────────────────────────────────────────────────────
// Send push to one subscription
// ────────────────────────────────────────────────────
interface PushResult {
  success: boolean;
  status?: number;
  error?: string;
}

async function pushToSubscription(
  sub: { endpoint: string; keys: { p256dh: string; auth: string } },
  payload: string,
): Promise<PushResult> {
  try {
    const auth = await vapidAuthHeader(sub.endpoint, VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
    const body = await encryptPayload(payload, sub.keys.p256dh, sub.keys.auth);

    const res = await fetch(sub.endpoint, {
      method: 'POST',
      headers: {
        'Authorization': auth,
        'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream',
        'Content-Length': String(body.length),
        'TTL': '86400',
        'Urgency': 'high',
      },
      body,
    });

    if (res.status === 201 || res.status === 200) return { success: true, status: res.status };
    if (res.status === 410 || res.status === 404) return { success: false, status: res.status, error: 'Subscription expired' };

    const errText = await res.text();
    console.error(`❌ Push endpoint returned ${res.status}: ${errText}`);
    return { success: false, status: res.status, error: errText };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : String(err) };
  }
}

// ────────────────────────────────────────────────────
// Edge Function Handler
// ────────────────────────────────────────────────────
interface NotificationRequest {
  userId?: string;
  cafeId?: string;
  targetRole?: string;    // e.g. 'super_admin' — sends to all users with this user_type
  playerIds?: string[];   // legacy — ignored
  heading: string;
  content: string;
  data?: Record<string, unknown>;
  url?: string;
  notificationType?: string;
}

serve(async (req) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        },
      });
    }

  const corsHeaders = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' };

  try {
    // Validate config
    if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
      console.error('❌ VAPID keys not configured');
      return new Response(
        JSON.stringify({ error: 'VAPID keys not configured. Set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY in Edge Function secrets.' }),
        { status: 500, headers: corsHeaders },
      );
    }

    const body: NotificationRequest = await req.json();
    const { userId, cafeId, targetRole, heading, content, data, url, notificationType } = body;

    // Basic anti-abuse validation for payload/target size.
    const normalizedHeading = String(heading || '').trim();
    const normalizedContent = String(content || '').trim();
    if (!normalizedHeading || !normalizedContent) {
      return new Response(
        JSON.stringify({ error: 'Invalid request: heading and content are required' }),
        { status: 400, headers: corsHeaders },
      );
    }
    if (normalizedHeading.length > 120 || normalizedContent.length > 500) {
      return new Response(
        JSON.stringify({ error: 'Invalid request: heading/content exceed allowed limits' }),
        { status: 400, headers: corsHeaders },
      );
    }
    if (!userId && !cafeId && !targetRole) {
      return new Response(
        JSON.stringify({ error: 'Invalid request: at least one target is required' }),
        { status: 400, headers: corsHeaders },
      );
    }
    if (data && JSON.stringify(data).length > 4000) {
      return new Response(
        JSON.stringify({ error: 'Invalid request: data payload too large' }),
        { status: 400, headers: corsHeaders },
      );
    }

    // Supabase client (service role — bypasses RLS)
    const sb = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    // Require authenticated caller for all notification sends
    const authHeader = req.headers.get('Authorization');
    const jwt = authHeader?.replace(/^Bearer\s+/i, '').trim();
    if (!jwt) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: missing bearer token' }),
        { status: 401, headers: corsHeaders },
      );
    }

    const { data: authData, error: authError } = await sb.auth.getUser(jwt);
    const caller = authData?.user;
    if (authError || !caller) {
      console.error('❌ send-push-notification auth failed:', authError);
      return new Response(
        JSON.stringify({ error: 'Unauthorized: invalid token' }),
        { status: 401, headers: corsHeaders },
      );
    }

    const { data: callerProfile } = await sb
      .from('profiles')
      .select('id, user_type')
      .eq('id', caller.id)
      .single();
    const callerRole = callerProfile?.user_type || 'unknown';

    const notificationData = (data && typeof data === 'object') ? (data as Record<string, unknown>) : undefined;
    const requestedOrderId = typeof notificationData?.order_id === 'string' ? notificationData.order_id : null;

    const isFreshOrder = (createdAt: string | null | undefined) => {
      if (!createdAt) return false;
      const ageMs = Date.now() - new Date(createdAt).getTime();
      return Number.isFinite(ageMs) && ageMs >= 0 && ageMs <= 20 * 60 * 1000;
    };

    const isCallerCafeMember = async (candidateCafeId: string): Promise<boolean> => {
      const { data: ownerProfile } = await sb
        .from('profiles')
        .select('cafe_id, user_type')
        .eq('id', caller.id)
        .maybeSingle();

      const isCafeOwner = ownerProfile?.user_type === 'cafe_owner' && ownerProfile?.cafe_id === candidateCafeId;
      if (isCafeOwner) return true;

      const { data: staffRow } = await sb
        .from('cafe_staff')
        .select('id')
        .eq('user_id', caller.id)
        .eq('cafe_id', candidateCafeId)
        .eq('is_active', true)
        .maybeSingle();
      return !!staffRow;
    };

    // Restrict user-targeted sends:
    // - super_admin can target anyone
    // - user can target self
    // - cafe owner/staff can target a customer only for a valid order in their cafe
    if (userId && callerRole !== 'super_admin' && userId !== caller.id) {
      if (!requestedOrderId) {
        return new Response(
          JSON.stringify({ error: 'Forbidden: cross-user notifications require order context' }),
          { status: 403, headers: corsHeaders },
        );
      }

      const { data: orderRow, error: orderErr } = await sb
        .from('orders')
        .select('id, user_id, cafe_id')
        .eq('id', requestedOrderId)
        .single();

      if (orderErr || !orderRow || orderRow.user_id !== userId) {
        return new Response(
          JSON.stringify({ error: 'Forbidden: invalid order/user mapping for notification' }),
          { status: 403, headers: corsHeaders },
        );
      }

      const isMember = await isCallerCafeMember(orderRow.cafe_id);
      if (!isMember) {
        return new Response(
          JSON.stringify({ error: 'Forbidden: only cafe owner/staff can notify this user for the order' }),
          { status: 403, headers: corsHeaders },
        );
      }
    }

    // Restrict cafe-targeted sends:
    // - super_admin can target any cafe
    // - cafe owner/staff can target their cafe
    // - customer can only send a narrowly scoped "new order for cafe" alert for their fresh own order
    if (cafeId && callerRole !== 'super_admin') {
      const isMember = await isCallerCafeMember(cafeId);
      if (!isMember) {
        const isCustomerNewOrderAlert =
          notificationType === 'new_order_for_cafe' &&
          notificationData?.type === 'new_order' &&
          !!requestedOrderId;

        if (!isCustomerNewOrderAlert) {
          return new Response(
            JSON.stringify({ error: 'Forbidden: only cafe owner/staff can target this cafe' }),
            { status: 403, headers: corsHeaders },
          );
        }

        const { data: orderRow, error: orderErr } = await sb
          .from('orders')
          .select('id, user_id, cafe_id, created_at')
          .eq('id', requestedOrderId)
          .single();

        if (
          orderErr ||
          !orderRow ||
          orderRow.user_id !== caller.id ||
          orderRow.cafe_id !== cafeId ||
          !isFreshOrder(orderRow.created_at)
        ) {
          return new Response(
            JSON.stringify({ error: 'Forbidden: invalid customer new-order alert request' }),
            { status: 403, headers: corsHeaders },
          );
        }
      }
    }

    // Restrict role-targeted fanout; allow a tightly-scoped customer-triggered ops alert
    // only for a freshly created order owned by the caller.
    if (targetRole && callerRole !== 'super_admin') {
      const requestedCafeId = typeof notificationData?.cafe_id === 'string' ? notificationData.cafe_id : null;
      const isAllowedOpsAlert =
        targetRole === 'super_admin' &&
        notificationType === 'new_order_ops' &&
        notificationData?.type === 'new_order_ops' &&
        !!requestedOrderId;

      if (!isAllowedOpsAlert) {
        console.warn('⚠️ Blocked role-targeted notification attempt', {
          callerId: caller.id,
          callerRole,
          targetRole,
          notificationType,
        });
        return new Response(
          JSON.stringify({ error: 'Forbidden: only super_admin can target roles' }),
          { status: 403, headers: corsHeaders },
        );
      }

      const { data: orderRow, error: orderErr } = await sb
        .from('orders')
        .select('id, user_id, cafe_id, created_at, status')
        .eq('id', requestedOrderId)
        .single();

      if (orderErr || !orderRow) {
        console.warn('⚠️ Blocked ops alert: order not found', {
          callerId: caller.id,
          orderId: requestedOrderId,
          orderErr,
        });
        return new Response(
          JSON.stringify({ error: 'Forbidden: order not found for ops alert' }),
          { status: 403, headers: corsHeaders },
        );
      }

      const orderAgeMs = Date.now() - new Date(orderRow.created_at).getTime();
      const isFreshOrderWindow = Number.isFinite(orderAgeMs) && orderAgeMs >= 0 && orderAgeMs <= 20 * 60 * 1000;
      const sameCaller = orderRow.user_id === caller.id;
      const cafeMatches = !requestedCafeId || requestedCafeId === orderRow.cafe_id;

      if (!sameCaller || !cafeMatches || !isFreshOrderWindow) {
        console.warn('⚠️ Blocked ops alert due to ownership/freshness checks', {
          callerId: caller.id,
          orderId: requestedOrderId,
          sameCaller,
          cafeMatches,
          isFreshOrder: isFreshOrderWindow,
          orderAgeMs,
        });
        return new Response(
          JSON.stringify({ error: 'Forbidden: invalid ops alert request' }),
          { status: 403, headers: corsHeaders },
        );
      }
    }

    // Collect push subscriptions
    const subs: any[] = [];

    if (userId) {
      const { data: rows, error } = await sb
        .from('push_subscriptions')
        .select('id, token, platform, preferences, user_id, updated_at, created_at')
        .eq('user_id', userId)
        .eq('is_active', true);

      if (error) console.error('Error fetching user subscriptions:', error);
      else if (rows) subs.push(...rows);
    }

    if (cafeId) {
      // Collect user IDs from cafe_staff AND cafe owners
      const cafeUserIds = new Set<string>();

      // 1. Cafe staff
      const { data: staff, error: sErr } = await sb
        .from('cafe_staff')
        .select('user_id')
        .eq('cafe_id', cafeId)
        .eq('is_active', true);

      if (sErr) {
        console.error('Error fetching cafe staff:', sErr);
      } else if (staff) {
        staff.forEach((s: any) => { if (s.user_id) cafeUserIds.add(s.user_id); });
      }

      // 2. Cafe owner (from profiles — may not be in cafe_staff)
      const { data: owners, error: oErr } = await sb
        .from('profiles')
        .select('id')
        .eq('cafe_id', cafeId)
        .eq('user_type', 'cafe_owner');

      if (oErr) {
        console.error('Error fetching cafe owner:', oErr);
      } else if (owners) {
        owners.forEach((o: any) => cafeUserIds.add(o.id));
      }

      console.log(`🏪 Cafe ${cafeId}: found ${cafeUserIds.size} user(s) (staff + owner)`);

      if (cafeUserIds.size > 0) {
        const ids = Array.from(cafeUserIds);
        const { data: rows, error: rErr } = await sb
          .from('push_subscriptions')
          .select('id, token, platform, preferences, user_id, updated_at, created_at')
          .in('user_id', ids)
          .eq('is_active', true);

        if (rErr) console.error('Error fetching cafe subscriptions:', rErr);
        else if (rows) subs.push(...rows);
      }
    }

    // Target by role (e.g. 'super_admin') — sends to all users with that user_type
    if (targetRole) {
      console.log(`🎯 Targeting users with role: ${targetRole}`);
      const { data: roleUsers, error: roleErr } = await sb
        .from('profiles')
        .select('id')
        .eq('user_type', targetRole);

      if (roleErr) {
        console.error('Error fetching role users:', roleErr);
      } else if (roleUsers && roleUsers.length > 0) {
        const roleIds = roleUsers.map((u: any) => u.id);
        console.log(`🎯 Found ${roleIds.length} user(s) with role ${targetRole}`);
        const { data: rows, error: rErr } = await sb
          .from('push_subscriptions')
          .select('id, token, platform, preferences, user_id, updated_at, created_at')
          .in('user_id', roleIds)
          .eq('is_active', true);

        if (rErr) console.error('Error fetching role subscriptions:', rErr);
        else if (rows) subs.push(...rows);
      }
    }

    // Deduplicate subscriptions (a user could match multiple targeting criteria)
    const seenIds = new Set<string>();
    const dedupedSubs = subs.filter((s) => {
      if (seenIds.has(s.id)) return false;
      seenIds.add(s.id);
      return true;
    });

    // CRITICAL: Keep only the MOST RECENT subscription per ENDPOINT.
    // This prevents duplicate notifications to the same browser (race condition rows)
    // while allowing multi-device notifications (different endpoints = different devices).
    const latestPerEndpoint = new Map<string, any>();
    for (const s of dedupedSubs) {
      try {
        const parsed = JSON.parse(s.token);
        const ep = parsed.endpoint || s.id; // fallback to sub id
        const existing = latestPerEndpoint.get(ep);
        if (!existing) {
          latestPerEndpoint.set(ep, s);
              } else {
          // Keep the one with the later updated_at / created_at
          const existingTime = existing.updated_at || existing.created_at || '';
          const newTime = s.updated_at || s.created_at || '';
          if (newTime > existingTime) {
            latestPerEndpoint.set(ep, s);
          }
        }
      } catch {
        // Can't parse token — include it anyway (will be filtered by valid check below)
        latestPerEndpoint.set(s.id, s);
      }
    }
    const uniqueSubs = Array.from(latestPerEndpoint.values());
    console.log(`📊 Dedup: ${subs.length} total → ${dedupedSubs.length} unique IDs → ${uniqueSubs.length} unique endpoints`);

    // Keep only valid web-push subscriptions
    const valid = uniqueSubs.filter((s) => {
      if (s.platform !== 'web') return false;

      // Check preference opt-out
      if (notificationType && s.preferences) {
        if ((s.preferences as Record<string, boolean>)[notificationType] === false) return false;
      }

      try {
        const p = JSON.parse(s.token);
        return p.endpoint && p.keys?.p256dh && p.keys?.auth;
      } catch {
        return false;
      }
    });

    if (valid.length === 0) {
      console.log('ℹ️ No valid web-push subscriptions found');
      return new Response(
        JSON.stringify({ success: false, message: 'No active subscriptions found', sent: 0 }),
        { status: 200, headers: corsHeaders },
      );
    }

    // Build the notification payload the service worker will receive
    const payload = JSON.stringify({
      title: heading || 'MUJ Food Club',
      body: content || '',
      data: { ...(data || {}), url },
    });

    console.log(`📤 Sending web push to ${valid.length} subscription(s)`);

    // Fan-out
    const results = await Promise.allSettled(
      valid.map(async (row) => {
        const sub = JSON.parse(row.token);
        const result = await pushToSubscription(sub, payload);

        // Deactivate expired/invalid subscriptions
        if (result.status === 410 || result.status === 404) {
          console.log(`🗑️ Deactivating expired subscription ${row.id}`);
          await sb.from('push_subscriptions').update({ is_active: false }).eq('id', row.id);
        }

        return result;
      }),
    );

    const sent = results.filter((r) => r.status === 'fulfilled' && (r as PromiseFulfilledResult<PushResult>).value.success).length;
    const failed = results.length - sent;

    console.log(`✅ Web push done — sent: ${sent}, failed: ${failed}`);

    // Update last_notification_sent_at
    if (userId) {
      await sb
        .from('push_subscriptions')
        .update({ last_notification_sent_at: new Date().toISOString() })
        .eq('user_id', userId)
        .eq('is_active', true);
    }

    return new Response(
      JSON.stringify({ success: true, sent, failed, total: valid.length }),
      { status: 200, headers: corsHeaders },
    );
  } catch (err) {
    console.error('❌ send-push-notification error:', err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : String(err) }),
      { status: 500, headers: corsHeaders },
    );
  }
});
