import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'

const BOOT_RECOVERY_KEY = 'fc_boot_recovery_once';

const shouldAttemptBootRecovery = (message: string): boolean => {
  const normalized = message.toLowerCase();
  return (
    normalized.includes('failed to fetch dynamically imported module') ||
    normalized.includes('importing a module script failed') ||
    normalized.includes('does not provide an export named') ||
    normalized.includes('chunkloaderror') ||
    normalized.includes('loading chunk')
  );
};

const attemptBootRecovery = (reason: string) => {
  if (!import.meta.env.PROD) return;
  if (sessionStorage.getItem(BOOT_RECOVERY_KEY) === '1') return;

  // One-time self-heal for stale/corrupt cached chunks after deploy.
  sessionStorage.setItem(BOOT_RECOVERY_KEY, '1');
  console.warn('Boot recovery triggered:', reason);
  window.location.reload();
};

window.addEventListener('error', (event) => {
  const message = event?.message || '';
  if (shouldAttemptBootRecovery(message)) {
    attemptBootRecovery(message);
  }
});

window.addEventListener('unhandledrejection', (event) => {
  const reason =
    typeof event.reason === 'string'
      ? event.reason
      : event.reason?.message || String(event.reason || '');
  if (shouldAttemptBootRecovery(reason)) {
    attemptBootRecovery(reason);
  }
});

// Prevent stale service workers/caches from breaking Vite dev runtime.
// This fixes blank screens where /src/main.tsx fails to load on localhost.
if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((registration) => registration.unregister()));

      if ('caches' in window) {
        const cacheKeys = await caches.keys();
        await Promise.all(cacheKeys.map((key) => caches.delete(key)));
      }
    } catch (error) {
      // Non-fatal: local dev should continue even if cleanup fails.
      console.warn('Service worker cleanup skipped:', error);
    }
  });
}

if (import.meta.env.PROD) {
  import('@sentry/react').then((Sentry) => {
    Sentry.init({
      dsn: import.meta.env.VITE_SENTRY_DSN || "https://dd70919f5cfeefa79d07f0b48954b318@o4510614109093888.ingest.us.sentry.io/4510614115254272",
      sendDefaultPii: true,
      tracesSampleRate: 1.0,
      environment: import.meta.env.MODE || "development",
      integrations: [
        Sentry.consoleLoggingIntegration({ levels: ["error", "warn"] }),
      ],
    });
  });
}

// Native app safety: avoid header/touch overlap with phone status bar.
if (Capacitor.isNativePlatform()) {
  StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
  StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
  StatusBar.setBackgroundColor({ color: '#ffffff' }).catch(() => {});
}

const container = document.getElementById("root")!;
const root = createRoot(container);
root.render(<App />);

// App mounted successfully, allow future one-time recovery attempts.
if (import.meta.env.PROD) {
  sessionStorage.removeItem(BOOT_RECOVERY_KEY);
}
