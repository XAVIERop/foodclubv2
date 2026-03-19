-- =====================================================
-- 📋 MIGRATE EXISTING BANNERS TO DATABASE
-- =====================================================
-- This script migrates the 2 existing banners and 
-- creates placeholder entries for the remaining slots
-- =====================================================

-- Insert existing hero banners
INSERT INTO public.banners (
  banner_type,
  view_type,
  display_order,
  title,
  subtitle,
  description,
  button_text,
  button_action,
  image_url,
  background_color,
  text_color,
  cafe_slug,
  location_scope,
  is_active
) VALUES
-- Existing Banner 1: New York Pizzeria
(
  'hero',
  'both',
  0,
  'Discover New York Pizzeria',
  'Authentic New York Style Pizza',
  'Original New York Style Pizza starting at ₹69. Experience authentic flavors, creamy pasta, delicious wraps, and refreshing shakes!',
  'Order Now',
  'menu_newyorkpizzeria',
  'https://ik.imagekit.io/foodclub/Banners/Website/nyp.png?updatedAt=1767219239490',
  'bg-gradient-to-r from-blue-600 to-purple-700',
  'text-white',
  'newyorkpizzeria',
  'all',
  true
),
-- Existing Banner 2: Amor
(
  'hero',
  'both',
  1,
  'Discover Amor',
  'Delicious Food & Drinks',
  'Experience great food and refreshing drinks at Amor. Perfect for your cravings!',
  'Order Now',
  'menu_amor',
  'https://ik.imagekit.io/foodclub/Banners/Website/Amor.png',
  'bg-gradient-to-r from-blue-600 to-purple-700',
  'text-white',
  'amor',
  'all',
  true
),
-- Placeholder Banner 3 (will show gradient)
(
  'hero',
  'both',
  2,
  'Discover Amazing Food',
  'Delicious Food',
  'Fresh ingredients, authentic flavors, student-friendly prices.',
  'Order Now',
  'scroll_to_cafes',
  NULL, -- No image = placeholder gradient
  'bg-gradient-to-r from-purple-600 to-indigo-700',
  'text-white',
  NULL,
  'all',
  true
),
-- Placeholder Banner 4
(
  'hero',
  'both',
  3,
  'Discover Amazing Food',
  'Delicious Food',
  'Fresh ingredients, authentic flavors, student-friendly prices.',
  'Order Now',
  'scroll_to_cafes',
  NULL,
  'bg-gradient-to-r from-orange-600 to-red-700',
  'text-white',
  NULL,
  'all',
  true
),
-- Placeholder Banner 5
(
  'hero',
  'both',
  4,
  'Discover Amazing Food',
  'Delicious Food',
  'Fresh ingredients, authentic flavors, student-friendly prices.',
  'Order Now',
  'scroll_to_cafes',
  NULL,
  'bg-gradient-to-r from-green-600 to-teal-700',
  'text-white',
  NULL,
  'all',
  true
),
-- Placeholder Banner 6
(
  'hero',
  'both',
  5,
  'Discover Amazing Food',
  'Delicious Food',
  'Fresh ingredients, authentic flavors, student-friendly prices.',
  'Order Now',
  'scroll_to_cafes',
  NULL,
  'bg-gradient-to-r from-pink-600 to-rose-700',
  'text-white',
  NULL,
  'all',
  true
)
ON CONFLICT DO NOTHING;

-- Insert existing promotional cards
INSERT INTO public.banners (
  banner_type,
  view_type,
  display_order,
  title,
  description,
  button_text,
  button_action,
  image_url,
  background_color,
  cafe_id,
  location_scope,
  is_active
) VALUES
-- Promotional Card 1: Cook House
(
  'promotional_card',
  'desktop',
  0,
  'Cook House',
  'Delicious food and great service',
  'Order Now →',
  'menu_48cabbce-6b24-4be6-8be6-f2f01f21752b',
  'https://ik.imagekit.io/foodclub/Banners/Website/web%20banners%20fc-05.jpg?updatedAt=1761686134713',
  'bg-gradient-to-br from-orange-400 to-yellow-500',
  (SELECT id FROM public.cafes WHERE slug = 'cook-house' OR name ILIKE '%cook house%' LIMIT 1),
  'all',
  true
),
-- Promotional Card 2: Pizza Bakers
(
  'promotional_card',
  'desktop',
  1,
  'Pizza Bakers',
  'Buy 2 Get 1 Free on all pizzas',
  'Order Now →',
  'menu_9fb950ad-fa96-495a-809f-d112d4933ede',
  'https://ik.imagekit.io/foodclub/Banners/Website/web%20banners%20fc-07.jpg?updatedAt=1761686136765',
  'bg-gradient-to-br from-yellow-400 to-red-500',
  (SELECT id FROM public.cafes WHERE slug = 'pizza-bakers' OR name ILIKE '%pizza bakers%' LIMIT 1),
  'all',
  true
),
-- Promotional Card 3: Taste of India
(
  'promotional_card',
  'desktop',
  2,
  'Taste of India',
  'Authentic Indian cuisine',
  'Order Now →',
  'menu_tasteofindia',
  'https://ik.imagekit.io/foodclub/Banners/Website/web%20banners%20fc-08.jpg?updatedAt=1761686136098',
  'bg-gradient-to-br from-red-400 to-orange-500',
  (SELECT id FROM public.cafes WHERE slug = 'tasteofindia' OR name ILIKE '%taste of india%' LIMIT 1),
  'all',
  true
),
-- Placeholder Promotional Card 4
(
  'promotional_card',
  'desktop',
  3,
  'Special Offer',
  'Check out our amazing deals',
  'Order Now →',
  'scroll_to_cafes',
  NULL,
  'bg-gradient-to-br from-blue-400 to-purple-500',
  NULL,
  'all',
  true
),
-- Placeholder Promotional Card 5
(
  'promotional_card',
  'desktop',
  4,
  'Special Offer',
  'Check out our amazing deals',
  'Order Now →',
  'scroll_to_cafes',
  NULL,
  'bg-gradient-to-br from-green-400 to-teal-500',
  NULL,
  'all',
  true
)
ON CONFLICT DO NOTHING;

-- Insert existing mobile banners
INSERT INTO public.banners (
  banner_type,
  view_type,
  display_order,
  title,
  subtitle,
  button_text,
  badge_text,
  badge_icon,
  image_url,
  background_color,
  text_color,
  cafe_slug,
  location_scope,
  is_active
) VALUES
-- Mobile Banner 1: New York Pizzeria
(
  'mobile',
  'mobile',
  0,
  '',
  '',
  '',
  '',
  '',
  'https://ik.imagekit.io/foodclub/Banners/Mobile/S.B.png',
  'bg-red-600',
  'text-white',
  'newyorkpizzeria',
  'all',
  true
),
-- Mobile Banner 2: Amor
(
  'mobile',
  'mobile',
  1,
  '',
  '',
  '',
  '',
  '',
  'https://ik.imagekit.io/foodclub/Banners/Mobile/Amor.png',
  'bg-red-600',
  'text-white',
  'amor',
  'all',
  true
),
-- Mobile Banner 3: Chatkara
(
  'mobile',
  'mobile',
  2,
  '',
  '',
  '',
  '',
  '',
  '/chatkara_offer.jpeg',
  'bg-orange-600',
  'text-white',
  'chatkara',
  'ghs',
  true
),
-- Mobile Banner 4: Cook House
(
  'mobile',
  'mobile',
  3,
  '',
  '',
  '',
  '',
  '',
  '/cookhouse_offer.jpeg',
  'bg-yellow-600',
  'text-white',
  'cook-house',
  'ghs',
  true
),
-- Mobile Banner 5: Pizza Bakers
(
  'mobile',
  'mobile',
  4,
  '',
  '',
  '',
  '',
  '',
  'https://ik.imagekit.io/foodclub/Banners/Mobile/Pizza%20Bakers.png?updatedAt=1761896484845',
  'bg-red-600',
  'text-white',
  'pizza-bakers',
  'all',
  true
),
-- Mobile Banner 6: Punjabi Tadka
(
  'mobile',
  'mobile',
  5,
  '',
  '',
  '',
  '',
  '',
  'https://ik.imagekit.io/foodclub/Banners/Mobile/Punjabi%20Tadka.png?updatedAt=1761896484185',
  'bg-orange-600',
  'text-white',
  'punjabi-tadka',
  'all',
  true
),
-- Placeholder Mobile Banner 7
(
  'mobile',
  'mobile',
  6,
  '',
  '',
  '',
  '',
  '',
  NULL,
  'bg-gradient-to-r from-purple-600 to-indigo-700',
  'text-white',
  NULL,
  'all',
  true
),
-- Placeholder Mobile Banner 8
(
  'mobile',
  'mobile',
  7,
  '',
  '',
  '',
  '',
  '',
  NULL,
  'bg-gradient-to-r from-orange-600 to-red-700',
  'text-white',
  NULL,
  'all',
  true
)
ON CONFLICT DO NOTHING;

-- Verify the migration
SELECT 
  banner_type,
  COUNT(*) as count,
  COUNT(CASE WHEN image_url IS NULL THEN 1 END) as placeholders,
  COUNT(CASE WHEN image_url IS NOT NULL THEN 1 END) as with_images
FROM public.banners
GROUP BY banner_type
ORDER BY banner_type;



