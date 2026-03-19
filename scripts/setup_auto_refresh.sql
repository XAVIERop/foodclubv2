-- =====================================================
-- SET UP AUTOMATIC DAILY REFRESH (OPTIONAL)
-- =====================================================
-- This sets up a cron job to automatically refresh
-- the materialized view every day at 2 AM
-- =====================================================

-- First, check if pg_cron extension is available
-- (This may require Supabase Pro plan or database admin access)

-- Enable pg_cron extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule daily refresh at 2 AM
SELECT cron.schedule(
    'refresh-cafe-analytics-daily',
    '0 2 * * *', -- Cron expression: Every day at 2:00 AM UTC
    $$SELECT refresh_cafe_analytics();$$
);

-- Verify the schedule was created
SELECT * FROM cron.job WHERE jobname = 'refresh-cafe-analytics-daily';

-- To remove the schedule later (if needed):
-- SELECT cron.unschedule('refresh-cafe-analytics-daily');

SELECT '✅ Auto-refresh scheduled! View will refresh daily at 2 AM UTC.' as status;
SELECT '⚠️  Note: This requires pg_cron extension. If it fails, you may need to refresh manually.' as note;

