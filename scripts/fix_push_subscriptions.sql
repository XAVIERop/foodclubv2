-- =====================================================
-- FIX PUSH SUBSCRIPTIONS
-- Run this in Supabase SQL Editor
-- =====================================================

-- 1. Re-activate ALL Pulkit's subs (Safari/Edge were wrongly deactivated)
UPDATE push_subscriptions
SET is_active = true, updated_at = now()
WHERE user_id = '25cef671-21b4-4616-b359-a5bd8f5d638c'
  AND is_active = false;

-- 2. Clean up Banna's Chowki duplicates — keep only the latest per endpoint
-- First, find and deactivate duplicate endpoint rows (keep newest)
WITH ranked AS (
  SELECT id,
         user_id,
         token::text,
         ROW_NUMBER() OVER (
           PARTITION BY user_id, (token::jsonb ->> 'endpoint')
           ORDER BY updated_at DESC NULLS LAST, created_at DESC NULLS LAST
         ) AS rn
  FROM push_subscriptions
  WHERE is_active = true
    AND platform = 'web'
)
UPDATE push_subscriptions
SET is_active = false, updated_at = now()
WHERE id IN (
  SELECT id FROM ranked WHERE rn > 1
);

-- 3. Verify the result — should show 1 active sub per endpoint per user
SELECT
  ps.id,
  ps.user_id,
  p.full_name,
  ps.browser,
  ps.is_active,
  ps.updated_at,
  LEFT((ps.token::jsonb ->> 'endpoint'), 60) as endpoint_preview
FROM push_subscriptions ps
LEFT JOIN profiles p ON p.id = ps.user_id
WHERE ps.is_active = true
ORDER BY p.full_name, ps.updated_at DESC;

