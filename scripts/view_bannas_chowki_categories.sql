-- View Banna's Chowki Menu Categories
-- This query shows all unique category names for Banna's Chowki

SELECT 
    category,
    COUNT(*) as item_count
FROM menu_items
WHERE cafe_id = (
    SELECT id 
    FROM cafes 
    WHERE LOWER(name) LIKE '%banna%chowki%' OR LOWER(name) LIKE '%bannas%chowki%'
    LIMIT 1
)
GROUP BY category
ORDER BY category;




