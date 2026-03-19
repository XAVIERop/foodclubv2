-- Complete Cafe Automation Setup
-- Step 1: Set timing windows for all cafes
-- Step 2: Enable smart automation that checks timing windows every 15 minutes
--
-- RUN THIS SCRIPT IN ORDER:
-- 1. First run: scripts/set_automatic_timing_windows.sql (sets timing windows)
-- 2. Then run: scripts/setup_smart_cafe_automation.sql (enables automation)
-- OR just run this combined script

-- =====================================================
-- STEP 1: SET TIMING WINDOWS FOR ALL CAFES
-- =====================================================

-- GHS CAFES: 11:00 AM - 2:00 AM (crosses midnight)
UPDATE cafes
SET 
  -- Delivery timing
  delivery_start_time = '11:00:00',
  delivery_end_time = '02:00:00',
  delivery_crosses_midnight = true,
  
  -- Dine-in timing
  dine_in_start_time = '11:00:00',
  dine_in_end_time = '23:00:00',
  
  -- Takeaway timing
  takeaway_start_time = '11:00:00',
  takeaway_end_time = '23:00:00',
  
  -- Ensure order types are enabled
  delivery_enabled = true,
  dine_in_enabled = true,
  takeaway_enabled = true,
  
  -- Updated timestamp
  updated_at = NOW()
WHERE location_scope = 'ghs';

-- OFF-CAMPUS CAFES: 11:00 AM - 10:00 PM (no midnight crossing)
UPDATE cafes
SET 
  -- Delivery timing
  delivery_start_time = '11:00:00',
  delivery_end_time = '22:00:00',
  delivery_crosses_midnight = false,
  
  -- Dine-in timing
  dine_in_start_time = '11:00:00',
  dine_in_end_time = '22:00:00',
  
  -- Takeaway timing
  takeaway_start_time = '11:00:00',
  takeaway_end_time = '22:00:00',
  
  -- Ensure order types are enabled
  delivery_enabled = true,
  dine_in_enabled = true,
  takeaway_enabled = true,
  
  -- Updated timestamp
  updated_at = NOW()
WHERE location_scope = 'off_campus';

-- =====================================================
-- STEP 2: SETUP SMART AUTOMATION
-- =====================================================

-- Clean up old automation jobs
DO $$
BEGIN
  BEGIN PERFORM cron.unschedule('auto-close-cafes-2am'); EXCEPTION WHEN OTHERS THEN NULL; END;
  BEGIN PERFORM cron.unschedule('auto-reopen-cafes-11am'); EXCEPTION WHEN OTHERS THEN NULL; END;
  BEGIN PERFORM cron.unschedule('close-cafes-2am'); EXCEPTION WHEN OTHERS THEN NULL; END;
  BEGIN PERFORM cron.unschedule('reopen-cafes-11am'); EXCEPTION WHEN OTHERS THEN NULL; END;
  BEGIN PERFORM cron.unschedule('smart-cafe-automation'); EXCEPTION WHEN OTHERS THEN NULL; END;
END $$;

-- Create smart automation function
CREATE OR REPLACE FUNCTION auto_toggle_cafes_by_timing()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    current_ist TIMESTAMP WITH TIME ZONE;
    current_hour INTEGER;
    current_minute INTEGER;
    current_minutes INTEGER;
    
    opened_count INTEGER := 0;
    closed_count INTEGER := 0;
    skipped_count INTEGER := 0;
    
    cafe_record RECORD;
    
    should_be_open_delivery BOOLEAN;
    should_be_open_dine_in BOOLEAN;
    should_be_open_takeaway BOOLEAN;
    should_be_open_overall BOOLEAN;
    
    start_minutes INTEGER;
    end_minutes INTEGER;
    
    result JSON;
BEGIN
    current_ist := NOW() AT TIME ZONE 'Asia/Kolkata';
    current_hour := EXTRACT(HOUR FROM current_ist);
    current_minute := EXTRACT(MINUTE FROM current_ist);
    current_minutes := current_hour * 60 + current_minute;
    
    FOR cafe_record IN 
        SELECT 
            id, name, location_scope,
            accepting_orders, accept_delivery_orders, accept_table_orders,
            delivery_enabled, dine_in_enabled, takeaway_enabled,
            delivery_start_time, delivery_end_time, delivery_crosses_midnight,
            dine_in_start_time, dine_in_end_time,
            takeaway_start_time, takeaway_end_time
        FROM public.cafes
        WHERE is_active = true
    LOOP
        IF cafe_record.delivery_start_time IS NULL OR cafe_record.delivery_end_time IS NULL THEN
            skipped_count := skipped_count + 1;
            CONTINUE;
        END IF;
        
        -- Check Delivery Timing
        should_be_open_delivery := false;
        IF cafe_record.delivery_enabled = true THEN
            start_minutes := EXTRACT(HOUR FROM cafe_record.delivery_start_time) * 60 + 
                            EXTRACT(MINUTE FROM cafe_record.delivery_start_time);
            end_minutes := EXTRACT(HOUR FROM cafe_record.delivery_end_time) * 60 + 
                          EXTRACT(MINUTE FROM cafe_record.delivery_end_time);
            
            IF start_minutes = 0 AND end_minutes >= 1439 THEN
                should_be_open_delivery := true;
            ELSIF cafe_record.delivery_crosses_midnight = true THEN
                should_be_open_delivery := (current_minutes >= start_minutes OR current_minutes <= end_minutes);
            ELSE
                should_be_open_delivery := (current_minutes >= start_minutes AND current_minutes <= end_minutes);
            END IF;
        END IF;
        
        -- Check Dine-In Timing
        should_be_open_dine_in := false;
        IF cafe_record.dine_in_enabled = true AND 
           cafe_record.dine_in_start_time IS NOT NULL AND 
           cafe_record.dine_in_end_time IS NOT NULL THEN
            start_minutes := EXTRACT(HOUR FROM cafe_record.dine_in_start_time) * 60 + 
                            EXTRACT(MINUTE FROM cafe_record.dine_in_start_time);
            end_minutes := EXTRACT(HOUR FROM cafe_record.dine_in_end_time) * 60 + 
                          EXTRACT(MINUTE FROM cafe_record.dine_in_end_time);
            should_be_open_dine_in := (current_minutes >= start_minutes AND current_minutes <= end_minutes);
        END IF;
        
        -- Check Takeaway Timing
        should_be_open_takeaway := false;
        IF cafe_record.takeaway_enabled = true AND 
           cafe_record.takeaway_start_time IS NOT NULL AND 
           cafe_record.takeaway_end_time IS NOT NULL THEN
            start_minutes := EXTRACT(HOUR FROM cafe_record.takeaway_start_time) * 60 + 
                            EXTRACT(MINUTE FROM cafe_record.takeaway_start_time);
            end_minutes := EXTRACT(HOUR FROM cafe_record.takeaway_end_time) * 60 + 
                          EXTRACT(MINUTE FROM cafe_record.takeaway_end_time);
            should_be_open_takeaway := (current_minutes >= start_minutes AND current_minutes <= end_minutes);
        END IF;
        
        -- Determine Overall Status
        should_be_open_overall := should_be_open_delivery OR should_be_open_dine_in OR should_be_open_takeaway;
        
        -- Update Cafe Status
        IF should_be_open_overall THEN
            IF cafe_record.accepting_orders = false OR
               cafe_record.accept_delivery_orders != should_be_open_delivery OR
               cafe_record.accept_table_orders != should_be_open_dine_in THEN
                
                UPDATE public.cafes
                SET 
                    accepting_orders = true,
                    accept_delivery_orders = should_be_open_delivery,
                    accept_table_orders = should_be_open_dine_in,
                    updated_at = NOW()
                WHERE id = cafe_record.id;
                
                opened_count := opened_count + 1;
            END IF;
        ELSE
            IF cafe_record.accepting_orders = true OR
               cafe_record.accept_delivery_orders = true OR
               cafe_record.accept_table_orders = true THEN
                
                UPDATE public.cafes
                SET 
                    accepting_orders = false,
                    accept_delivery_orders = false,
                    accept_table_orders = false,
                    updated_at = NOW()
                WHERE id = cafe_record.id;
                
                closed_count := closed_count + 1;
            END IF;
        END IF;
    END LOOP;
    
    result := json_build_object(
        'success', true,
        'timestamp', NOW(),
        'timestamp_ist', current_ist,
        'current_time_minutes', current_minutes,
        'opened_count', opened_count,
        'closed_count', closed_count,
        'skipped_count', skipped_count,
        'message', format('Automation complete: %s opened, %s closed, %s skipped', 
                         opened_count, closed_count, skipped_count)
    );
    
    RAISE NOTICE 'AUTOMATION: % cafes opened, % cafes closed, % skipped at IST: %', 
                 opened_count, closed_count, skipped_count, current_ist;
    
    RETURN result;
END;
$$;

-- Schedule automation to run every 15 minutes
SELECT cron.schedule(
    'smart-cafe-automation',
    '*/15 * * * *',  -- Every 15 minutes
    'SELECT auto_toggle_cafes_by_timing();'
);

-- Grant permissions
GRANT EXECUTE ON FUNCTION auto_toggle_cafes_by_timing() TO authenticated;
GRANT EXECUTE ON FUNCTION auto_toggle_cafes_by_timing() TO service_role;

-- =====================================================
-- STEP 3: VERIFY SETUP
-- =====================================================

-- Verify timing windows
SELECT 
    location_scope,
    COUNT(*) as cafe_count,
    COUNT(CASE WHEN delivery_start_time = '11:00:00' THEN 1 END) as with_11am_start
FROM cafes
GROUP BY location_scope;

-- Verify automation job
SELECT 
    jobid,
    jobname,
    schedule,
    command,
    active
FROM cron.job
WHERE jobname = 'smart-cafe-automation';

-- Test automation function (optional - uncomment to test)
-- SELECT auto_toggle_cafes_by_timing();

-- Step 1: Set timing windows for all cafes
-- Step 2: Enable smart automation that checks timing windows every 15 minutes
--
-- RUN THIS SCRIPT IN ORDER:
-- 1. First run: scripts/set_automatic_timing_windows.sql (sets timing windows)
-- 2. Then run: scripts/setup_smart_cafe_automation.sql (enables automation)
-- OR just run this combined script

-- =====================================================
-- STEP 1: SET TIMING WINDOWS FOR ALL CAFES
-- =====================================================

-- GHS CAFES: 11:00 AM - 2:00 AM (crosses midnight)
UPDATE cafes
SET 
  -- Delivery timing
  delivery_start_time = '11:00:00',
  delivery_end_time = '02:00:00',
  delivery_crosses_midnight = true,
  
  -- Dine-in timing
  dine_in_start_time = '11:00:00',
  dine_in_end_time = '23:00:00',
  
  -- Takeaway timing
  takeaway_start_time = '11:00:00',
  takeaway_end_time = '23:00:00',
  
  -- Ensure order types are enabled
  delivery_enabled = true,
  dine_in_enabled = true,
  takeaway_enabled = true,
  
  -- Updated timestamp
  updated_at = NOW()
WHERE location_scope = 'ghs';

-- OFF-CAMPUS CAFES: 11:00 AM - 10:00 PM (no midnight crossing)
UPDATE cafes
SET 
  -- Delivery timing
  delivery_start_time = '11:00:00',
  delivery_end_time = '22:00:00',
  delivery_crosses_midnight = false,
  
  -- Dine-in timing
  dine_in_start_time = '11:00:00',
  dine_in_end_time = '22:00:00',
  
  -- Takeaway timing
  takeaway_start_time = '11:00:00',
  takeaway_end_time = '22:00:00',
  
  -- Ensure order types are enabled
  delivery_enabled = true,
  dine_in_enabled = true,
  takeaway_enabled = true,
  
  -- Updated timestamp
  updated_at = NOW()
WHERE location_scope = 'off_campus';

-- =====================================================
-- STEP 2: SETUP SMART AUTOMATION
-- =====================================================

-- Clean up old automation jobs
DO $$
BEGIN
  BEGIN PERFORM cron.unschedule('auto-close-cafes-2am'); EXCEPTION WHEN OTHERS THEN NULL; END;
  BEGIN PERFORM cron.unschedule('auto-reopen-cafes-11am'); EXCEPTION WHEN OTHERS THEN NULL; END;
  BEGIN PERFORM cron.unschedule('close-cafes-2am'); EXCEPTION WHEN OTHERS THEN NULL; END;
  BEGIN PERFORM cron.unschedule('reopen-cafes-11am'); EXCEPTION WHEN OTHERS THEN NULL; END;
  BEGIN PERFORM cron.unschedule('smart-cafe-automation'); EXCEPTION WHEN OTHERS THEN NULL; END;
END $$;

-- Create smart automation function
CREATE OR REPLACE FUNCTION auto_toggle_cafes_by_timing()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    current_ist TIMESTAMP WITH TIME ZONE;
    current_hour INTEGER;
    current_minute INTEGER;
    current_minutes INTEGER;
    
    opened_count INTEGER := 0;
    closed_count INTEGER := 0;
    skipped_count INTEGER := 0;
    
    cafe_record RECORD;
    
    should_be_open_delivery BOOLEAN;
    should_be_open_dine_in BOOLEAN;
    should_be_open_takeaway BOOLEAN;
    should_be_open_overall BOOLEAN;
    
    start_minutes INTEGER;
    end_minutes INTEGER;
    
    result JSON;
BEGIN
    current_ist := NOW() AT TIME ZONE 'Asia/Kolkata';
    current_hour := EXTRACT(HOUR FROM current_ist);
    current_minute := EXTRACT(MINUTE FROM current_ist);
    current_minutes := current_hour * 60 + current_minute;
    
    FOR cafe_record IN 
        SELECT 
            id, name, location_scope,
            accepting_orders, accept_delivery_orders, accept_table_orders,
            delivery_enabled, dine_in_enabled, takeaway_enabled,
            delivery_start_time, delivery_end_time, delivery_crosses_midnight,
            dine_in_start_time, dine_in_end_time,
            takeaway_start_time, takeaway_end_time
        FROM public.cafes
        WHERE is_active = true
    LOOP
        IF cafe_record.delivery_start_time IS NULL OR cafe_record.delivery_end_time IS NULL THEN
            skipped_count := skipped_count + 1;
            CONTINUE;
        END IF;
        
        -- Check Delivery Timing
        should_be_open_delivery := false;
        IF cafe_record.delivery_enabled = true THEN
            start_minutes := EXTRACT(HOUR FROM cafe_record.delivery_start_time) * 60 + 
                            EXTRACT(MINUTE FROM cafe_record.delivery_start_time);
            end_minutes := EXTRACT(HOUR FROM cafe_record.delivery_end_time) * 60 + 
                          EXTRACT(MINUTE FROM cafe_record.delivery_end_time);
            
            IF start_minutes = 0 AND end_minutes >= 1439 THEN
                should_be_open_delivery := true;
            ELSIF cafe_record.delivery_crosses_midnight = true THEN
                should_be_open_delivery := (current_minutes >= start_minutes OR current_minutes <= end_minutes);
            ELSE
                should_be_open_delivery := (current_minutes >= start_minutes AND current_minutes <= end_minutes);
            END IF;
        END IF;
        
        -- Check Dine-In Timing
        should_be_open_dine_in := false;
        IF cafe_record.dine_in_enabled = true AND 
           cafe_record.dine_in_start_time IS NOT NULL AND 
           cafe_record.dine_in_end_time IS NOT NULL THEN
            start_minutes := EXTRACT(HOUR FROM cafe_record.dine_in_start_time) * 60 + 
                            EXTRACT(MINUTE FROM cafe_record.dine_in_start_time);
            end_minutes := EXTRACT(HOUR FROM cafe_record.dine_in_end_time) * 60 + 
                          EXTRACT(MINUTE FROM cafe_record.dine_in_end_time);
            should_be_open_dine_in := (current_minutes >= start_minutes AND current_minutes <= end_minutes);
        END IF;
        
        -- Check Takeaway Timing
        should_be_open_takeaway := false;
        IF cafe_record.takeaway_enabled = true AND 
           cafe_record.takeaway_start_time IS NOT NULL AND 
           cafe_record.takeaway_end_time IS NOT NULL THEN
            start_minutes := EXTRACT(HOUR FROM cafe_record.takeaway_start_time) * 60 + 
                            EXTRACT(MINUTE FROM cafe_record.takeaway_start_time);
            end_minutes := EXTRACT(HOUR FROM cafe_record.takeaway_end_time) * 60 + 
                          EXTRACT(MINUTE FROM cafe_record.takeaway_end_time);
            should_be_open_takeaway := (current_minutes >= start_minutes AND current_minutes <= end_minutes);
        END IF;
        
        -- Determine Overall Status
        should_be_open_overall := should_be_open_delivery OR should_be_open_dine_in OR should_be_open_takeaway;
        
        -- Update Cafe Status
        IF should_be_open_overall THEN
            IF cafe_record.accepting_orders = false OR
               cafe_record.accept_delivery_orders != should_be_open_delivery OR
               cafe_record.accept_table_orders != should_be_open_dine_in THEN
                
                UPDATE public.cafes
                SET 
                    accepting_orders = true,
                    accept_delivery_orders = should_be_open_delivery,
                    accept_table_orders = should_be_open_dine_in,
                    updated_at = NOW()
                WHERE id = cafe_record.id;
                
                opened_count := opened_count + 1;
            END IF;
        ELSE
            IF cafe_record.accepting_orders = true OR
               cafe_record.accept_delivery_orders = true OR
               cafe_record.accept_table_orders = true THEN
                
                UPDATE public.cafes
                SET 
                    accepting_orders = false,
                    accept_delivery_orders = false,
                    accept_table_orders = false,
                    updated_at = NOW()
                WHERE id = cafe_record.id;
                
                closed_count := closed_count + 1;
            END IF;
        END IF;
    END LOOP;
    
    result := json_build_object(
        'success', true,
        'timestamp', NOW(),
        'timestamp_ist', current_ist,
        'current_time_minutes', current_minutes,
        'opened_count', opened_count,
        'closed_count', closed_count,
        'skipped_count', skipped_count,
        'message', format('Automation complete: %s opened, %s closed, %s skipped', 
                         opened_count, closed_count, skipped_count)
    );
    
    RAISE NOTICE 'AUTOMATION: % cafes opened, % cafes closed, % skipped at IST: %', 
                 opened_count, closed_count, skipped_count, current_ist;
    
    RETURN result;
END;
$$;

-- Schedule automation to run every 15 minutes
SELECT cron.schedule(
    'smart-cafe-automation',
    '*/15 * * * *',  -- Every 15 minutes
    'SELECT auto_toggle_cafes_by_timing();'
);

-- Grant permissions
GRANT EXECUTE ON FUNCTION auto_toggle_cafes_by_timing() TO authenticated;
GRANT EXECUTE ON FUNCTION auto_toggle_cafes_by_timing() TO service_role;

-- =====================================================
-- STEP 3: VERIFY SETUP
-- =====================================================

-- Verify timing windows
SELECT 
    location_scope,
    COUNT(*) as cafe_count,
    COUNT(CASE WHEN delivery_start_time = '11:00:00' THEN 1 END) as with_11am_start
FROM cafes
GROUP BY location_scope;

-- Verify automation job
SELECT 
    jobid,
    jobname,
    schedule,
    command,
    active
FROM cron.job
WHERE jobname = 'smart-cafe-automation';

-- Test automation function (optional - uncomment to test)
-- SELECT auto_toggle_cafes_by_timing();











