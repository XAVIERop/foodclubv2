-- =====================================================
-- 🎯 UPDATE AMOR CAFE SWJ PRICING
-- =====================================================
-- This script updates SWJ prices for all Amor menu items
-- SWJ prices are calculated as regular price × 1.30 (30% markup, rounded to nearest rupee)
-- =====================================================

DO $$
DECLARE
  amor_cafe_id UUID;
  updated_count INTEGER := 0;
BEGIN
  -- Find Amor cafe
  SELECT id INTO amor_cafe_id
  FROM public.cafes
  WHERE LOWER(name) LIKE '%amor%'
  LIMIT 1;
  
  IF amor_cafe_id IS NULL THEN
    RAISE EXCEPTION 'Amor cafe not found!';
  END IF;
  
  RAISE NOTICE '✅ Found Amor cafe: %', amor_cafe_id;
  
  -- Update SWJ prices for all menu items
  -- Format: UPDATE menu_items SET swj_price = ROUND(regular_price * 1.30) WHERE name matches
  
  -- SANDWICH
  UPDATE public.menu_items SET swj_price = 155 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%bombay sandwich%';
  UPDATE public.menu_items SET swj_price = 155 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%simple cheese%' AND LOWER(name) LIKE '%sandwich%';
  UPDATE public.menu_items SET swj_price = 155 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%veg grilled%' AND LOWER(name) LIKE '%sandwich%';
  UPDATE public.menu_items SET swj_price = 194 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%tandoori paneer%' AND LOWER(name) LIKE '%sandwich%';
  UPDATE public.menu_items SET swj_price = 194 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%masala cheese corn%';
  UPDATE public.menu_items SET swj_price = 207 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%cheese burst%';
  UPDATE public.menu_items SET swj_price = 233 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%club cheese%';
  
  -- BURGER
  UPDATE public.menu_items SET swj_price = 103 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%couch potato burger%';
  UPDATE public.menu_items SET swj_price = 142 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%veg%cheese burger%' AND LOWER(name) NOT LIKE '%makhni%';
  UPDATE public.menu_items SET swj_price = 155 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%veg%makhni burger%';
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%punjabi gabru burger%';
  UPDATE public.menu_items SET swj_price = 181 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%paneer masala burger%';
  
  -- NOODLES
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%veg noodles%' AND LOWER(name) NOT LIKE '%hakka%' AND LOWER(name) NOT LIKE '%schezwan%' AND LOWER(name) NOT LIKE '%chilli%';
  UPDATE public.menu_items SET swj_price = 233 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%hakka noodles%';
  UPDATE public.menu_items SET swj_price = 233 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%schezwan noodles%';
  UPDATE public.menu_items SET swj_price = 233 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%chilli garlic noodles%';
  UPDATE public.menu_items SET swj_price = 246 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%chilli paneer noodles%';
  
  -- PASTA
  UPDATE public.menu_items SET swj_price = 272 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%arrabiata%';
  UPDATE public.menu_items SET swj_price = 324 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%alfredo%';
  UPDATE public.menu_items SET swj_price = 324 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%aglio e olio%' OR LOWER(name) LIKE '%aglio%olio%';
  UPDATE public.menu_items SET swj_price = 350 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%pesto%' AND LOWER(name) NOT LIKE '%wrap%';
  UPDATE public.menu_items SET swj_price = 350 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%salsa rosa%';
  
  -- MOMOS
  UPDATE public.menu_items SET swj_price = 129 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%steam momos%' AND LOWER(name) NOT LIKE '%paneer%';
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%fried momos%' AND LOWER(name) NOT LIKE '%paneer%';
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%paneer steam momos%';
  UPDATE public.menu_items SET swj_price = 181 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%paneer fry momos%';
  
  -- MAGGI
  UPDATE public.menu_items SET swj_price = 116 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%plain maggi%';
  UPDATE public.menu_items SET swj_price = 129 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%veg maggi%' AND LOWER(name) NOT LIKE '%cheese%';
  UPDATE public.menu_items SET swj_price = 155 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%tandoori maggi%';
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%cheese maggi%' AND LOWER(name) NOT LIKE '%chilli%';
  UPDATE public.menu_items SET swj_price = 181 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%cheese chilli maggi%';
  
  -- MUNCHIES
  UPDATE public.menu_items SET swj_price = 129 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%salted fries%';
  UPDATE public.menu_items SET swj_price = 155 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%peri peri fries%';
  UPDATE public.menu_items SET swj_price = 155 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%garlic bread%' OR LOWER(name) LIKE '%garlic brea%';
  UPDATE public.menu_items SET swj_price = 155 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%cheese chilli toast%';
  UPDATE public.menu_items SET swj_price = 155 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%veg spring roll%';
  UPDATE public.menu_items SET swj_price = 155 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%wai wai bhel%';
  UPDATE public.menu_items SET swj_price = 155 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%cheese nachos%' AND LOWER(name) NOT LIKE '%loaded%';
  UPDATE public.menu_items SET swj_price = 181 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%cheese fries%';
  UPDATE public.menu_items SET swj_price = 181 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%chilli potato%' AND LOWER(name) NOT LIKE '%honey%';
  UPDATE public.menu_items SET swj_price = 207 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%cheese cigar roll%';
  UPDATE public.menu_items SET swj_price = 207 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%manchurian%dry%';
  UPDATE public.menu_items SET swj_price = 220 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%manchurian%gravy%';
  UPDATE public.menu_items SET swj_price = 220 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%loaded nachos%';
  UPDATE public.menu_items SET swj_price = 220 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%jalapeno cigar roll%';
  UPDATE public.menu_items SET swj_price = 220 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%honey chilli potato%';
  UPDATE public.menu_items SET swj_price = 246 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%chilli paneer%dry%';
  UPDATE public.menu_items SET swj_price = 272 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%chilli paneer%gravy%';
  
  -- SPECIAL WRAPS
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%cheese corn wrap%';
  UPDATE public.menu_items SET swj_price = 181 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%paneer makhani wrap%';
  UPDATE public.menu_items SET swj_price = 194 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%tangy paneer wrap%';
  UPDATE public.menu_items SET swj_price = 220 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%paneer bhurji wrap%';
  UPDATE public.menu_items SET swj_price = 220 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%pesto wrap%';
  
  -- HOT TEA
  UPDATE public.menu_items SET swj_price = 90 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%green tea%';
  UPDATE public.menu_items SET swj_price = 90 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%lemon tea%';
  UPDATE public.menu_items SET swj_price = 90 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%detox tea%';
  
  -- COFFEE WITH MILK
  UPDATE public.menu_items SET swj_price = 116 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%regular coffee%' OR (LOWER(name) LIKE '%reguler coffee%');
  UPDATE public.menu_items SET swj_price = 155 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%cortado%';
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND (LOWER(name) LIKE '%cappuccino%' OR LOWER(name) LIKE '%latte%') AND LOWER(name) NOT LIKE '%caramel%' AND LOWER(name) NOT LIKE '%hazelnut%' AND LOWER(name) NOT LIKE '%irish%' AND LOWER(name) NOT LIKE '%tiramisu%' AND LOWER(name) NOT LIKE '%vanilla%' AND LOWER(name) NOT LIKE '%nutella%';
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND (LOWER(name) LIKE '%caramel cappuccino%' OR LOWER(name) LIKE '%caramel latte%');
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND (LOWER(name) LIKE '%hazelnut cappuccino%' OR LOWER(name) LIKE '%hazelnut latte%');
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND (LOWER(name) LIKE '%irish cappuccino%' OR LOWER(name) LIKE '%irish latte%');
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND (LOWER(name) LIKE '%tiramisu cappuccino%' OR LOWER(name) LIKE '%tiramisu latte%');
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND (LOWER(name) LIKE '%vanilla cappuccino%' OR LOWER(name) LIKE '%vanilla latte%');
  UPDATE public.menu_items SET swj_price = 207 WHERE cafe_id = amor_cafe_id AND (LOWER(name) LIKE '%nutella cappuccino%' OR LOWER(name) LIKE '%nutella latte%');
  UPDATE public.menu_items SET swj_price = 207 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%mocha%';
  
  -- HOT CHOCO
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%hot chocolate%' AND LOWER(name) NOT LIKE '%nutella%' AND LOWER(name) NOT LIKE '%ferrero%';
  UPDATE public.menu_items SET swj_price = 207 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%hot nutella%';
  UPDATE public.menu_items SET swj_price = 220 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%hot ferroro%' OR LOWER(name) LIKE '%hot ferrero%';
  
  -- MOCKTAILS
  UPDATE public.menu_items SET swj_price = 155 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%classic lemonade%';
  UPDATE public.menu_items SET swj_price = 155 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%virgin mojito%';
  UPDATE public.menu_items SET swj_price = 155 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%green apple mojito%';
  UPDATE public.menu_items SET swj_price = 155 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%watermelon mojito%';
  UPDATE public.menu_items SET swj_price = 155 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%blue lagoon%' OR (LOWER(name) LIKE '%orange mojito%');
  UPDATE public.menu_items SET swj_price = 155 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%black current mojito%' OR LOWER(name) LIKE '%blackcurrant mojito%';
  UPDATE public.menu_items SET swj_price = 233 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%red bull mojito%';
  
  -- BUBBLE ICE TEA
  UPDATE public.menu_items SET swj_price = 129 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%strawberry bubble%';
  UPDATE public.menu_items SET swj_price = 129 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%blueberry bubble%';
  UPDATE public.menu_items SET swj_price = 129 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%passion bubble%';
  UPDATE public.menu_items SET swj_price = 129 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%mango bubble%';
  UPDATE public.menu_items SET swj_price = 129 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%orange bubble%';
  
  -- COLD COFFEE
  UPDATE public.menu_items SET swj_price = 155 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%classic frappe%';
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%hazelnut frappe%';
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%irish frappe%';
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%tiramisu frappe%';
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%chocochip frappe%' OR LOWER(name) LIKE '%choco chip frappe%';
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%strawberry frappe%';
  UPDATE public.menu_items SET swj_price = 194 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%nutella frappe%';
  UPDATE public.menu_items SET swj_price = 207 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%brownie frappe%';
  
  -- ICE TEA
  UPDATE public.menu_items SET swj_price = 155 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%lemon ice tea%';
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%strawberry ice tea%';
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%watermelon ice tea%';
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%peach ice tea%';
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%cranberry ice tea%';
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%orange ice tea%';
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%green apple ice tea%';
  UPDATE public.menu_items SET swj_price = 220 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%red bull ice tea%';
  
  -- BLACK COFFEE
  UPDATE public.menu_items SET swj_price = 77 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%espresso shot%';
  UPDATE public.menu_items SET swj_price = 90 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%doppio%' OR LOWER(name) LIKE '%double shot%';
  UPDATE public.menu_items SET swj_price = 129 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%americano%' AND LOWER(name) NOT LIKE '%irish%' AND LOWER(name) NOT LIKE '%iced%';
  UPDATE public.menu_items SET swj_price = 129 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%macchiato%';
  UPDATE public.menu_items SET swj_price = 142 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%affogato%';
  UPDATE public.menu_items SET swj_price = 155 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%irish americano%';
  
  -- ICED COFFEE
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%iced espresso%';
  UPDATE public.menu_items SET swj_price = 168 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%iced americano%';
  UPDATE public.menu_items SET swj_price = 194 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%iced latte%';
  UPDATE public.menu_items SET swj_price = 194 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%iced caramel%';
  UPDATE public.menu_items SET swj_price = 207 WHERE cafe_id = amor_cafe_id AND LOWER(name) LIKE '%iced mocha%';
  
  -- Get count of updated items
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  
  RAISE NOTICE '✅ Updated SWJ prices for Amor menu items';
  
END $$;

-- Show updated items with their SWJ prices
SELECT 
  name,
  price as regular_price,
  swj_price,
  ROUND((swj_price - price) / price * 100, 1) as markup_percentage
FROM public.menu_items
WHERE cafe_id = (SELECT id FROM public.cafes WHERE LOWER(name) LIKE '%amor%' LIMIT 1)
  AND swj_price IS NOT NULL
ORDER BY category, name;

SELECT '✅ Amor SWJ pricing update completed!' as status;

