// Cancellation authorization helpers.
// Password-based cancellation was removed to prevent secret exposure in frontend bundles.
export const CAFE_CANCELLATION_PASSWORD = '';

export const canCancelByRole = (userType?: string | null): boolean =>
  userType === 'super_admin' || userType === 'cafe_owner' || userType === 'cafe_staff';

