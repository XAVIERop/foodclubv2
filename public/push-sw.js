/**
 * Push Notification Handlers for Service Worker
 * This file is imported by the VitePWA-generated service worker via importScripts.
 * It handles Web Push events (receiving notifications and click actions).
 */

// Push notifications (Web Push API)
self.addEventListener('push', (event) => {
  if (!event.data) return;

  let data;
  try {
    data = event.data.json();
  } catch (e) {
    console.error('Push: failed to parse payload', e);
    return;
  }

  const isCritical = data.data?.type === 'new_order' ||
                     data.data?.type === 'new_order_for_cafe';

  // Very aggressive vibration for new orders: 8-second pattern that mimics a phone ringing
  // Pattern: [vibrate, pause, vibrate, pause, ...] in milliseconds
  const urgentVibrate = [
    // Ring 1: ring-ring
    300, 100, 300, 200,
    // Ring 2: ring-ring
    300, 100, 300, 200,
    // Ring 3: ring-ring
    300, 100, 300, 200,
    // Ring 4: ring-ring (final, longer)
    400, 100, 400, 300,
    // Attention dings
    150, 80, 150, 80, 200
  ];

  const options = {
    body: data.body || data.content || '',
    icon: '/fav.png',
    badge: '/fav.png',
    vibrate: isCritical ? urgentVibrate : [100, 50, 100],
    requireInteraction: isCritical,
    tag: isCritical ? `order-${data.data?.order_id || Date.now()}` : undefined,
    renotify: isCritical,
    silent: false, // Ensure the device plays its default notification sound too
    data: {
      url: data.data?.url || '/orders',
      ...data.data,
    },
    actions: [
      { action: 'open', title: isCritical ? '🔔 View Order' : 'Open' },
      { action: 'dismiss', title: 'Dismiss' },
    ],
  };

  event.waitUntil(
    Promise.all([
      // 1. Show the system notification
      self.registration.showNotification(
        data.title || 'Food Club',
        options,
      ),
      // 2. If this is a new order, tell any open app windows to play the loud alarm
      isCritical
        ? clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
            for (const client of windowClients) {
              client.postMessage({
                type: 'PLAY_ORDER_ALARM',
                orderData: data,
              });
            }
          })
        : Promise.resolve(),
    ])
  );
});

// Notification click — navigate to the URL embedded in the notification data
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'dismiss') return;

  const targetUrl = event.notification.data?.url || '/orders';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // If an existing window is open, focus it and navigate
      for (const client of windowClients) {
        if ('focus' in client) {
          client.focus();
          client.navigate(targetUrl);
          return;
        }
      }
      // Otherwise open a new window
      return clients.openWindow(targetUrl);
    })
  );
});

