-- =====================================================
-- FIX close_all_cafes_automated TO SKIP OFF-CAMPUS CAFES
-- =====================================================
-- This modifies the automation function to NOT close
-- off-campus cafes (like Banna's Chowki) that should be 24/7
-- =====================================================

-- Update close_all_cafes_automated to skip off-campus cafes
CREATE OR REPLACE FUNCTION close_all_cafes_automated()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    closed_count INTEGER := 0;
    result JSON;
    ist_timestamp TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Update cafes to stop accepting orders, BUT SKIP off-campus cafes (24/7)
  UPDATE public.cafes 
  SET 
    accepting_orders = false,
    updated_at = NOW()
  WHERE accepting_orders = true
    AND location_scope != 'off_campus'  -- Skip off-campus cafes (Banna's Chowki, Amor, etc.)
    AND auto_toggle_enabled != true;    -- Also skip cafes with auto-toggle enabled (they manage themselves)
  
  GET DIAGNOSTICS closed_count = ROW_COUNT;
  
  -- Get IST timestamp for logging (convert from UTC to IST)
  ist_timestamp := NOW() AT TIME ZONE 'Asia/Kolkata';
  
  -- Create result object
  result := json_build_object(
    'success', true,
    'timestamp', NOW(),
    'timestamp_ist', ist_timestamp,
    'action', 'close_all_cafes',
    'closed_count', closed_count,
    'message', 'GHS cafes closed (off-campus cafes remain open)'
  );
  
  -- Log the operation with both UTC and IST
  RAISE NOTICE 'AUTOMATION: Closed % GHS cafes at UTC: %, IST: % (Off-campus cafes skipped)', 
    closed_count, NOW(), ist_timestamp;
  
  RETURN result;
END;
$$;

-- Also update reopen_all_cafes_automated to skip off-campus cafes
CREATE OR REPLACE FUNCTION reopen_all_cafes_automated()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    reopened_count INTEGER := 0;
    result JSON;
    ist_timestamp TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Update cafes to start accepting orders, BUT SKIP off-campus cafes (they're already 24/7)
  UPDATE public.cafes 
  SET 
    accepting_orders = true,
    updated_at = NOW()
  WHERE accepting_orders = false
    AND location_scope != 'off_campus'  -- Skip off-campus cafes (already 24/7)
    AND auto_toggle_enabled != true;    -- Skip cafes with auto-toggle (they manage themselves)
  
  GET DIAGNOSTICS reopened_count = ROW_COUNT;
  
  -- Get IST timestamp for logging (convert from UTC to IST)
  ist_timestamp := NOW() AT TIME ZONE 'Asia/Kolkata';
  
  -- Create result object
  result := json_build_object(
    'success', true,
    'timestamp', NOW(),
    'timestamp_ist', ist_timestamp,
    'action', 'reopen_all_cafes',
    'reopened_count', reopened_count,
    'message', 'GHS cafes reopened (off-campus cafes already 24/7)'
  );
  
  -- Log the operation with both UTC and IST
  RAISE NOTICE 'AUTOMATION: Reopened % GHS cafes at UTC: %, IST: % (Off-campus cafes skipped)', 
    reopened_count, NOW(), ist_timestamp;
  
  RETURN result;
END;
$$;

-- Verify the functions were updated
SELECT 
    '✅ FUNCTIONS UPDATED' as status,
    routine_name,
    CASE 
        WHEN routine_definition LIKE '%location_scope%off_campus%' THEN '✅ Skips off-campus cafes'
        ELSE '⚠️ Still affects all cafes'
    END as verification
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name IN ('close_all_cafes_automated', 'reopen_all_cafes_automated');


