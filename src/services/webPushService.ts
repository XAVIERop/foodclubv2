/**
 * Web Push Notification Service
 * Uses the standard Web Push API — zero third-party dependencies.
 * Works on Chrome, Edge, Firefox (desktop + Android) and installed PWAs.
 */

import { supabase } from '@/integrations/supabase/client';

export interface PushNotificationPreferences {
  order_received: boolean;
  order_confirmed: boolean;
  order_preparing: boolean;
  order_on_the_way: boolean;
  order_completed: boolean;
  order_cancelled: boolean;
  new_order_for_cafe: boolean;
}

export interface WebPushSubscriptionRecord {
  id: string;
  user_id: string;
  token: string;
  platform: string;
  device_type?: string;
  browser?: string;
  preferences: PushNotificationPreferences;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

class WebPushService {
  private static instance: WebPushService;
  private registration: ServiceWorkerRegistration | null = null;
  private isInitialized = false;

  private constructor() {}

  static getInstance(): WebPushService {
    if (!WebPushService.instance) {
      WebPushService.instance = new WebPushService();
    }
    return WebPushService.instance;
  }

  // ------------------------------------------------------------------
  // Public API
  // ------------------------------------------------------------------

  /** Check if Web Push is supported in this browser */
  isSupported(): boolean {
    return (
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window
    );
  }

  /** Attach to the existing service worker (registered by VitePWA / PWAUpdateManager) */
  async initialize(): Promise<boolean> {
    if (this.isInitialized && this.registration) {
      return true;
    }

    if (!this.isSupported()) {
      console.warn('⚠️ Web Push not supported in this browser');
      return false;
    }

    try {
      // In production, VitePWA auto-registers the SW.
      // In development, PWAUpdateManager or the dev server may register it.
      // First try to get an existing registration; only register if none exists.
      let reg = await navigator.serviceWorker.getRegistration('/');

      if (!reg) {
        // No SW registered yet — register the public/sw.js (dev fallback)
        reg = await navigator.serviceWorker.register('/sw.js');
      }

      // Wait for the SW to be active
      await navigator.serviceWorker.ready;

      this.registration = reg;
      this.isInitialized = true;
      console.log('✅ Web Push: Service worker ready');
      return true;
    } catch (error) {
      console.error('❌ Web Push: Service worker initialization failed:', error);
      return false;
    }
  }

  /** Current notification permission */
  async getPermissionStatus(): Promise<NotificationPermission> {
    if (!this.isSupported()) return 'denied';
    return Notification.permission;
  }

  /** Request notification permission (shows native browser prompt) */
  async requestPermission(): Promise<NotificationPermission> {
    if (!this.isSupported()) return 'denied';

    const current = Notification.permission;
    if (current !== 'default') return current;

    return Notification.requestPermission();
  }

  /**
   * Subscribe this browser to push notifications and persist in the database.
   * Call AFTER permission is granted.
   */
  async subscribe(userId: string): Promise<WebPushSubscriptionRecord | null> {
    try {
      if (!this.registration) {
        const ok = await this.initialize();
        if (!ok || !this.registration) {
          console.error('❌ Web Push: Cannot subscribe — service worker not ready');
          return null;
        }
      }

      const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
      if (!vapidPublicKey) {
        console.error('❌ Web Push: VITE_VAPID_PUBLIC_KEY not set');
        return null;
      }

      // Get (or create) the browser push subscription
      let pushSub = await this.registration.pushManager.getSubscription();

      if (!pushSub) {
        pushSub = await this.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: this.urlBase64ToUint8Array(vapidPublicKey),
        });
        console.log('✅ Web Push: Browser subscription created');
      } else {
        console.log('✅ Web Push: Reusing existing browser subscription');
      }

      const subscriptionJSON = JSON.stringify(pushSub.toJSON());
      const deviceInfo = this.getDeviceInfo();

      const defaultPreferences: PushNotificationPreferences = {
        order_received: true,
        order_confirmed: true,
        order_preparing: true,
        order_on_the_way: true,
        order_completed: true,
        order_cancelled: true,
        new_order_for_cafe: true,
      };

      // Upsert — match on endpoint (unique per browser/device)
      const endpoint = pushSub.endpoint;

      // Look for ALL active subscriptions for this user on web
      const { data: existing } = await supabase
        .from('push_subscriptions')
        .select('*')
        .eq('user_id', userId)
        .eq('platform', 'web')
        .eq('is_active', true)
        .limit(50);

      // Find rows matching THIS browser's endpoint
      const match = existing?.find((row: any) => {
        try {
          const parsed = JSON.parse(row.token);
          return parsed.endpoint === endpoint;
        } catch {
          return false;
        }
      });

      // Also find DUPLICATE rows for the same endpoint (race condition artifacts)
      const sameEndpointDuplicates = (existing || []).filter((row: any) => {
        if (match && row.id === match.id) return false; // skip the canonical match
        try {
          const parsed = JSON.parse(row.token);
          return parsed.endpoint === endpoint;
        } catch {
          return false;
        }
      });

      // Deactivate only duplicates of the SAME endpoint (not other devices!)
      if (sameEndpointDuplicates.length > 0) {
        const dupIds = sameEndpointDuplicates.map((r: any) => r.id);
        console.log(`🧹 Web Push: Deactivating ${dupIds.length} duplicate sub(s) for same endpoint`);
        await supabase
          .from('push_subscriptions')
          .update({ is_active: false, updated_at: new Date().toISOString() })
          .in('id', dupIds);
      }

      if (match) {
        // Update existing row for this endpoint (keys may have rotated)
        const { data, error } = await supabase
          .from('push_subscriptions')
          .update({
            token: subscriptionJSON,
            device_type: deviceInfo.deviceType,
            browser: deviceInfo.browser,
            user_agent: navigator.userAgent,
            is_active: true,
            updated_at: new Date().toISOString(),
          })
          .eq('id', match.id)
          .select()
          .single();

        if (error) throw error;
        console.log('✅ Web Push: Subscription updated in DB (other devices untouched)');
        return data as WebPushSubscriptionRecord;
      } else {
        // New browser/device → insert a new row (keep other devices active!)
        const { data, error } = await supabase
          .from('push_subscriptions')
          .insert({
            user_id: userId,
            token: subscriptionJSON,
            platform: 'web',
            device_type: deviceInfo.deviceType,
            browser: deviceInfo.browser,
            user_agent: navigator.userAgent,
            preferences: defaultPreferences,
            is_active: true,
          })
          .select()
          .single();

        if (error) throw error;
        console.log('✅ Web Push: New device subscription saved (other devices untouched)');
        return data as WebPushSubscriptionRecord;
      }
    } catch (error) {
      console.error('❌ Web Push: subscribe error:', error);
      return null;
    }
  }

  /** Unsubscribe the current browser and deactivate in DB */
  async unsubscribe(): Promise<boolean> {
    try {
      if (!this.registration) return false;

      const pushSub = await this.registration.pushManager.getSubscription();
      if (pushSub) {
        const endpoint = pushSub.endpoint;
        await pushSub.unsubscribe();

        // Deactivate any rows matching this endpoint
        const { data: rows } = await supabase
          .from('push_subscriptions')
          .select('id, token')
          .eq('platform', 'web')
          .eq('is_active', true);

        if (rows) {
          for (const row of rows) {
            try {
              const parsed = JSON.parse(row.token);
              if (parsed.endpoint === endpoint) {
                await supabase
                  .from('push_subscriptions')
                  .update({ is_active: false })
                  .eq('id', row.id);
              }
            } catch { /* skip malformed rows */ }
          }
        }
      }

      console.log('✅ Web Push: Unsubscribed');
      return true;
    } catch (error) {
      console.error('❌ Web Push: unsubscribe error:', error);
      return false;
    }
  }

  /** Update notification preferences in DB */
  async updatePreferences(preferences: Partial<PushNotificationPreferences>): Promise<boolean> {
    try {
      const row = await this.getCurrentSubscriptionRow();
      if (!row) return false;

      const updated = {
        ...(row.preferences as PushNotificationPreferences),
        ...preferences,
      };

      const { error } = await supabase
        .from('push_subscriptions')
        .update({ preferences: updated })
        .eq('id', row.id);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('❌ Web Push: updatePreferences error:', error);
      return false;
    }
  }

  /** Get notification preferences from DB */
  async getPreferences(): Promise<PushNotificationPreferences | null> {
    try {
      const row = await this.getCurrentSubscriptionRow();
      return row ? (row.preferences as PushNotificationPreferences) : null;
    } catch (error) {
      console.error('❌ Web Push: getPreferences error:', error);
      return null;
    }
  }

  // ------------------------------------------------------------------
  // Private helpers
  // ------------------------------------------------------------------

  /** Find the DB row for the current browser's push subscription */
  private async getCurrentSubscriptionRow(): Promise<any | null> {
    if (!this.registration) return null;

    const pushSub = await this.registration.pushManager.getSubscription();
    if (!pushSub) return null;

    const endpoint = pushSub.endpoint;

    const { data: rows } = await supabase
      .from('push_subscriptions')
      .select('*')
      .eq('platform', 'web')
      .eq('is_active', true);

    if (!rows) return null;

    return rows.find((row: any) => {
      try {
        return JSON.parse(row.token).endpoint === endpoint;
      } catch {
        return false;
      }
    }) || null;
  }

  /** Convert URL-safe base64 string to Uint8Array (for applicationServerKey) */
  private urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const output = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; i++) {
      output[i] = rawData.charCodeAt(i);
    }
    return output;
  }

  /** Detect browser and device type */
  private getDeviceInfo(): { deviceType: string; browser: string } {
    const ua = navigator.userAgent.toLowerCase();

    let browser = 'unknown';
    if (ua.includes('edg/') || ua.includes('edge')) browser = 'edge';
    else if (ua.includes('opr/') || ua.includes('opera')) browser = 'opera';
    else if (ua.includes('chrome')) browser = 'chrome';
    else if (ua.includes('firefox')) browser = 'firefox';
    else if (ua.includes('safari')) browser = 'safari';

    let deviceType = 'desktop';
    if (/iphone|ipad|ipod/.test(ua)) deviceType = 'ios';
    else if (/android/.test(ua)) deviceType = 'android';
    else if (/mobile/.test(ua)) deviceType = 'mobile';

    return { deviceType, browser };
  }
}

export const webPushService = WebPushService.getInstance();

