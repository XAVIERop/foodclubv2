/**
 * Unified Push Notification Service
 * Works for both Web (OneSignal) and Native (Capacitor Push Notifications)
 */

import { Capacitor } from '@capacitor/core';
import { PushNotifications, Token, PushNotificationSchema, ActionPerformed } from '@capacitor/push-notifications';
import { supabase } from '@/integrations/supabase/client';
import OneSignal from 'react-onesignal';

export interface PushNotificationPreferences {
  order_received: boolean;
  order_confirmed: boolean;
  order_preparing: boolean;
  order_on_the_way: boolean;
  order_completed: boolean;
  order_cancelled: boolean;
  new_order_for_cafe: boolean;
}

export interface UnifiedPushSubscription {
  id: string;
  user_id: string;
  // For web: OneSignal player_id
  // For native: FCM token
  token: string;
  platform: 'web' | 'android' | 'ios';
  device_type?: string;
  browser?: string;
  preferences: PushNotificationPreferences;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

class UnifiedPushNotificationService {
  private static instance: UnifiedPushNotificationService;
  private isInitialized = false;
  private currentToken: string | null = null;
  private platform: 'web' | 'android' | 'ios' = 'web';

  private constructor() {
    // Detect platform
    if (Capacitor.isNativePlatform()) {
      this.platform = Capacitor.getPlatform() as 'android' | 'ios';
    } else {
      this.platform = 'web';
    }
  }

  static getInstance(): UnifiedPushNotificationService {
    if (!UnifiedPushNotificationService.instance) {
      UnifiedPushNotificationService.instance = new UnifiedPushNotificationService();
    }
    return UnifiedPushNotificationService.instance;
  }

  /**
   * Check if push notifications are supported
   */
  isSupported(): boolean {
    if (this.platform === 'web') {
      return 'Notification' in window && 'serviceWorker' in navigator;
    }
    // Native platforms always support push notifications
    return true;
  }

  /**
   * Initialize push notifications
   */
  async initialize(): Promise<boolean> {
    if (this.isInitialized) {
      return true;
    }

    try {
      if (this.platform === 'web') {
        return await this.initializeWeb();
      } else {
        return await this.initializeNative();
      }
    } catch (error) {
      console.error('❌ Failed to initialize push notifications:', error);
      return false;
    }
  }

  /**
   * Initialize for Web (OneSignal)
   */
  private async initializeWeb(): Promise<boolean> {
    const appId = import.meta.env.VITE_ONESIGNAL_APP_ID;
    if (!appId) {
      console.warn('⚠️ OneSignal App ID not configured');
      return false;
    }

    try {
      await OneSignal.init({
        appId: appId,
        allowLocalhostAsSecureOrigin: true,
        notifyButton: {
          enable: false,
        },
        autoResubscribe: true,
      });

      // Get player ID
      const playerId = await OneSignal.getUserId();
      if (playerId) {
        this.currentToken = playerId;
        this.isInitialized = true;
        console.log('✅ OneSignal initialized, player ID:', playerId);
        return true;
      }

      // Wait a bit for OneSignal to initialize
      await new Promise(resolve => setTimeout(resolve, 1000));
      const retryPlayerId = await OneSignal.getUserId();
      if (retryPlayerId) {
        this.currentToken = retryPlayerId;
        this.isInitialized = true;
        console.log('✅ OneSignal initialized (retry), player ID:', retryPlayerId);
        return true;
      }

      console.warn('⚠️ OneSignal initialized but player ID not available yet');
      return false;
    } catch (error) {
      console.error('❌ OneSignal initialization error:', error);
      return false;
    }
  }

  /**
   * Initialize for Native (Capacitor Push Notifications)
   */
  private async initializeNative(): Promise<boolean> {
    try {
      // Request permission
      let permStatus = await PushNotifications.checkPermissions();

      if (permStatus.receive === 'prompt') {
        permStatus = await PushNotifications.requestPermissions();
      }

      if (permStatus.receive !== 'granted') {
        console.warn('⚠️ Push notification permission denied');
        return false;
      }

      // Register for push notifications
      await PushNotifications.register();

      // Set up listeners
      PushNotifications.addListener('registration', (token: Token) => {
        console.log('✅ Push registration success, token:', token.value);
        this.currentToken = token.value;
        this.isInitialized = true;
      });

      PushNotifications.addListener('registrationError', (error: any) => {
        console.error('❌ Push registration error:', error);
      });

      PushNotifications.addListener(
        'pushNotificationReceived',
        (notification: PushNotificationSchema) => {
          console.log('📬 Push notification received:', notification);
          // Notification received in foreground - you can show custom UI here
        }
      );

      PushNotifications.addListener(
        'pushNotificationActionPerformed',
        (notification: ActionPerformed) => {
          console.log('📬 Push notification action performed:', notification);
          // User tapped notification - handle navigation here
          if (notification.notification.data?.url) {
            window.location.href = notification.notification.data.url;
          }
        }
      );

      console.log('✅ Capacitor Push Notifications initialized');
      return true;
    } catch (error) {
      console.error('❌ Capacitor Push Notifications initialization error:', error);
      return false;
    }
  }

  /**
   * Get current permission status
   */
  async getPermissionStatus(): Promise<NotificationPermission | 'prompt' | 'denied' | 'granted'> {
    if (this.platform === 'web') {
      if (!this.isSupported()) {
        return 'denied';
      }
      return Notification.permission;
    } else {
      // Native
      const permStatus = await PushNotifications.checkPermissions();
      return permStatus.receive;
    }
  }

  /**
   * Request notification permission
   */
  async requestPermission(): Promise<NotificationPermission | 'prompt' | 'denied' | 'granted'> {
    if (this.platform === 'web') {
      if (!this.isSupported()) {
        return 'denied';
      }

      const currentPermission = await this.getPermissionStatus();
      if (currentPermission === 'granted') {
        return 'granted';
      }
      if (currentPermission === 'denied') {
        return 'denied';
      }

      // Request permission
      const permission = await Notification.requestPermission();
      
      if (permission === 'granted') {
        // Initialize OneSignal after permission granted
        await this.initialize();
      }
      
      return permission;
    } else {
      // Native
      const permStatus = await PushNotifications.requestPermissions();
      if (permStatus.receive === 'granted') {
        await this.initialize();
      }
      return permStatus.receive;
    }
  }

  /**
   * Get current token/player ID
   */
  async getToken(): Promise<string | null> {
    if (this.currentToken) {
      return this.currentToken;
    }

    if (this.platform === 'web') {
      if (!this.isInitialized) {
        await this.initialize();
      }
      const playerId = await OneSignal.getUserId();
      if (playerId) {
        this.currentToken = playerId;
        return playerId;
      }
    } else {
      // For native, token is set in registration listener
      // If not set yet, wait a bit
      if (!this.isInitialized) {
        await this.initialize();
        // Wait for registration
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }

    return this.currentToken;
  }

  /**
   * Subscribe user to push notifications
   */
  async subscribe(userId: string): Promise<UnifiedPushSubscription | null> {
    try {
      const token = await this.getToken();
      if (!token) {
        console.error('❌ No token available for subscription');
        return null;
      }

      // Get device info
      const deviceInfo = this.getDeviceInfo();

      // Default preferences
      const defaultPreferences: PushNotificationPreferences = {
        order_received: true,
        order_confirmed: true,
        order_preparing: true,
        order_on_the_way: true,
        order_completed: true,
        order_cancelled: true,
        new_order_for_cafe: true,
      };

      // Check if subscription already exists
      const { data: existing } = await supabase
        .from('push_subscriptions')
        .select('*')
        .eq('token', token)
        .eq('platform', this.platform)
        .maybeSingle();

      if (existing) {
        // Update existing subscription
        const { data, error } = await supabase
          .from('push_subscriptions')
          .update({
            user_id: userId,
            device_type: deviceInfo.deviceType,
            browser: deviceInfo.browser,
            user_agent: navigator.userAgent,
            is_active: true,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id)
          .select()
          .single();

        if (error) throw error;
        return data as UnifiedPushSubscription;
      } else {
        // Create new subscription
        const { data, error } = await supabase
          .from('push_subscriptions')
          .insert({
            user_id: userId,
            token: token,
            platform: this.platform,
            device_type: deviceInfo.deviceType,
            browser: deviceInfo.browser,
            user_agent: navigator.userAgent,
            preferences: defaultPreferences,
            is_active: true,
          })
          .select()
          .single();

        if (error) throw error;
        return data as UnifiedPushSubscription;
      }
    } catch (error) {
      console.error('❌ Error subscribing to push notifications:', error);
      return null;
    }
  }

  /**
   * Unsubscribe from push notifications
   */
  async unsubscribe(): Promise<boolean> {
    try {
      const token = await this.getToken();
      if (!token) {
        return false;
      }

      const { error } = await supabase
        .from('push_subscriptions')
        .update({ is_active: false })
        .eq('token', token)
        .eq('platform', this.platform);

      if (error) throw error;

      // Unsubscribe from service
      if (this.platform === 'web') {
        await OneSignal.setSubscription(false);
      } else {
        // Native - remove all listeners
        await PushNotifications.removeAllListeners();
      }

      return true;
    } catch (error) {
      console.error('❌ Error unsubscribing from push notifications:', error);
      return false;
    }
  }

  /**
   * Update notification preferences
   */
  async updatePreferences(
    preferences: Partial<PushNotificationPreferences>
  ): Promise<boolean> {
    try {
      const token = await this.getToken();
      if (!token) {
        return false;
      }

      // Get current preferences
      const { data: current } = await supabase
        .from('push_subscriptions')
        .select('preferences')
        .eq('token', token)
        .eq('platform', this.platform)
        .single();

      if (!current) {
        return false;
      }

      // Merge preferences
      const updatedPreferences = {
        ...(current.preferences as PushNotificationPreferences),
        ...preferences,
      };

      const { error } = await supabase
        .from('push_subscriptions')
        .update({ preferences: updatedPreferences })
        .eq('token', token)
        .eq('platform', this.platform);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('❌ Error updating preferences:', error);
      return false;
    }
  }

  /**
   * Get user's notification preferences
   */
  async getPreferences(): Promise<PushNotificationPreferences | null> {
    try {
      const token = await this.getToken();
      if (!token) {
        return null;
      }

      const { data, error } = await supabase
        .from('push_subscriptions')
        .select('preferences')
        .eq('token', token)
        .eq('platform', this.platform)
        .single();

      if (error || !data) {
        return null;
      }

      return data.preferences as PushNotificationPreferences;
    } catch (error) {
      console.error('❌ Error getting preferences:', error);
      return null;
    }
  }

  /**
   * Get device information
   */
  private getDeviceInfo(): { deviceType: string; browser: string } {
    const userAgent = navigator.userAgent.toLowerCase();
    
    let browser = 'unknown';
    if (userAgent.includes('chrome')) browser = 'chrome';
    else if (userAgent.includes('firefox')) browser = 'firefox';
    else if (userAgent.includes('safari')) browser = 'safari';
    else if (userAgent.includes('edge')) browser = 'edge';
    else if (userAgent.includes('opera')) browser = 'opera';

    let deviceType = 'web';
    if (/iphone|ipad|ipod/.test(userAgent)) deviceType = 'ios';
    else if (/android/.test(userAgent)) deviceType = 'android';

    return { deviceType, browser };
  }

  /**
   * Get platform
   */
  getPlatform(): 'web' | 'android' | 'ios' {
    return this.platform;
  }
}

export const unifiedPushNotificationService = UnifiedPushNotificationService.getInstance();



