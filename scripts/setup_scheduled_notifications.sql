-- ═══════════════════════════════════════════════════════
-- Setup Scheduled Push Notifications (pg_cron + pg_net)
-- ═══════════════════════════════════════════════════════
-- This script sets up automatic periodic notifications:
--   1. Stale order alerts + Auto-cancel — every 5 minutes
--      - 5-40 min:  WARN cafe staff ("accept now or auto-cancels!")
--      - 40+ min:   AUTO-CANCEL order + notify customer + notify ops
--   2. Daily summary for cafe owners — every day at 11:30 PM IST
--
-- Prerequisites:
--   - pg_cron extension enabled (Supabase Dashboard → Extensions → pg_cron)
--   - pg_net extension enabled (Supabase Dashboard → Extensions → pg_net)
--   - send-scheduled-notifications Edge Function deployed
--
-- Run this in Supabase SQL Editor after enabling extensions.
-- ═══════════════════════════════════════════════════════

-- Step 1: Enable required extensions
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Step 2: Remove old stale-order-alerts job (was every 10 min, stale at 15 min)
DO $$ BEGIN PERFORM cron.unschedule('stale-order-alerts'); EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- Step 3: Schedule combined stale warning + auto-cancel (every 5 minutes)
-- This single job:
--   a) Warns cafe staff about orders waiting 5-10 min
--   b) Auto-cancels orders waiting 10+ min & notifies customer + ops
SELECT cron.schedule(
  'stale-and-auto-cancel',       -- job name
  '*/5 * * * *',                 -- every 5 minutes
  $$
  SELECT net.http_post(
    url := 'https://kblazvxfducwviyyiwde.supabase.co/functions/v1/send-scheduled-notifications',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
    ),
    body := '{"action": "stale_and_cancel"}'::jsonb
  );
  $$
);

-- Step 4: Schedule re-engagement push (12:30 PM IST = 7:00 AM UTC)
-- Sends daily nudge to users who haven't ordered in 5+ days (lunch time = highest intent)
DO $$ BEGIN PERFORM cron.unschedule('re-engagement-push'); EXCEPTION WHEN OTHERS THEN NULL; END $$;
SELECT cron.schedule(
  're-engagement-push',            -- job name
  '0 7 * * *',                     -- 7:00 AM UTC = 12:30 PM IST
  $$
  SELECT net.http_post(
    url := 'https://kblazvxfducwviyyiwde.supabase.co/functions/v1/send-scheduled-notifications',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
    ),
    body := '{"action": "re_engagement"}'::jsonb
  );
  $$
);

-- Step 5: Schedule daily summary (11:30 PM IST = 6:00 PM UTC)
-- Sends daily recap to cafe staff
DO $$ BEGIN PERFORM cron.unschedule('daily-cafe-summary'); EXCEPTION WHEN OTHERS THEN NULL; END $$;
SELECT cron.schedule(
  'daily-cafe-summary',          -- job name
  '0 18 * * *',                  -- 6:00 PM UTC = 11:30 PM IST
  $$
  SELECT net.http_post(
    url := 'https://kblazvxfducwviyyiwde.supabase.co/functions/v1/send-scheduled-notifications',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
    ),
    body := '{"action": "daily_summary"}'::jsonb
  );
  $$
);

-- ═══════════════════════════════════════════════════════
-- Verification & Management
-- ═══════════════════════════════════════════════════════

-- View all scheduled jobs:
-- SELECT * FROM cron.job;

-- View recent job runs:
-- SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 20;

-- Unschedule a job:
-- SELECT cron.unschedule('stale-and-auto-cancel');
-- SELECT cron.unschedule('re-engagement-push');
-- SELECT cron.unschedule('daily-cafe-summary');

-- ═══════════════════════════════════════════════════════
-- Manual trigger (for testing):
-- ═══════════════════════════════════════════════════════
--
-- curl -X POST https://kblazvxfducwviyyiwde.supabase.co/functions/v1/send-scheduled-notifications \
--   -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY" \
--   -H "Content-Type: application/json" \
--   -d '{"action": "stale_and_cancel"}'
--
-- curl -X POST https://kblazvxfducwviyyiwde.supabase.co/functions/v1/send-scheduled-notifications \
--   -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY" \
--   -H "Content-Type: application/json" \
--   -d '{"action": "daily_summary"}'

