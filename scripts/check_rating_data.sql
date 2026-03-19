-- Check Rating Data and Trigger Status
-- This will show actual data, not just notices

-- 1. Check if there are any ratings at all
SELECT 
    'Total ratings in cafe_ratings' as check_type,
    COUNT(*)::TEXT as result
FROM cafe_ratings;

-- 2. Check if there are cafes with ratings
SELECT 
    'Cafes with ratings' as check_type,
    COUNT(DISTINCT cafe_id)::TEXT as result
FROM cafe_ratings;

-- 3. Show a sample cafe's stored vs calculated values
SELECT 
    c.id as cafe_id,
    c.name as cafe_name,
    c.average_rating as stored_average,
    c.total_ratings as stored_total,
    ROUND(AVG(cr.rating)::NUMERIC, 2)::DECIMAL(3,2) as calculated_average,
    COUNT(cr.rating) as calculated_total,
    ARRAY_AGG(cr.rating ORDER BY cr.created_at) as all_ratings,
    CASE 
        WHEN ABS(c.average_rating - ROUND(AVG(cr.rating)::NUMERIC, 2)) < 0.01 
             AND c.total_ratings = COUNT(cr.rating)
        THEN '✅ MATCH'
        ELSE '❌ MISMATCH'
    END as status
FROM cafes c
LEFT JOIN cafe_ratings cr ON cr.cafe_id = c.id
WHERE EXISTS (SELECT 1 FROM cafe_ratings WHERE cafe_id = c.id)
GROUP BY c.id, c.name, c.average_rating, c.total_ratings
LIMIT 5;

-- 4. Check if trigger exists
SELECT 
    'Trigger exists' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM pg_trigger 
            WHERE tgname = 'cafe_ratings_update_trigger'
        ) THEN 'YES'
        ELSE 'NO'
    END as result;

-- 5. Check if trigger is enabled
SELECT 
    'Trigger enabled' as check_type,
    CASE tgenabled
        WHEN 'O' THEN 'YES (Origin)'
        WHEN 'D' THEN 'NO (Disabled)'
        WHEN 'R' THEN 'NO (Replica)'
        WHEN 'A' THEN 'YES (Always)'
        ELSE 'UNKNOWN'
    END as result
FROM pg_trigger 
WHERE tgname = 'cafe_ratings_update_trigger';




