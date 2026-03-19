-- Show Rating Mismatch - Simple Query
-- This will show if stored values match calculated values

SELECT 
    c.name as cafe_name,
    c.average_rating as stored_average,
    c.total_ratings as stored_total,
    ROUND(AVG(cr.rating)::NUMERIC, 2)::DECIMAL(3,2) as should_be_average,
    COUNT(cr.rating) as should_be_total,
    ARRAY_AGG(cr.rating ORDER BY cr.created_at) as all_ratings,
    CASE 
        WHEN ABS(COALESCE(c.average_rating, 0) - ROUND(AVG(cr.rating)::NUMERIC, 2)) < 0.01 
             AND COALESCE(c.total_ratings, 0) = COUNT(cr.rating)
        THEN '✅ MATCH'
        ELSE '❌ MISMATCH'
    END as status
FROM cafes c
INNER JOIN cafe_ratings cr ON cr.cafe_id = c.id
GROUP BY c.id, c.name, c.average_rating, c.total_ratings
ORDER BY c.name
LIMIT 10;




