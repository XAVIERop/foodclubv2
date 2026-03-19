-- View Banna's Chowki Menu
-- Simple query to view all menu items

SELECT 
    c.name AS cafe_name,
    mi.category,
    mi.name AS item_name,
    mi.description,
    mi.price,
    mi.is_available,
    mi.is_vegetarian,
    mi.image_url
FROM menu_items mi
INNER JOIN cafes c ON mi.cafe_id = c.id
WHERE 
    (LOWER(c.name) LIKE '%banna%chowki%' 
     OR c.slug = 'bannas-chowki')
ORDER BY 
    mi.category,
    mi.name;
