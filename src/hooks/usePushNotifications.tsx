import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { webPushService, PushNotificationPreferences } from '@/services/webPushService';
import { useToast } from '@/hooks/use-toast';

export const usePushNotifications = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isSupported, setIsSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [preferences, setPreferences] = useState<PushNotificationPreferences | null>(null);

  // Check support and permission on mount
  useEffect(() => {
    const checkSupport = async () => {
      const supported = webPushService.isSupported();
      setIsSupported(supported);

      if (supported) {
        const currentPermission = await webPushService.getPermissionStatus();
        setPermission(currentPermission as NotificationPermission);
      }
    };

    checkSupport();
  }, []);

  // Initialize Web Push and auto-subscribe when user is logged in + permission granted
  useEffect(() => {
    let isMounted = true;
    let initAttempted = false;

    const initAndCheckSubscription = async () => {
      if (initAttempted || !user || !isSupported) return;
      initAttempted = true;

      try {
        // Register the service worker
        await webPushService.initialize();
        if (!isMounted) return;

        // Refresh permission state
        const currentPermission = await webPushService.getPermissionStatus();
        if (!isMounted) return;
        setPermission(currentPermission);

        // If permission already granted, make sure we have a DB subscription
        if (currentPermission === 'granted') {
          const sub = await webPushService.subscribe(user.id);
          if (sub && isMounted) {
            setIsSubscribed(true);
            setPreferences(sub.preferences);
          }
        }
      } catch (error) {
        console.error('Failed to initialize web push:', error);
        initAttempted = false; // allow retry
      }
    };

    if (user && isSupported) {
      initAndCheckSubscription();
    }

    return () => { isMounted = false; };
  }, [user, isSupported]);

  /**
   * Request notification permission and subscribe
   */
  const subscribe = useCallback(async () => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to enable push notifications",
        variant: "destructive",
      });
      return false;
    }

    setIsLoading(true);
    try {
      // Request permission - this will show the browser's native popup or native permission dialog
      const newPermission = await webPushService.requestPermission();
      setPermission(newPermission as NotificationPermission);

      if (newPermission === 'denied') {
        toast({
          title: "Notifications Blocked",
          description: "Please enable notifications in your device settings",
          variant: "destructive",
        });
        setIsLoading(false);
        return false;
      }

      if (newPermission !== 'granted') {
        // User dismissed the prompt
        setIsLoading(false);
        return false;
      }

      // Subscribe
      const subscription = await webPushService.subscribe(user.id);
      
      if (subscription) {
        setIsSubscribed(true);
        setPreferences(subscription.preferences);
        toast({
          title: "Notifications Enabled",
          description: "You'll now receive push notifications for your orders",
        });
        setIsLoading(false);
        return true;
      } else {
        throw new Error('Failed to create subscription');
      }
    } catch (error) {
      console.error('Error subscribing to push notifications:', error);
      toast({
        title: "Subscription Failed",
        description: "Failed to enable push notifications. Please try again.",
        variant: "destructive",
      });
      setIsLoading(false);
      return false;
    }
  }, [user, toast]);

  /**
   * Unsubscribe from push notifications
   */
  const unsubscribe = useCallback(async () => {
    setIsLoading(true);
    try {
      const success = await webPushService.unsubscribe();
      
      if (success) {
        setIsSubscribed(false);
        toast({
          title: "Notifications Disabled",
          description: "You've been unsubscribed from push notifications",
        });
        setIsLoading(false);
        return true;
      } else {
        throw new Error('Failed to unsubscribe');
      }
    } catch (error) {
      console.error('Error unsubscribing from push notifications:', error);
      toast({
        title: "Unsubscribe Failed",
        description: "Failed to disable push notifications. Please try again.",
        variant: "destructive",
      });
      setIsLoading(false);
      return false;
    }
  }, [toast]);

  /**
   * Update notification preferences
   */
  const updatePreferences = useCallback(async (
    newPreferences: Partial<PushNotificationPreferences>
  ) => {
    setIsLoading(true);
    try {
      const success = await webPushService.updatePreferences(newPreferences);
      
      if (success) {
        // Reload preferences
        const updated = await webPushService.getPreferences();
        if (updated) {
          setPreferences(updated);
        }
        toast({
          title: "Preferences Updated",
          description: "Your notification preferences have been saved",
        });
        setIsLoading(false);
        return true;
      } else {
        throw new Error('Failed to update preferences');
      }
    } catch (error) {
      console.error('Error updating preferences:', error);
      toast({
        title: "Update Failed",
        description: "Failed to update preferences. Please try again.",
        variant: "destructive",
      });
      setIsLoading(false);
      return false;
    }
  }, [toast]);

  return {
    isSupported,
    permission,
    isSubscribed,
    isLoading,
    preferences,
    subscribe,
    unsubscribe,
    updatePreferences,
  };
};

