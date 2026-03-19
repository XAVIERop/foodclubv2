-- =====================================================
-- MIGRATE PUSH_SUBSCRIPTIONS FOR WEB PUSH API
-- =====================================================
-- Safe to run multiple times. Handles all cases:
--   - Table doesn't exist → creates it
--   - Table has old player_id column → renames to token
--   - Table already has token column → no-op
--
-- The new system stores the FULL PushSubscription JSON
-- in the `token` column, e.g.:
-- {"endpoint":"https://...","keys":{"p256dh":"...","auth":"..."}}
-- =====================================================

-- 1. Create table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token TEXT NOT NULL,
  platform TEXT NOT NULL DEFAULT 'web' CHECK (platform IN ('web', 'android', 'ios')),
  device_type TEXT,
  browser TEXT,
  user_agent TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  preferences JSONB DEFAULT '{
    "order_received": true,
    "order_confirmed": true,
    "order_preparing": true,
    "order_on_the_way": true,
    "order_completed": true,
    "order_cancelled": true,
    "new_order_for_cafe": true
  }'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_notification_sent_at TIMESTAMPTZ
);

-- 2. If old schema has player_id → rename to token
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'push_subscriptions'
      AND column_name = 'player_id'
  ) THEN
    ALTER TABLE public.push_subscriptions RENAME COLUMN player_id TO token;
    RAISE NOTICE 'Renamed player_id → token';
  END IF;
END $$;

-- 3. Add platform column if missing
ALTER TABLE public.push_subscriptions
ADD COLUMN IF NOT EXISTS platform TEXT DEFAULT 'web' CHECK (platform IN ('web', 'android', 'ios'));

UPDATE public.push_subscriptions SET platform = 'web' WHERE platform IS NULL;

-- 4. Drop the old unique constraint on token (the token is now a big JSON string, not a short ID)
ALTER TABLE public.push_subscriptions DROP CONSTRAINT IF EXISTS push_subscriptions_player_id_key;
ALTER TABLE public.push_subscriptions DROP CONSTRAINT IF EXISTS push_subscriptions_token_key;
DROP INDEX IF EXISTS idx_push_subscriptions_player_id;
DROP INDEX IF EXISTS idx_push_subscriptions_token_platform;

-- Remove NOT NULL constraint from token if it's causing issues with long JSON
-- (no-op if already nullable)
ALTER TABLE public.push_subscriptions ALTER COLUMN token DROP NOT NULL;

-- 5. Create useful indexes
CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user_id ON public.push_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_push_subscriptions_active ON public.push_subscriptions(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user_platform ON public.push_subscriptions(user_id, platform) WHERE is_active = true;

-- 6. Enable RLS
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- 7. RLS Policies (safe: drop-and-recreate)
DROP POLICY IF EXISTS "Users can view their own push subscriptions" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Users can insert their own push subscriptions" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Users can update their own push subscriptions" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Users can delete their own push subscriptions" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Service role full access to push subscriptions" ON public.push_subscriptions;

CREATE POLICY "Users can view their own push subscriptions"
  ON public.push_subscriptions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own push subscriptions"
  ON public.push_subscriptions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own push subscriptions"
  ON public.push_subscriptions FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own push subscriptions"
  ON public.push_subscriptions FOR DELETE
  USING (auth.uid() = user_id);

-- 8. Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION update_push_subscriptions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_push_subscriptions_updated_at ON public.push_subscriptions;
CREATE TRIGGER update_push_subscriptions_updated_at
  BEFORE UPDATE ON public.push_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION update_push_subscriptions_updated_at();

-- 9. Clear any old OneSignal subscriptions (they won't work with Web Push)
DELETE FROM public.push_subscriptions
WHERE token IS NOT NULL
  AND token NOT LIKE '{%';  -- Delete rows where token is NOT JSON (old OneSignal player IDs)

-- 10. Verify
SELECT 
  'push_subscriptions ready for Web Push ✅' as status,
  COUNT(*) as total_rows
FROM public.push_subscriptions;

