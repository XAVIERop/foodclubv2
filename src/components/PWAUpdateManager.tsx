import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { RefreshCw, Download, X, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useLocation } from 'react-router-dom';
import { useRegisterSW } from 'virtual:pwa-register/react';

interface PWAUpdateManagerProps {
  className?: string;
}

const PWAUpdateManager: React.FC<PWAUpdateManagerProps> = ({ className }) => {
  const location = useLocation();
  const [isUpdating, setIsUpdating] = useState(false);
  const [showUpdateBanner, setShowUpdateBanner] = useState(false);
  const lastInteractionRef = useRef<number>(Date.now());
  const pendingAutoApplyTimerRef = useRef<number | null>(null);
  const periodicUpdateTimerRef = useRef<number | null>(null);

  const isCriticalRoute = useMemo(() => {
    const path = location.pathname;
    return (
      path.startsWith('/pos-dashboard') ||
      path.startsWith('/checkout') ||
      path.startsWith('/kitchen-display') ||
      path.startsWith('/table-order') ||
      path.startsWith('/order-confirmation') ||
      path.startsWith('/operations')
    );
  }, [location.pathname]);

  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;

      registration.update();

      // Poll for updates in background so users get fresh deploys quickly.
      periodicUpdateTimerRef.current = window.setInterval(() => {
        registration.update();
      }, 5 * 60 * 1000);
    },
    onRegisterError(error) {
      console.error('Service Worker registration failed:', error);
    },
  });

  const handleUpdate = async () => {
    setIsUpdating(true);

    try {
      await updateServiceWorker(true);
      // Force a clean reload to ensure latest chunks are mounted.
      window.location.reload();
    } catch (error) {
      console.error('Update failed:', error);
      toast.error('Update failed. Please refresh the page manually.');
      setIsUpdating(false);
    }
  };

  useEffect(() => {
    if (!import.meta.env.PROD) {
      return;
    }

    // Track user interaction to avoid reloading mid-action.
    const markInteraction = () => {
      lastInteractionRef.current = Date.now();
    };
    window.addEventListener('pointerdown', markInteraction, { passive: true });
    window.addEventListener('keydown', markInteraction);
    window.addEventListener('touchstart', markInteraction, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', markInteraction);
      window.removeEventListener('keydown', markInteraction);
      window.removeEventListener('touchstart', markInteraction);
    };
  }, []);

  useEffect(() => {
    if (!import.meta.env.PROD) return;
    setShowUpdateBanner(Boolean(needRefresh));
  }, [needRefresh]);

  useEffect(() => {
    if (!import.meta.env.PROD || !needRefresh) return;

    // Never force reload on operational routes.
    if (isCriticalRoute) return;

    const scheduleAutoApply = () => {
      if (pendingAutoApplyTimerRef.current) {
        window.clearTimeout(pendingAutoApplyTimerRef.current);
      }

      // Give a short grace period, then apply only if user is idle.
      pendingAutoApplyTimerRef.current = window.setTimeout(async () => {
        const recentlyInteracted = Date.now() - lastInteractionRef.current < 15000;
        const isEditingField = ['INPUT', 'TEXTAREA', 'SELECT'].includes(
          document.activeElement?.tagName || ''
        );

        if (document.hidden || recentlyInteracted || isEditingField) {
          scheduleAutoApply();
          return;
        }

        toast.info('Updating app to latest version...');
        await handleUpdate();
      }, 10000);
    };

    scheduleAutoApply();

    return () => {
      if (pendingAutoApplyTimerRef.current) {
        window.clearTimeout(pendingAutoApplyTimerRef.current);
        pendingAutoApplyTimerRef.current = null;
      }
    };
  }, [needRefresh, isCriticalRoute]);

  useEffect(() => {
    return () => {
      if (periodicUpdateTimerRef.current) {
        window.clearInterval(periodicUpdateTimerRef.current);
        periodicUpdateTimerRef.current = null;
      }
    };
  }, []);

  const dismissUpdate = () => {
    setShowUpdateBanner(false);
  };

  if (!import.meta.env.PROD || !showUpdateBanner || !needRefresh) {
    return null;
  }

  return (
    <div className={`fixed top-4 right-4 z-50 max-w-sm ${className}`}>
      <Card className="border-blue-200 bg-blue-50 shadow-lg">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                <Download className="w-3 h-3 mr-1" />
                Update Available
              </Badge>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={dismissUpdate}
              className="h-6 w-6 p-0 hover:bg-blue-100"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
          <CardTitle className="text-lg text-blue-900">
            {isCriticalRoute ? 'Update Ready' : 'Applying Update'}
          </CardTitle>
          <CardDescription className="text-blue-700">
            {isCriticalRoute
              ? 'A new version is available. Update when you finish current POS/checkout tasks.'
              : 'A new version is ready and will apply automatically when the page is idle.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex gap-2">
            <Button
              onClick={handleUpdate}
              disabled={isUpdating}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
              size="sm"
            >
              {isUpdating ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Refresh Now
                </>
              )}
            </Button>
            <Button
              variant="outline"
              onClick={dismissUpdate}
              className="border-blue-200 text-blue-700 hover:bg-blue-100"
              size="sm"
            >
              Later
            </Button>
          </div>
          {isCriticalRoute && (
            <p className="text-xs text-blue-600 mt-2">
              Recommendation: apply after current order/edit flow is complete.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default PWAUpdateManager;

