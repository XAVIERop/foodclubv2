type AppMode = 'foodclub' | 'circl';

export function getAppMode(): AppMode {
  const envMode = import.meta.env.VITE_APP_MODE;
  if (envMode === 'circl') return 'circl';
  return 'foodclub';
}

export function isCirclApp(): boolean {
  return getAppMode() === 'circl';
}

export function isFoodClubApp(): boolean {
  return getAppMode() === 'foodclub';
}

// Feature gate for Circl/Stay routes without deleting code.
// Enable by setting VITE_ENABLE_CIRCL=true, or by running in circl app mode.
export function isCirclEnabled(): boolean {
  return import.meta.env.VITE_ENABLE_CIRCL === 'true' || isCirclApp();
}
