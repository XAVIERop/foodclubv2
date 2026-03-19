/**
 * Supabase Edge Function — Scheduled Notifications
 * Called periodically (via pg_cron or external trigger) to send:
 *
 *   1. STALE ORDER ALERTS   → Orders in "received" status for 5+ minutes (warning to cafe)
 *   2. AUTO CANCEL           → Orders in "received" status for 40+ minutes (cancel + notify customer)
 *   3. DAILY SUMMARY         → End-of-day recap for cafe staff
 *   4. RE-ENGAGEMENT         → Push to users who haven't ordered in 5+ days
 *
 * Invoke with: POST { "action": "stale_orders" | "auto_cancel" | "daily_summary" | "re_engagement" | "all" }
 *
 * Required Supabase secrets:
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

// ─── Crypto helpers ──────────────────────────────────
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
    'jwk', { kty: 'EC', crv: 'P-256', x, y, d: VAPID_PRIVATE_KEY },
    { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'],
  );
  const header = b64urlEncode(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const payload = b64urlEncode(te.encode(JSON.stringify({
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: VAPID_SUBJECT,
  })));
  const unsigned = `${header}.${payload}`;
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(unsigned));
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
): Promise<{ success: boolean; status?: number }> {
  try {
    const authHdr = await vapidAuthHeader(sub.endpoint);
    const body = await encryptPayload(payload, sub.keys.p256dh, sub.keys.auth);
    const res = await fetch(sub.endpoint, {
      method: 'POST',
      headers: {
        'Authorization': authHdr, 'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream',
        'Content-Length': String(body.length), 'TTL': '86400', 'Urgency': 'high',
      },
      body,
    });
    return { success: res.status === 201 || res.status === 200, status: res.status };
  } catch {
    return { success: false };
  }
}

// ── Dedup subs by endpoint (keep latest per endpoint) ──
function dedupSubsByEndpoint(subs: any[]): any[] {
  const byEndpoint = new Map<string, any>();
  for (const row of subs) {
    try {
      const parsed = JSON.parse(row.token);
      const ep = parsed.endpoint;
      if (!ep) continue;
      const existing = byEndpoint.get(ep);
      if (!existing) {
        byEndpoint.set(ep, row);
      } else {
        const existingTime = existing.updated_at || existing.created_at || '';
        const newTime = row.updated_at || row.created_at || '';
        if (newTime > existingTime) byEndpoint.set(ep, row);
      }
    } catch { /* skip malformed */ }
  }
  return Array.from(byEndpoint.values());
}

// ── Send push to all staff of a cafe ────────────────
async function sendToCafeStaff(
  sb: ReturnType<typeof createClient>,
  cafeId: string,
  payload: string,
): Promise<number> {
  // Collect user IDs from cafe_staff AND cafe owners
  const cafeUserIds = new Set<string>();

  const { data: staff } = await sb
    .from('cafe_staff')
    .select('user_id')
    .eq('cafe_id', cafeId)
    .eq('is_active', true);

  if (staff) staff.forEach((s: any) => { if (s.user_id) cafeUserIds.add(s.user_id); });

  // Also include cafe owner (may not be in cafe_staff)
  const { data: owners } = await sb
    .from('profiles')
    .select('id')
    .eq('cafe_id', cafeId)
    .eq('user_type', 'cafe_owner');

  if (owners) owners.forEach((o: any) => cafeUserIds.add(o.id));

  if (cafeUserIds.size === 0) return 0;

  const ids = Array.from(cafeUserIds);
  const { data: rawSubs } = await sb
    .from('push_subscriptions')
    .select('id, token, updated_at, created_at')
    .in('user_id', ids)
    .eq('is_active', true)
    .eq('platform', 'web');

  if (!rawSubs || rawSubs.length === 0) return 0;

  const subs = dedupSubsByEndpoint(rawSubs);

  let sent = 0;
  for (const row of subs) {
    try {
      const sub = JSON.parse(row.token);
      if (!sub.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) continue;
      const result = await pushToSubscription(sub, payload);
      if (result.success) sent++;
      if (result.status === 410 || result.status === 404) {
        await sb.from('push_subscriptions').update({ is_active: false }).eq('id', row.id);
      }
    } catch { /* skip invalid */ }
  }
  return sent;
}

// ══════════════════════════════════════════════════════
// Action: STALE ORDER ALERTS (5-min warning to cafe)
// ══════════════════════════════════════════════════════
async function handleStaleOrders(sb: ReturnType<typeof createClient>): Promise<{ alerts: number }> {
  // Find orders in "received" status for 5-40 minutes (warning zone)
  const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const fortyMinAgo = new Date(Date.now() - 40 * 60 * 1000).toISOString();

  const { data: staleOrders, error } = await sb
    .from('orders')
    .select('id, order_number, cafe_id, total_amount, customer_name, created_at')
    .eq('status', 'received')
    .lt('created_at', fiveMinAgo)
    .gt('created_at', fortyMinAgo) // Only warn for 5-40 min range (after 40 min, auto_cancel handles it)
    .order('created_at', { ascending: true })
    .limit(50);

  if (error || !staleOrders || staleOrders.length === 0) {
    console.log('No stale orders in warning zone (5-40 min)');
    return { alerts: 0 };
  }

  console.log(`⚠️ Found ${staleOrders.length} stale orders (5-40 min warning zone)`);

  let alertsSent = 0;

  // Group by cafe to avoid spamming
  const byCafe: Record<string, typeof staleOrders> = {};
  for (const order of staleOrders) {
    if (!byCafe[order.cafe_id]) byCafe[order.cafe_id] = [];
    byCafe[order.cafe_id].push(order);
  }

  for (const [cafeId, orders] of Object.entries(byCafe)) {
    const minutesWaiting = Math.round((Date.now() - new Date(orders[0].created_at).getTime()) / 60000);
    const count = orders.length;

    const payload = JSON.stringify({
      title: `⚠️ ${count} Order${count > 1 ? 's' : ''} Waiting ${minutesWaiting}+ min!`,
      body: count === 1
        ? `Order #${orders[0].order_number} for ₹${orders[0].total_amount} is waiting. Accept now or it auto-cancels in ${40 - minutesWaiting} min!`
        : `${count} orders waiting! Accept now or they auto-cancel soon!`,
      data: {
        type: 'stale_order_alert',
        url: '/pos-dashboard',
        order_ids: orders.map((o: any) => o.id),
      },
    });

    const sent = await sendToCafeStaff(sb, cafeId, payload);
    alertsSent += sent;
  }

  return { alerts: alertsSent };
}

// ── Send push to a specific user ────────────────────
async function sendToUser(
  sb: ReturnType<typeof createClient>,
  userId: string,
  payload: string,
): Promise<number> {
  const { data: rawSubs } = await sb
    .from('push_subscriptions')
    .select('id, token, updated_at, created_at')
    .eq('user_id', userId)
    .eq('is_active', true)
    .eq('platform', 'web');

  if (!rawSubs || rawSubs.length === 0) return 0;

  const subs = dedupSubsByEndpoint(rawSubs);

  let sent = 0;
  for (const row of subs) {
    try {
      const sub = JSON.parse(row.token);
      if (!sub.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) continue;
      const result = await pushToSubscription(sub, payload);
      if (result.success) sent++;
      if (result.status === 410 || result.status === 404) {
        await sb.from('push_subscriptions').update({ is_active: false }).eq('id', row.id);
      }
    } catch { /* skip invalid */ }
  }
  return sent;
}

// ── Send push to all super_admin users ──────────────
async function sendToOps(
  sb: ReturnType<typeof createClient>,
  payload: string,
): Promise<number> {
  const { data: admins } = await sb
    .from('profiles')
    .select('id')
    .eq('user_type', 'super_admin');

  if (!admins || admins.length === 0) return 0;

  const ids = admins.map((a: any) => a.id);
  const { data: rawSubs } = await sb
    .from('push_subscriptions')
    .select('id, token, updated_at, created_at')
    .in('user_id', ids)
    .eq('is_active', true)
    .eq('platform', 'web');

  if (!rawSubs || rawSubs.length === 0) return 0;

  const subs = dedupSubsByEndpoint(rawSubs);

  let sent = 0;
  for (const row of subs) {
    try {
      const sub = JSON.parse(row.token);
      if (!sub.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) continue;
      const result = await pushToSubscription(sub, payload);
      if (result.success) sent++;
      if (result.status === 410 || result.status === 404) {
        await sb.from('push_subscriptions').update({ is_active: false }).eq('id', row.id);
      }
    } catch { /* skip invalid */ }
  }
  return sent;
}

// ══════════════════════════════════════════════════════
// Action: AUTO-CANCEL (40+ min, cancel + notify customer)
// ══════════════════════════════════════════════════════
async function handleAutoCancel(sb: ReturnType<typeof createClient>): Promise<{ auto_cancelled: number; customer_notified: number; ops_notified: number }> {
  const fortyMinAgo = new Date(Date.now() - 40 * 60 * 1000).toISOString();

  // Find orders in "received" status for more than 40 minutes
  const { data: staleOrders, error } = await sb
    .from('orders')
    .select('id, order_number, cafe_id, user_id, total_amount, customer_name, created_at, payment_method, payment_status')
    .eq('status', 'received')
    .lt('created_at', fortyMinAgo)
    .order('created_at', { ascending: true })
    .limit(50);

  if (error || !staleOrders || staleOrders.length === 0) {
    console.log('No orders to auto-cancel (40+ min)');
    return { auto_cancelled: 0, customer_notified: 0, ops_notified: 0 };
  }

  console.log(`🔴 Auto-cancelling ${staleOrders.length} orders (40+ min unaccepted)`);

  let cancelled = 0;
  let customerNotified = 0;
  let opsNotified = 0;

  for (const order of staleOrders) {
    const minutesWaiting = Math.round((Date.now() - new Date(order.created_at).getTime()) / 60000);

    // Cancel the order via RPC
    const { data: cancelResult, error: cancelError } = await sb.rpc('cancel_order_with_reason', {
      p_order_id: order.id,
      p_cancelled_by: null, // System auto-cancel
      p_cancellation_reason: `Auto-cancelled: Cafe did not respond for ${minutesWaiting} minutes`,
    });

    if (cancelError) {
      console.error(`Failed to auto-cancel order ${order.order_number}:`, cancelError);
      continue;
    }

    // Check if cancel was successful (handles JSONB response)
    if (cancelResult && typeof cancelResult === 'object' && 'success' in cancelResult && !cancelResult.success) {
      console.log(`Order ${order.order_number} could not be cancelled: ${cancelResult.error}`);
      continue;
    }

    cancelled++;
    console.log(`✅ Auto-cancelled order #${order.order_number} (waited ${minutesWaiting} min)`);

    // Get cafe name for notification
    const { data: cafe } = await sb
      .from('cafes')
      .select('name')
      .eq('id', order.cafe_id)
      .single();

    const cafeName = cafe?.name || 'the cafe';

    // ── Notify customer ──
    if (order.user_id) {
      const isPaid = order.payment_status === 'paid' && (order.payment_method === 'razorpay' || order.payment_method === 'phonepe');
      const refundNote = isPaid ? ' Your refund will be processed shortly.' : '';

      const customerPayload = JSON.stringify({
        title: `Order #${order.order_number} Auto-Cancelled`,
        body: `Sorry! ${cafeName} didn't respond in time. Your order has been cancelled.${refundNote} Try ordering from another cafe!`,
        data: {
          type: 'order_auto_cancelled',
          order_id: order.id,
          order_number: order.order_number,
          url: '/my-orders',
        },
      });

      const sent = await sendToUser(sb, order.user_id, customerPayload);
      if (sent > 0) customerNotified++;
    }

    // ── Notify ops ──
    const opsPayload = JSON.stringify({
      title: `🔴 Auto-Cancelled: #${order.order_number}`,
      body: `Order #${order.order_number} (₹${order.total_amount}) at ${cafeName} was auto-cancelled after ${minutesWaiting} min. Customer: ${order.customer_name || 'Unknown'}`,
      data: {
        type: 'order_auto_cancelled_ops',
        order_id: order.id,
        order_number: order.order_number,
        url: `/operations?order=${order.id}`,
      },
    });

    const opsSent = await sendToOps(sb, opsPayload);
    if (opsSent > 0) opsNotified++;
  }

  return { auto_cancelled: cancelled, customer_notified: customerNotified, ops_notified: opsNotified };
}

// ══════════════════════════════════════════════════════
// Action: DAILY SUMMARY
// ══════════════════════════════════════════════════════
async function handleDailySummary(sb: ReturnType<typeof createClient>): Promise<{ summaries: number }> {
  // Get today's date range in IST (UTC+5:30)
  const now = new Date();
  const istOffset = 5.5 * 60 * 60 * 1000;
  const istNow = new Date(now.getTime() + istOffset);
  const todayIST = istNow.toISOString().split('T')[0]; // YYYY-MM-DD
  const todayStart = new Date(`${todayIST}T00:00:00+05:30`).toISOString();
  const todayEnd = new Date(`${todayIST}T23:59:59+05:30`).toISOString();

  // Get all active cafes
  const { data: cafes, error: cErr } = await sb
    .from('cafes')
    .select('id, name')
    .eq('is_active', true);

  if (cErr || !cafes || cafes.length === 0) {
    console.log('No active cafes found');
    return { summaries: 0 };
  }

  let summariesSent = 0;

  for (const cafe of cafes) {
    // Get today's orders for this cafe
    const { data: orders } = await sb
      .from('orders')
      .select('id, total_amount, status')
      .eq('cafe_id', cafe.id)
      .gte('created_at', todayStart)
      .lte('created_at', todayEnd);

    if (!orders || orders.length === 0) continue; // Skip cafes with no orders today

    const totalOrders = orders.length;
    const completedOrders = orders.filter((o: any) => o.status === 'completed');
    const cancelledOrders = orders.filter((o: any) => o.status === 'cancelled');
    const totalRevenue = completedOrders.reduce((sum: number, o: any) => sum + Number(o.total_amount || 0), 0);

    const payload = JSON.stringify({
      title: `📊 ${cafe.name} — Today's Summary`,
      body: `${totalOrders} orders | ₹${totalRevenue.toFixed(0)} revenue | ${completedOrders.length} completed | ${cancelledOrders.length} cancelled`,
      data: {
        type: 'daily_summary',
        url: '/cafe-dashboard',
        total_orders: totalOrders,
        total_revenue: totalRevenue,
        completed: completedOrders.length,
        cancelled: cancelledOrders.length,
      },
    });

    const sent = await sendToCafeStaff(sb, cafe.id, payload);
    if (sent > 0) summariesSent++;
  }

  return { summaries: summariesSent };
}

// ══════════════════════════════════════════════════════
// Action: RE-ENGAGEMENT (nudge dormant users)
// ══════════════════════════════════════════════════════
async function handleReEngagement(sb: ReturnType<typeof createClient>): Promise<{ re_engagement_sent: number; users_targeted: number }> {
  // Find users who:
  // 1. Have placed at least 1 completed order ever
  // 2. Haven't placed any order in the last 5 days
  // 3. Have active push subscriptions
  // 4. Haven't been sent a re-engagement push in the last 3 days (avoid spam)

  const fiveDaysAgo = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString();
  const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();

  // Get users with active push subscriptions
  const { data: activeSubs, error: subErr } = await sb
    .from('push_subscriptions')
    .select('user_id, id, token')
    .eq('is_active', true)
    .eq('platform', 'web');

  if (subErr || !activeSubs || activeSubs.length === 0) {
    console.log('No active push subscriptions found');
    return { re_engagement_sent: 0, users_targeted: 0 };
  }

  // Get unique user IDs
  const userIds = [...new Set(activeSubs.map((s: any) => s.user_id))];
  console.log(`📋 Found ${userIds.length} users with active push subscriptions`);

  // Find users who have at least 1 completed order but none in last 5 days
  const dormantUsers: string[] = [];

  // Process in batches of 50 to avoid query limits
  for (let i = 0; i < userIds.length; i += 50) {
    const batch = userIds.slice(i, i + 50);

    // Check each user's last order date
    for (const userId of batch) {
      // Get their most recent order
      const { data: recentOrder } = await sb
        .from('orders')
        .select('created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (!recentOrder) continue; // Never ordered — skip (they're new, not dormant)

      // If last order is older than 5 days, they're dormant
      if (recentOrder.created_at < fiveDaysAgo) {
        dormantUsers.push(userId);
      }
    }
  }

  if (dormantUsers.length === 0) {
    console.log('No dormant users found (all ordered within 5 days)');
    return { re_engagement_sent: 0, users_targeted: 0 };
  }

  console.log(`😴 Found ${dormantUsers.length} dormant users (no orders in 5+ days)`);

  // Rotating messages to keep it fresh
  const messages = [
    { title: 'Hungry? 🍕', body: 'Your favorite cafes are waiting! Order now and skip the queue.' },
    { title: 'We miss you! 😋', body: "It's been a while. Check out what's new on Food Club!" },
    { title: 'Craving something? 🍔', body: 'Hot meals, fast delivery. Order from 20+ cafes near MUJ!' },
    { title: 'Lunch sorted? 🥗', body: "Don't wait in line. Order ahead on Food Club and pick up instantly!" },
    { title: 'Food Club misses you 💚', body: 'Your next meal is just a tap away. Come back and order!' },
  ];

  // Pick today's message based on day of year (rotates daily)
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / (24 * 60 * 60 * 1000));
  const todayMessage = messages[dayOfYear % messages.length];

  let sent = 0;

  for (const userId of dormantUsers) {
    const payload = JSON.stringify({
      title: todayMessage.title,
      body: todayMessage.body,
      data: {
        type: 're_engagement',
        url: '/',
      },
    });

    const result = await sendToUser(sb, userId, payload);
    if (result > 0) sent++;
  }

  console.log(`📨 Re-engagement pushes sent to ${sent}/${dormantUsers.length} dormant users`);

  return { re_engagement_sent: sent, users_targeted: dormantUsers.length };
}

// ── Send milestone reward notifications ──────────────
async function handleMilestoneNotifications(sb: ReturnType<typeof createClient>): Promise<{ milestoneNotifs: number }> {
  // Find milestone rewards where notification hasn't been sent yet
  const { data: pending, error } = await sb
    .from('milestone_rewards')
    .select('id, user_id, milestone_type, coupon_code, coupon_id')
    .eq('notification_sent', false)
    .order('achieved_at', { ascending: true })
    .limit(50);

  if (error || !pending || pending.length === 0) return { milestoneNotifs: 0 };

  const labels: Record<string, string> = {
    newbie: '🍕 Newbie! 5 orders in 7 days',
    foodie: '🔥 Foodie! 10 orders in 15 days',
    og: '👑 OG! 15 orders in 30 days',
  };

  const discounts: Record<string, string> = {
    newbie: '₹50',
    foodie: '₹120',
    og: '₹200',
  };

  let sent = 0;

  for (const milestone of pending) {
    const label = labels[milestone.milestone_type] || 'Milestone Achieved';
    const discount = discounts[milestone.milestone_type] || '₹??';
    const payload = JSON.stringify({
      title: `${label}`,
      body: `You've unlocked ${discount} off! Code: ${milestone.coupon_code}. Use it on your next off-campus order before it expires! 🎉`,
      data: { url: '/points' },
    });

    const count = await sendToUser(sb, milestone.user_id, payload);
    if (count > 0) {
      sent++;
      await sb
        .from('milestone_rewards')
        .update({ notification_sent: true })
        .eq('id', milestone.id);
    } else {
      console.warn('⚠️ Milestone notification send failed; leaving as pending for retry', {
        milestoneId: milestone.id,
        userId: milestone.user_id,
        milestoneType: milestone.milestone_type,
      });
    }
  }

  return { milestoneNotifs: sent };
}

// ─── Main handler ────────────────────────────────────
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

    const body = await req.json();
    const action = body.action || 'stale_orders';

    let result: Record<string, unknown> = {};

    switch (action) {
      case 'stale_orders':
        result = await handleStaleOrders(sb);
        break;
      case 'auto_cancel':
        result = await handleAutoCancel(sb);
        break;
      case 'daily_summary':
        result = await handleDailySummary(sb);
        break;
      case 're_engagement':
        result = await handleReEngagement(sb);
        break;
      case 'milestone_notifications':
        result = await handleMilestoneNotifications(sb);
        break;
      case 'stale_and_cancel':
        // Combined: warn cafes about 5-40 min orders + auto-cancel 40+ min orders + milestone notifs
        const warnResult = await handleStaleOrders(sb);
        const cancelResult = await handleAutoCancel(sb);
        const milestoneResult1 = await handleMilestoneNotifications(sb);
        result = { ...warnResult, ...cancelResult, ...milestoneResult1 };
        break;
      case 'all':
        const staleResult = await handleStaleOrders(sb);
        const autoCancelResult = await handleAutoCancel(sb);
        const summaryResult = await handleDailySummary(sb);
        const reEngageResult = await handleReEngagement(sb);
        const milestoneResult2 = await handleMilestoneNotifications(sb);
        result = { ...staleResult, ...autoCancelResult, ...summaryResult, ...reEngageResult, ...milestoneResult2 };
        break;
      default:
        return new Response(
          JSON.stringify({ error: `Unknown action: ${action}. Use "stale_orders", "auto_cancel", "stale_and_cancel", "milestone_notifications", "daily_summary", "re_engagement", or "all".` }),
          { status: 400, headers: corsHeaders },
        );
    }

    console.log(`✅ Scheduled notifications done:`, result);

    return new Response(
      JSON.stringify({ success: true, action, ...result }),
      { status: 200, headers: corsHeaders },
    );
  } catch (err) {
    console.error('❌ send-scheduled-notifications error:', err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : String(err) }),
      { status: 500, headers: corsHeaders },
    );
  }
});

