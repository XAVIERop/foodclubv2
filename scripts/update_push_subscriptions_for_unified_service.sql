-- =====================================================
-- UPDATE PUSH_SUBSCRIPTIONS TABLE FOR UNIFIED SERVICE
-- =====================================================
-- This updates the push_subscriptions table to support
-- both Web (OneSignal player_id) and Native (FCM token)
-- =====================================================

-- 1. Rename player_id to token (more generic)
ALTER TABLE public.push_subscriptions 
RENAME COLUMN player_id TO token;

-- 2. Add platform column to distinguish web/native
ALTER TABLE public.push_subscriptions 
ADD COLUMN IF NOT EXISTS platform TEXT DEFAULT 'web' CHECK (platform IN ('web', 'android', 'ios'));

-- 3. Update existing records to have platform = 'web'
UPDATE public.push_subscriptions 
SET platform = 'web' 
WHERE platform IS NULL;

-- 4. Make platform NOT NULL
ALTER TABLE public.push_subscriptions 
ALTER COLUMN platform SET NOT NULL;

-- 5. Update unique constraint to include platform
-- (Same token can exist for different platforms)
DROP INDEX IF EXISTS idx_push_subscriptions_player_id;
CREATE UNIQUE INDEX IF NOT EXISTS idx_push_subscriptions_token_platform 
ON public.push_subscriptions(token, platform);

-- 6. Add index for faster lookups by user and platform
CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user_platform 
ON public.push_subscriptions(user_id, platform) 
WHERE is_active = true;

-- 7. Add comment for documentation
COMMENT ON COLUMN public.push_subscriptions.token IS 'OneSignal player_id for web, FCM token for native platforms';
COMMENT ON COLUMN public.push_subscriptions.platform IS 'Platform: web (OneSignal), android (FCM), or ios (FCM)';

-- 8. Verify the changes
SELECT 
    'Updated push_subscriptions table' as status,
    COUNT(*) as total_subscriptions,
    COUNT(*) FILTER (WHERE platform = 'web') as web_subscriptions,
    COUNT(*) FILTER (WHERE platform = 'android') as android_subscriptions,
    COUNT(*) FILTER (WHERE platform = 'ios') as ios_subscriptions
FROM public.push_subscriptions;



