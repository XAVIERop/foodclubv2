-- Smart Cafe Automation System
-- Automatically toggles cafes on/off based on their individual timing windows
-- Runs every 15 minutes to check and update cafe statuses

-- =====================================================
-- PART 1: Clean up old automation jobs
-- =====================================================

DO $$
BEGIN
  -- Unschedule old simple automation jobs
  BEGIN
    PERFORM cron.unschedule('auto-close-cafes-2am');
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  
  BEGIN
    PERFORM cron.unschedule('auto-reopen-cafes-11am');
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  
  BEGIN
    PERFORM cron.unschedule('close-cafes-2am');
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  
  BEGIN
    PERFORM cron.unschedule('reopen-cafes-11am');
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
END $$;

-- =====================================================
-- PART 2: Create smart automation function
-- =====================================================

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
    
    -- Counters
    opened_count INTEGER := 0;
    closed_count INTEGER := 0;
    skipped_count INTEGER := 0;
    
    -- Cafe record
    cafe_record RECORD;
    
    -- Status flags
    should_be_open_delivery BOOLEAN;
    should_be_open_dine_in BOOLEAN;
    should_be_open_takeaway BOOLEAN;
    should_be_open_overall BOOLEAN;
    
    -- Time parsing helpers
    start_minutes INTEGER;
    end_minutes INTEGER;
    
    result JSON;
BEGIN
    -- Get current IST time
    current_ist := NOW() AT TIME ZONE 'Asia/Kolkata';
    current_hour := EXTRACT(HOUR FROM current_ist);
    current_minute := EXTRACT(MINUTE FROM current_ist);
    current_minutes := current_hour * 60 + current_minute;
    
    -- Loop through all cafes
    FOR cafe_record IN 
        SELECT 
            id,
            name,
            location_scope,
            accepting_orders,
            accept_delivery_orders,
            accept_table_orders,
            delivery_enabled,
            dine_in_enabled,
            takeaway_enabled,
            delivery_start_time,
            delivery_end_time,
            delivery_crosses_midnight,
            dine_in_start_time,
            dine_in_end_time,
            takeaway_start_time,
            takeaway_end_time
        FROM public.cafes
        WHERE is_active = true  -- Only process active cafes
    LOOP
        -- Skip if cafe doesn't have timing configured
        IF cafe_record.delivery_start_time IS NULL OR cafe_record.delivery_end_time IS NULL THEN
            skipped_count := skipped_count + 1;
            CONTINUE;
        END IF;
        
        -- ============================================
        -- Check Delivery Timing
        -- ============================================
        should_be_open_delivery := false;
        
        IF cafe_record.delivery_enabled = true THEN
            start_minutes := EXTRACT(HOUR FROM cafe_record.delivery_start_time) * 60 + 
                            EXTRACT(MINUTE FROM cafe_record.delivery_start_time);
            end_minutes := EXTRACT(HOUR FROM cafe_record.delivery_end_time) * 60 + 
                          EXTRACT(MINUTE FROM cafe_record.delivery_end_time);
            
            -- Check for 24/7 (00:00:00 to 23:59:59)
            IF start_minutes = 0 AND end_minutes >= 1439 THEN
                should_be_open_delivery := true;
            -- Check for midnight crossing
            ELSIF cafe_record.delivery_crosses_midnight = true THEN
                should_be_open_delivery := (current_minutes >= start_minutes OR current_minutes <= end_minutes);
            -- Normal window
            ELSE
                should_be_open_delivery := (current_minutes >= start_minutes AND current_minutes <= end_minutes);
            END IF;
        END IF;
        
        -- ============================================
        -- Check Dine-In Timing
        -- ============================================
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
        
        -- ============================================
        -- Check Takeaway Timing
        -- ============================================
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
        
        -- ============================================
        -- Determine Overall Status
        -- ============================================
        -- Cafe should be open if ANY order type is available
        should_be_open_overall := should_be_open_delivery OR should_be_open_dine_in OR should_be_open_takeaway;
        
        -- ============================================
        -- Update Cafe Status
        -- ============================================
        IF should_be_open_overall THEN
            -- Cafe should be open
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
            -- Cafe should be closed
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
    
    -- Build result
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

-- =====================================================
-- PART 3: Schedule automation to run every 15 minutes
-- =====================================================

-- Unschedule old job if exists
DO $$
BEGIN
    PERFORM cron.unschedule('smart-cafe-automation');
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- Schedule new job (runs every 15 minutes)
-- Note: pg_cron uses UTC, so adjust times accordingly
-- Every 15 minutes = '*/15 * * * *'
SELECT cron.schedule(
    'smart-cafe-automation',                    -- job name
    '*/15 * * * *',                             -- cron: every 15 minutes
    'SELECT auto_toggle_cafes_by_timing();'     -- SQL to execute
);

-- =====================================================
-- PART 4: Grant permissions
-- =====================================================

GRANT EXECUTE ON FUNCTION auto_toggle_cafes_by_timing() TO authenticated;
GRANT EXECUTE ON FUNCTION auto_toggle_cafes_by_timing() TO service_role;

-- =====================================================
-- PART 5: Test the function manually
-- =====================================================

-- Uncomment to test immediately:
-- SELECT auto_toggle_cafes_by_timing();

-- =====================================================
-- PART 6: Verification query
-- =====================================================

-- Check current automation status
SELECT 
    jobid,
    jobname,
    schedule,
    command,
    nodename,
    nodeport,
    database,
    username,
    active
FROM cron.job
WHERE jobname = 'smart-cafe-automation';

-- Automatically toggles cafes on/off based on their individual timing windows
-- Runs every 15 minutes to check and update cafe statuses

-- =====================================================
-- PART 1: Clean up old automation jobs
-- =====================================================

DO $$
BEGIN
  -- Unschedule old simple automation jobs
  BEGIN
    PERFORM cron.unschedule('auto-close-cafes-2am');
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  
  BEGIN
    PERFORM cron.unschedule('auto-reopen-cafes-11am');
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  
  BEGIN
    PERFORM cron.unschedule('close-cafes-2am');
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  
  BEGIN
    PERFORM cron.unschedule('reopen-cafes-11am');
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
END $$;

-- =====================================================
-- PART 2: Create smart automation function
-- =====================================================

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
    
    -- Counters
    opened_count INTEGER := 0;
    closed_count INTEGER := 0;
    skipped_count INTEGER := 0;
    
    -- Cafe record
    cafe_record RECORD;
    
    -- Status flags
    should_be_open_delivery BOOLEAN;
    should_be_open_dine_in BOOLEAN;
    should_be_open_takeaway BOOLEAN;
    should_be_open_overall BOOLEAN;
    
    -- Time parsing helpers
    start_minutes INTEGER;
    end_minutes INTEGER;
    
    result JSON;
BEGIN
    -- Get current IST time
    current_ist := NOW() AT TIME ZONE 'Asia/Kolkata';
    current_hour := EXTRACT(HOUR FROM current_ist);
    current_minute := EXTRACT(MINUTE FROM current_ist);
    current_minutes := current_hour * 60 + current_minute;
    
    -- Loop through all cafes
    FOR cafe_record IN 
        SELECT 
            id,
            name,
            location_scope,
            accepting_orders,
            accept_delivery_orders,
            accept_table_orders,
            delivery_enabled,
            dine_in_enabled,
            takeaway_enabled,
            delivery_start_time,
            delivery_end_time,
            delivery_crosses_midnight,
            dine_in_start_time,
            dine_in_end_time,
            takeaway_start_time,
            takeaway_end_time
        FROM public.cafes
        WHERE is_active = true  -- Only process active cafes
    LOOP
        -- Skip if cafe doesn't have timing configured
        IF cafe_record.delivery_start_time IS NULL OR cafe_record.delivery_end_time IS NULL THEN
            skipped_count := skipped_count + 1;
            CONTINUE;
        END IF;
        
        -- ============================================
        -- Check Delivery Timing
        -- ============================================
        should_be_open_delivery := false;
        
        IF cafe_record.delivery_enabled = true THEN
            start_minutes := EXTRACT(HOUR FROM cafe_record.delivery_start_time) * 60 + 
                            EXTRACT(MINUTE FROM cafe_record.delivery_start_time);
            end_minutes := EXTRACT(HOUR FROM cafe_record.delivery_end_time) * 60 + 
                          EXTRACT(MINUTE FROM cafe_record.delivery_end_time);
            
            -- Check for 24/7 (00:00:00 to 23:59:59)
            IF start_minutes = 0 AND end_minutes >= 1439 THEN
                should_be_open_delivery := true;
            -- Check for midnight crossing
            ELSIF cafe_record.delivery_crosses_midnight = true THEN
                should_be_open_delivery := (current_minutes >= start_minutes OR current_minutes <= end_minutes);
            -- Normal window
            ELSE
                should_be_open_delivery := (current_minutes >= start_minutes AND current_minutes <= end_minutes);
            END IF;
        END IF;
        
        -- ============================================
        -- Check Dine-In Timing
        -- ============================================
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
        
        -- ============================================
        -- Check Takeaway Timing
        -- ============================================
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
        
        -- ============================================
        -- Determine Overall Status
        -- ============================================
        -- Cafe should be open if ANY order type is available
        should_be_open_overall := should_be_open_delivery OR should_be_open_dine_in OR should_be_open_takeaway;
        
        -- ============================================
        -- Update Cafe Status
        -- ============================================
        IF should_be_open_overall THEN
            -- Cafe should be open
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
            -- Cafe should be closed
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
    
    -- Build result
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

-- =====================================================
-- PART 3: Schedule automation to run every 15 minutes
-- =====================================================

-- Unschedule old job if exists
DO $$
BEGIN
    PERFORM cron.unschedule('smart-cafe-automation');
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- Schedule new job (runs every 15 minutes)
-- Note: pg_cron uses UTC, so adjust times accordingly
-- Every 15 minutes = '*/15 * * * *'
SELECT cron.schedule(
    'smart-cafe-automation',                    -- job name
    '*/15 * * * *',                             -- cron: every 15 minutes
    'SELECT auto_toggle_cafes_by_timing();'     -- SQL to execute
);

-- =====================================================
-- PART 4: Grant permissions
-- =====================================================

GRANT EXECUTE ON FUNCTION auto_toggle_cafes_by_timing() TO authenticated;
GRANT EXECUTE ON FUNCTION auto_toggle_cafes_by_timing() TO service_role;

-- =====================================================
-- PART 5: Test the function manually
-- =====================================================

-- Uncomment to test immediately:
-- SELECT auto_toggle_cafes_by_timing();

-- =====================================================
-- PART 6: Verification query
-- =====================================================

-- Check current automation status
SELECT 
    jobid,
    jobname,
    schedule,
    command,
    nodename,
    nodeport,
    database,
    username,
    active
FROM cron.job
WHERE jobname = 'smart-cafe-automation';











