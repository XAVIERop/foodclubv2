-- Live Test: Insert a rating and see if trigger fires
-- This will actually test if the trigger works when you rate

-- Step 1: Get a cafe and user for testing
DO $$
DECLARE
    test_cafe_id UUID;
    test_user_id UUID;
    before_avg DECIMAL(3,2);
    before_total INTEGER;
    after_avg DECIMAL(3,2);
    after_total INTEGER;
    all_ratings INTEGER[];
    calculated_avg DECIMAL(3,2);
BEGIN
    -- Get a cafe
    SELECT id INTO test_cafe_id FROM cafes LIMIT 1;
    
    IF test_cafe_id IS NULL THEN
        RAISE NOTICE 'No cafes found';
        RETURN;
    END IF;
    
    -- Get a user (or use a test user)
    SELECT id INTO test_user_id FROM auth.users LIMIT 1;
    
    IF test_user_id IS NULL THEN
        RAISE NOTICE 'No users found';
        RETURN;
    END IF;
    
    RAISE NOTICE 'Testing with cafe: %, user: %', test_cafe_id, test_user_id;
    
    -- Get BEFORE values
    SELECT average_rating, total_ratings 
    INTO before_avg, before_total
    FROM cafes 
    WHERE id = test_cafe_id;
    
    RAISE NOTICE 'BEFORE: average=%, total=%', before_avg, before_total;
    
    -- Get all current ratings
    SELECT ARRAY_AGG(rating), AVG(rating)::DECIMAL(3,2)
    INTO all_ratings, calculated_avg
    FROM cafe_ratings
    WHERE cafe_id = test_cafe_id;
    
    RAISE NOTICE 'Current ratings: %, calculated avg: %', all_ratings, calculated_avg;
    
    -- Insert or update a test rating (rating = 5)
    INSERT INTO cafe_ratings (cafe_id, user_id, rating, created_at, updated_at)
    VALUES (test_cafe_id, test_user_id, 5, NOW(), NOW())
    ON CONFLICT (cafe_id, user_id) 
    DO UPDATE SET 
        rating = 5,
        updated_at = NOW();
    
    RAISE NOTICE 'Rating inserted/updated. Waiting for trigger...';
    
    -- Wait a moment for trigger to fire
    PERFORM pg_sleep(0.5);
    
    -- Get AFTER values
    SELECT average_rating, total_ratings 
    INTO after_avg, after_total
    FROM cafes 
    WHERE id = test_cafe_id;
    
    RAISE NOTICE 'AFTER: average=%, total=%', after_avg, after_total;
    
    -- Get all ratings again
    SELECT ARRAY_AGG(rating), AVG(rating)::DECIMAL(3,2)
    INTO all_ratings, calculated_avg
    FROM cafe_ratings
    WHERE cafe_id = test_cafe_id;
    
    RAISE NOTICE 'All ratings now: %, calculated avg: %', all_ratings, calculated_avg;
    
    -- Check if trigger worked
    IF after_avg = calculated_avg AND after_total = (SELECT COUNT(*) FROM cafe_ratings WHERE cafe_id = test_cafe_id) THEN
        RAISE NOTICE '✅ TRIGGER IS WORKING! Average updated correctly.';
    ELSE
        RAISE WARNING '❌ TRIGGER NOT WORKING!';
        RAISE WARNING '   Stored average: %, should be: %', after_avg, calculated_avg;
        RAISE WARNING '   Stored total: %, should be: %', after_total, (SELECT COUNT(*) FROM cafe_ratings WHERE cafe_id = test_cafe_id);
    END IF;
    
END $$;




