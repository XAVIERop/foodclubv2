-- Test Rating Trigger
-- Run this to verify the trigger is working correctly

-- 1. Check if trigger exists
SELECT 
    tgname as trigger_name,
    tgrelid::regclass as table_name,
    tgenabled as is_enabled
FROM pg_trigger 
WHERE tgname = 'cafe_ratings_update_trigger';

-- 2. Check if function exists
SELECT 
    proname as function_name,
    prosrc as function_source
FROM pg_proc 
WHERE proname = 'update_cafe_rating_stats';

-- 3. Get a test cafe and user
DO $$
DECLARE
    test_cafe_id UUID;
    test_user_id UUID;
    current_avg DECIMAL(3,2);
    current_total INTEGER;
    new_avg DECIMAL(3,2);
    new_total INTEGER;
    test_ratings INTEGER[];
    test_count INTEGER;
    test_avg DECIMAL(3,2);
BEGIN
    -- Get test cafe
    SELECT id INTO test_cafe_id FROM cafes LIMIT 1;
    
    IF test_cafe_id IS NULL THEN
        RAISE NOTICE 'No cafes found for testing';
        RETURN;
    END IF;
    
    -- Get current average
    SELECT average_rating, total_ratings 
    INTO current_avg, current_total
    FROM cafes 
    WHERE id = test_cafe_id;
    
    RAISE NOTICE 'Test cafe: %', test_cafe_id;
    RAISE NOTICE 'Current average: %, total: %', current_avg, current_total;
    
    -- Get all current ratings for this cafe
    SELECT 
        ARRAY_AGG(rating ORDER BY created_at),
        COUNT(*),
        AVG(rating)::DECIMAL(3,2)
    INTO 
        test_ratings,
        test_count,
        test_avg
    FROM cafe_ratings
    WHERE cafe_id = test_cafe_id;
    
    RAISE NOTICE 'Current ratings in cafe_ratings: %', test_ratings;
    RAISE NOTICE 'Count: %, Average: %', test_count, test_avg;
    
    -- Check if they match
    IF current_avg = test_avg AND current_total = test_count THEN
        RAISE NOTICE '✅ Ratings match! Trigger is working correctly.';
    ELSE
        RAISE WARNING '❌ MISMATCH! Trigger is NOT working correctly.';
        RAISE WARNING '   cafes.average_rating = %, but should be %', current_avg, test_avg;
        RAISE WARNING '   cafes.total_ratings = %, but should be %', current_total, test_count;
    END IF;
END $$;

-- 4. Manually test the trigger by calling the function
DO $$
DECLARE
    test_cafe_id UUID;
BEGIN
    SELECT id INTO test_cafe_id FROM cafes LIMIT 1;
    
    IF test_cafe_id IS NOT NULL THEN
        RAISE NOTICE 'Testing trigger function manually...';
        PERFORM update_cafe_rating_stats(test_cafe_id);
        RAISE NOTICE 'Function executed. Check cafes table for updated values.';
    END IF;
END $$;

