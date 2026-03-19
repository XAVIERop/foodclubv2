-- Simple query to merge "Tandoor E Khaas (Non Veg)" into "Chicken Starters"
-- For Banna's Chowki only

UPDATE menu_items 
SET category = 'Chicken Starters',
    updated_at = NOW()
WHERE cafe_id = (
    SELECT id FROM cafes 
    WHERE LOWER(name) LIKE '%banna%chowki%' 
       OR slug = 'bannas-chowki'
    LIMIT 1
)
AND category = 'Tandoor E Khaas (Non Veg)';

-- Verify the update
SELECT 
    category,
    COUNT(*) AS item_count
FROM menu_items mi
INNER JOIN cafes c ON mi.cafe_id = c.id
WHERE (LOWER(c.name) LIKE '%banna%chowki%' OR c.slug = 'bannas-chowki')
  AND category = 'Chicken Starters'
GROUP BY category;



