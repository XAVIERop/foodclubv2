-- Comprehensive Diagnostic for Rating System
-- This will tell us exactly what's wrong

-- 1. Check if trigger exists and is enabled
SELECT 
    tgname as trigger_name,
    tgrelid::regclass as table_name,
    tgenabled as is_enabled,
    CASE tgenabled
        WHEN 'O' THEN 'Origin (enabled)'
        WHEN 'D' THEN 'Disabled'
        WHEN 'R' THEN 'Replica (disabled)'
        WHEN 'A' THEN 'Always (enabled)'
        ELSE 'Unknown'
    END as status
FROM pg_trigger 
WHERE tgname = 'cafe_ratings_update_trigger';

-- 2. Check function exists
SELECT 
    proname as function_name,
    prokind as function_type,
    prosecdef as is_security_definer
FROM pg_proc 
WHERE proname IN ('update_cafe_rating_stats', 'trigger_update_cafe_rating_stats');

-- 3. Check a specific cafe's ratings
DO $$
DECLARE
    test_cafe_id UUID;
    stored_avg DECIMAL(3,2);
    stored_total INTEGER;
    all_ratings INTEGER[];
    calculated_avg DECIMAL(3,2);
    calculated_total INTEGER;
    rating_sum INTEGER;
BEGIN
    -- Get first cafe with ratings
    SELECT cafe_id INTO test_cafe_id
    FROM cafe_ratings
    GROUP BY cafe_id
    HAVING COUNT(*) > 0
    LIMIT 1;
    
    IF test_cafe_id IS NULL THEN
        RAISE NOTICE 'No cafes with ratings found';
        RETURN;
    END IF;
    
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Diagnosing cafe: %', test_cafe_id;
    RAISE NOTICE '========================================';
    
    -- Get stored values from cafes table
    SELECT average_rating, total_ratings
    INTO stored_avg, stored_total
    FROM cafes
    WHERE id = test_cafe_id;
    
    RAISE NOTICE 'STORED in cafes table:';
    RAISE NOTICE '  average_rating: %', stored_avg;
    RAISE NOTICE '  total_ratings: %', stored_total;
    
    -- Calculate from cafe_ratings table
    SELECT 
        ARRAY_AGG(rating ORDER BY created_at),
        SUM(rating),
        COUNT(*),
        ROUND(AVG(rating)::NUMERIC, 2)::DECIMAL(3,2)
    INTO 
        all_ratings,
        rating_sum,
        calculated_total,
        calculated_avg
    FROM cafe_ratings
    WHERE cafe_id = test_cafe_id;
    
    RAISE NOTICE '';
    RAISE NOTICE 'CALCULATED from cafe_ratings table:';
    RAISE NOTICE '  All ratings: %', all_ratings;
    RAISE NOTICE '  Sum: %', rating_sum;
    RAISE NOTICE '  Count: %', calculated_total;
    RAISE NOTICE '  Average: % / % = %', rating_sum, calculated_total, calculated_avg;
    
    RAISE NOTICE '';
    RAISE NOTICE 'COMPARISON:';
    
    IF stored_avg IS NULL OR stored_total IS NULL THEN
        RAISE WARNING '  ❌ Stored values are NULL!';
    ELSIF stored_avg = calculated_avg AND stored_total = calculated_total THEN
        RAISE NOTICE '  ✅ VALUES MATCH! Trigger is working correctly.';
    ELSE
        RAISE WARNING '  ❌ MISMATCH DETECTED!';
        RAISE WARNING '     Average: stored=%, calculated=%', stored_avg, calculated_avg;
        RAISE WARNING '     Total: stored=%, calculated=%', stored_total, calculated_total;
        RAISE WARNING '     The trigger is NOT updating cafes table correctly!';
    END IF;
    
    RAISE NOTICE '========================================';
END $$;

-- 4. Test if we can manually call the function
DO $$
DECLARE
    test_cafe_id UUID;
BEGIN
    SELECT cafe_id INTO test_cafe_id
    FROM cafe_ratings
    LIMIT 1;
    
    IF test_cafe_id IS NOT NULL THEN
        RAISE NOTICE 'Manually calling update_cafe_rating_stats for cafe: %', test_cafe_id;
        PERFORM update_cafe_rating_stats(test_cafe_id);
        RAISE NOTICE 'Function call completed. Check if cafes table was updated.';
    END IF;
END $$;

-- 5. Check RLS policies on cafe_ratings
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE tablename = 'cafe_ratings';




