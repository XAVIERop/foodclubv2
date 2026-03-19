/**
 * Real-time Subscription Optimization
 * 
 * During high traffic events, real-time subscriptions can overwhelm the database.
 * This utility provides:
 * - Polling fallback when real-time is overloaded
 * - Subscription throttling
 * - Automatic cleanup
 */

// Track subscription count per user
const subscriptionCounts = new Map<string, number>();
const MAX_SUBSCRIPTIONS_PER_USER = 3; // Limit subscriptions per user

// Track if we're in high-traffic mode
let highTrafficMode = false;
let lastErrorTime = 0;
const ERROR_THRESHOLD = 3; // Switch to polling after 3 errors
let errorCount = 0;

/**
 * Check if we should use polling instead of real-time
 */
export const shouldUsePolling = (): boolean => {
  // Use polling if:
  // 1. High traffic mode is enabled
  // 2. Too many errors occurred recently
  const timeSinceLastError = Date.now() - lastErrorTime;
  if (errorCount >= ERROR_THRESHOLD && timeSinceLastError < 60000) {
    return true; // Use polling for 1 minute after errors
  }
  return highTrafficMode;
};

/**
 * Record a subscription error
 */
export const recordSubscriptionError = (): void => {
  errorCount++;
  lastErrorTime = Date.now();
  
  // Enable high traffic mode if too many errors
  if (errorCount >= ERROR_THRESHOLD) {
    highTrafficMode = true;
    console.warn('⚠️ High traffic mode enabled - switching to polling');
  }
};

/**
 * Reset error count (call when subscription succeeds)
 */
export const resetErrorCount = (): void => {
  if (errorCount > 0) {
    errorCount = Math.max(0, errorCount - 1);
  }
  
  // Disable high traffic mode after 5 minutes of no errors
  if (highTrafficMode && Date.now() - lastErrorTime > 300000) {
    highTrafficMode = false;
    console.log('✅ High traffic mode disabled - switching back to real-time');
  }
};

/**
 * Check if user has too many subscriptions
 */
export const canCreateSubscription = (userId: string): boolean => {
  const count = subscriptionCounts.get(userId) || 0;
  return count < MAX_SUBSCRIPTIONS_PER_USER;
};

/**
 * Increment subscription count for user
 */
export const incrementSubscriptionCount = (userId: string): void => {
  const count = subscriptionCounts.get(userId) || 0;
  subscriptionCounts.set(userId, count + 1);
};

/**
 * Decrement subscription count for user
 */
export const decrementSubscriptionCount = (userId: string): void => {
  const count = subscriptionCounts.get(userId) || 0;
  if (count > 0) {
    subscriptionCounts.set(userId, count - 1);
  }
};

/**
 * Get polling interval based on traffic
 */
export const getPollingInterval = (): number => {
  if (highTrafficMode) {
    return 10000; // 10 seconds during high traffic
  }
  return 5000; // 5 seconds normal
};

/**
 * Manually enable high traffic mode (for events)
 */
export const enableHighTrafficMode = (): void => {
  highTrafficMode = true;
  console.log('🚨 High traffic mode manually enabled');
};

/**
 * Manually disable high traffic mode
 */
export const disableHighTrafficMode = (): void => {
  highTrafficMode = false;
  errorCount = 0;
  lastErrorTime = 0;
  console.log('✅ High traffic mode manually disabled');
};

