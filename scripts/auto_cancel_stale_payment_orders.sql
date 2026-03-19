-- =====================================================
-- Auto-Cancel Stale Payment Orders
-- =====================================================
-- This script creates a function and pg_cron job to 
-- automatically cancel orders where payment was never 
-- completed (status = 'pending' or 'failed') after 30 minutes.
-- =====================================================

-- 1. Create the cleanup function
CREATE OR REPLACE FUNCTION public.auto_cancel_stale_payment_orders()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_cancelled_count INTEGER := 0;
BEGIN
  -- Cancel orders that:
  -- 1. Have payment_status = 'pending' or 'failed'
  -- 2. Were created more than 30 minutes ago
  -- 3. Are not already cancelled or completed
  -- 4. Use online payment methods (razorpay or phonepe)
  UPDATE public.orders
  SET 
    status = 'cancelled',
    updated_at = NOW()
  WHERE 
    payment_status IN ('pending', 'failed')
    AND payment_method IN ('razorpay', 'phonepe')
    AND status NOT IN ('cancelled', 'completed')
    AND created_at < NOW() - INTERVAL '30 minutes';
  
  GET DIAGNOSTICS v_cancelled_count = ROW_COUNT;
  
  IF v_cancelled_count > 0 THEN
    RAISE NOTICE 'Auto-cancelled % stale payment orders', v_cancelled_count;
  END IF;
  
  RETURN v_cancelled_count;
END;
$$;

-- 2. Schedule the cleanup job to run every 10 minutes
-- (Requires pg_cron extension - already enabled via setup_scheduled_notifications.sql)
-- 
-- Run this in Supabase SQL Editor:
-- SELECT cron.schedule(
--   'auto-cancel-stale-payments',
--   '*/10 * * * *',  -- Every 10 minutes
--   $$SELECT public.auto_cancel_stale_payment_orders()$$
-- );

-- To check existing cron jobs:
-- SELECT * FROM cron.job;

-- To remove this job:
-- SELECT cron.unschedule('auto-cancel-stale-payments');

