-- =====================================================
-- Add manual_override to cafes table
-- Prevents automation from re-opening a manually closed cafe
-- =====================================================

-- PART 1: Add column
ALTER TABLE public.cafes
ADD COLUMN IF NOT EXISTS manual_override BOOLEAN DEFAULT false;

-- Optional: track when the override was set
ALTER TABLE public.cafes
ADD COLUMN IF NOT EXISTS manual_override_at TIMESTAMPTZ DEFAULT NULL;

-- =====================================================
-- PART 2: Update the smart automation function
-- Now respects manual_override flag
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
    override_cleared_count INTEGER := 0;
    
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
    
    -- Loop through all active cafes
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
            takeaway_end_time,
            manual_override
        FROM public.cafes
        WHERE is_active = true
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
            
            IF start_minutes = 0 AND end_minutes >= 1439 THEN
                should_be_open_delivery := true;
            ELSIF cafe_record.delivery_crosses_midnight = true THEN
                should_be_open_delivery := (current_minutes >= start_minutes OR current_minutes <= end_minutes);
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
        should_be_open_overall := should_be_open_delivery OR should_be_open_dine_in OR should_be_open_takeaway;
        
        -- ============================================
        -- Handle manual_override
        -- ============================================
        IF cafe_record.manual_override = true THEN
            IF should_be_open_overall = false THEN
                -- Natural close time has arrived.
                -- Clear the override so the cafe reopens normally next cycle.
                UPDATE public.cafes
                SET 
                    manual_override = false,
                    manual_override_at = NULL,
                    accepting_orders = false,
                    accept_delivery_orders = false,
                    accept_table_orders = false,
                    updated_at = NOW()
                WHERE id = cafe_record.id;
                
                override_cleared_count := override_cleared_count + 1;
                closed_count := closed_count + 1;
                
                RAISE NOTICE 'OVERRIDE CLEARED + CLOSED: % (natural close time reached)', cafe_record.name;
            ELSE
                -- Timing says cafe should be open, but user manually closed it.
                -- Respect the manual close — do NOT reopen.
                skipped_count := skipped_count + 1;
                
                RAISE NOTICE 'SKIPPED (manual override): %', cafe_record.name;
            END IF;
            
            CONTINUE; -- Move to next cafe
        END IF;
        
        -- ============================================
        -- Normal automation (no manual override)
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
        'override_cleared_count', override_cleared_count,
        'message', format('Automation: %s opened, %s closed, %s skipped, %s overrides cleared', 
                         opened_count, closed_count, skipped_count, override_cleared_count)
    );
    
    RAISE NOTICE 'AUTOMATION: % opened, % closed, % skipped, % overrides cleared at IST: %', 
                 opened_count, closed_count, skipped_count, override_cleared_count, current_ist;
    
    RETURN result;
END;
$$;

-- =====================================================
-- PART 3: Ensure cron job is scheduled
-- =====================================================

DO $$
BEGIN
    PERFORM cron.unschedule('smart-cafe-automation');
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

SELECT cron.schedule(
    'smart-cafe-automation',
    '*/15 * * * *',
    'SELECT auto_toggle_cafes_by_timing();'
);

-- =====================================================
-- PART 4: Grant permissions
-- =====================================================

GRANT EXECUTE ON FUNCTION auto_toggle_cafes_by_timing() TO authenticated;
GRANT EXECUTE ON FUNCTION auto_toggle_cafes_by_timing() TO service_role;

-- =====================================================
-- PART 5: Verify
-- =====================================================

-- Check column exists
SELECT column_name, data_type, column_default 
FROM information_schema.columns 
WHERE table_name = 'cafes' AND column_name IN ('manual_override', 'manual_override_at');

-- Check cron job
SELECT jobid, jobname, schedule, active
FROM cron.job
WHERE jobname = 'smart-cafe-automation';

