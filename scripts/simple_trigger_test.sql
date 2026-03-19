-- Simple Test: Check if trigger is working
-- Run this and share the output

-- Step 1: Pick a cafe that has ratings
DO $$
DECLARE
    test_cafe_id UUID;
    test_cafe_name TEXT;
    stored_avg DECIMAL(3,2);
    stored_total INTEGER;
    calculated_avg DECIMAL(3,2);
    calculated_total INTEGER;
    all_ratings INTEGER[];
BEGIN
    -- Get a cafe with ratings
    SELECT 
        cr.cafe_id,
        c.name,
        c.average_rating,
        c.total_ratings
    INTO 
        test_cafe_id,
        test_cafe_name,
        stored_avg,
        stored_total
    FROM cafe_ratings cr
    JOIN cafes c ON c.id = cr.cafe_id
    GROUP BY cr.cafe_id, c.name, c.average_rating, c.total_ratings
    HAVING COUNT(*) > 0
    LIMIT 1;
    
    IF test_cafe_id IS NULL THEN
        RAISE NOTICE 'No cafes with ratings found';
        RETURN;
    END IF;
    
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Testing cafe: % (%)', test_cafe_name, test_cafe_id;
    RAISE NOTICE '========================================';
    
    -- Get what's stored in cafes table
    RAISE NOTICE 'STORED in cafes table:';
    RAISE NOTICE '  average_rating: %', stored_avg;
    RAISE NOTICE '  total_ratings: %', stored_total;
    
    -- Calculate what it SHOULD be from cafe_ratings
    SELECT 
        ARRAY_AGG(rating ORDER BY created_at),
        ROUND(AVG(rating)::NUMERIC, 2)::DECIMAL(3,2),
        COUNT(*)
    INTO 
        all_ratings,
        calculated_avg,
        calculated_total
    FROM cafe_ratings
    WHERE cafe_id = test_cafe_id;
    
    RAISE NOTICE '';
    RAISE NOTICE 'CALCULATED from cafe_ratings table:';
    RAISE NOTICE '  All ratings: %', all_ratings;
    RAISE NOTICE '  Average: %', calculated_avg;
    RAISE NOTICE '  Total: %', calculated_total;
    
    RAISE NOTICE '';
    RAISE NOTICE 'RESULT:';
    
    IF stored_avg IS NULL OR stored_total IS NULL THEN
        RAISE WARNING '  ❌ Stored values are NULL!';
        RAISE WARNING '  The trigger is NOT working!';
    ELSIF ABS(stored_avg - calculated_avg) < 0.01 AND stored_total = calculated_total THEN
        RAISE NOTICE '  ✅ VALUES MATCH!';
        RAISE NOTICE '  The trigger IS working correctly.';
        RAISE NOTICE '  The average is calculated from ALL users'' ratings.';
    ELSE
        RAISE WARNING '  ❌ MISMATCH!';
        RAISE WARNING '  Stored average: %, but should be: %', stored_avg, calculated_avg;
        RAISE WARNING '  Stored total: %, but should be: %', stored_total, calculated_total;
        RAISE WARNING '  The trigger is NOT updating correctly!';
    END IF;
    
    RAISE NOTICE '========================================';
END $$;




