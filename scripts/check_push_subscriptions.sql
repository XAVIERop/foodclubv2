-- =====================================================
-- DIAGNOSE PUSH NOTIFICATION ISSUES
-- Run this in Supabase SQL Editor
-- =====================================================

-- 1. Check ALL push subscriptions (active and inactive)
SELECT 
  ps.id,
  ps.user_id,
  p.full_name,
  p.user_type,
  ps.platform,
  ps.browser,
  ps.is_active,
  ps.updated_at,
  ps.created_at,
  LEFT(ps.token, 80) as token_preview
FROM push_subscriptions ps
LEFT JOIN profiles p ON p.id = ps.user_id
ORDER BY ps.updated_at DESC
LIMIT 30;

-- 2. Check if YOUR user has any active subscriptions
-- (Replace the email with yours)
SELECT 
  ps.*,
  p.full_name,
  p.email,
  p.user_type
FROM push_subscriptions ps
JOIN profiles p ON p.id = ps.user_id
WHERE p.user_type = 'super_admin'
  AND ps.is_active = true;

-- 3. Count active vs inactive subscriptions
SELECT 
  is_active,
  COUNT(*) as count
FROM push_subscriptions
GROUP BY is_active;

-- 4. Check if cafe owners are in cafe_staff table
SELECT 
  p.id as user_id,
  p.full_name,
  p.email,
  p.user_type,
  p.cafe_id,
  c.name as cafe_name,
  cs.id as cafe_staff_id,
  cs.role as staff_role,
  cs.is_active as staff_active
FROM profiles p
LEFT JOIN cafes c ON c.id = p.cafe_id
LEFT JOIN cafe_staff cs ON cs.user_id = p.id AND cs.cafe_id = p.cafe_id
WHERE p.user_type = 'cafe_owner'
ORDER BY c.name;

-- 5. If no active subscriptions exist, re-activate the most recent one per user
-- UNCOMMENT below to fix:
-- UPDATE push_subscriptions SET is_active = true
-- WHERE id IN (
--   SELECT DISTINCT ON (user_id) id
--   FROM push_subscriptions
--   WHERE platform = 'web'
--   ORDER BY user_id, updated_at DESC
-- );

