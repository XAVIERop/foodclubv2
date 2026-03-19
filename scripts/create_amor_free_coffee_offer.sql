-- =====================================================
-- 🎁 CREATE AMOR FREE COFFEE OFFER
-- =====================================================
-- Offer: Spend ₹300, get free Cappuccino or Regular Hot Coffee
-- =====================================================

-- Step 1: Find Amor cafe ID
DO $$
DECLARE
  amor_cafe_id UUID;
  cappuccino_id UUID;
  hot_coffee_id UUID;
  cappuccino_price DECIMAL(10,2);
  hot_coffee_price DECIMAL(10,2);
  offer_id UUID;
BEGIN
  -- Get Amor cafe ID
  SELECT id INTO amor_cafe_id
  FROM public.cafes
  WHERE LOWER(name) LIKE '%amor%'
  LIMIT 1;
  
  IF amor_cafe_id IS NULL THEN
    RAISE EXCEPTION 'Amor cafe not found!';
  END IF;
  
  RAISE NOTICE '✅ Found Amor cafe: %', amor_cafe_id;
  
  -- Step 2: Find Cappuccino and Regular Hot Coffee menu items
  SELECT id, price INTO cappuccino_id, cappuccino_price
  FROM public.menu_items
  WHERE cafe_id = amor_cafe_id
    AND (
      LOWER(name) LIKE '%cappuccino%'
      OR LOWER(name) = 'cappuccino'
    )
  LIMIT 1;
  
  SELECT id, price INTO hot_coffee_id, hot_coffee_price
  FROM public.menu_items
  WHERE cafe_id = amor_cafe_id
    AND (
      LOWER(name) LIKE '%regular%hot%coffee%'
      OR LOWER(name) LIKE '%hot%coffee%'
      OR (LOWER(name) LIKE '%regular%' AND LOWER(name) LIKE '%coffee%')
      OR LOWER(name) = 'regular hot coffee'
    )
  LIMIT 1;
  
  -- Display found items
  RAISE NOTICE '📋 Menu Items Found:';
  IF cappuccino_id IS NOT NULL THEN
    RAISE NOTICE '  - Cappuccino: % (Price: ₹%)', cappuccino_id, cappuccino_price;
  ELSE
    RAISE NOTICE '  - Cappuccino: ❌ NOT FOUND';
  END IF;
  
  IF hot_coffee_id IS NOT NULL THEN
    RAISE NOTICE '  - Regular Hot Coffee: % (Price: ₹%)', hot_coffee_id, hot_coffee_price;
  ELSE
    RAISE NOTICE '  - Regular Hot Coffee: ❌ NOT FOUND';
  END IF;
  
  -- Step 3: Use the higher price for discount value (to ensure item is free)
  DECLARE
    discount_value DECIMAL(10,2);
    applicable_item_ids UUID[];
  BEGIN
    IF cappuccino_id IS NULL AND hot_coffee_id IS NULL THEN
      RAISE EXCEPTION 'Neither Cappuccino nor Regular Hot Coffee found in Amor menu!';
    END IF;
    
    -- Set discount to the higher price to ensure the item is free
    IF cappuccino_price IS NULL THEN
      discount_value := hot_coffee_price;
      applicable_item_ids := ARRAY[hot_coffee_id];
    ELSIF hot_coffee_price IS NULL THEN
      discount_value := cappuccino_price;
      applicable_item_ids := ARRAY[cappuccino_id];
    ELSIF cappuccino_price >= hot_coffee_price THEN
      discount_value := cappuccino_price;
      applicable_item_ids := ARRAY[cappuccino_id, hot_coffee_id]; -- Include both so user can choose
    ELSE
      discount_value := hot_coffee_price;
      applicable_item_ids := ARRAY[cappuccino_id, hot_coffee_id]; -- Include both so user can choose
    END IF;
    
    RAISE NOTICE '💰 Discount Value: ₹% (applied to items: %)', discount_value, applicable_item_ids;
    
    -- Step 4: Create the offer
    INSERT INTO public.cafe_offers (
      cafe_id,
      name,
      description,
      offer_type,
      discount_type,
      discount_value,
      applicable_to_type,
      applicable_to_ids,
      min_order_amount,
      is_active,
      priority,
      menu_type
    ) VALUES (
      amor_cafe_id,
      'Free Coffee on ₹300+ Order',
      'Spend ₹300 or more and get a free Cappuccino or Regular Hot Coffee',
      'min_order',
      'fixed_amount',
      discount_value,
      'item',
      applicable_item_ids,
      300.00,
      true,
      10,
      'both' -- Applies to both regular and table orders
    )
    RETURNING id INTO offer_id;
    
    RAISE NOTICE '✅ Offer created successfully!';
    RAISE NOTICE '   Offer ID: %', offer_id;
    RAISE NOTICE '   Name: Free Coffee on ₹300+ Order';
    RAISE NOTICE '   Min Order: ₹300';
    RAISE NOTICE '   Free Item: Cappuccino or Regular Hot Coffee (₹% discount)', discount_value;
  END;
END $$;

-- Step 5: Verify the offer was created
SELECT 
  co.id,
  co.name,
  co.description,
  c.name as cafe_name,
  co.min_order_amount,
  co.discount_value,
  co.discount_type,
  co.applicable_to_type,
  co.applicable_to_ids,
  co.is_active,
  co.priority
FROM public.cafe_offers co
JOIN public.cafes c ON co.cafe_id = c.id
WHERE LOWER(c.name) LIKE '%amor%'
  AND co.name = 'Free Coffee on ₹300+ Order'
ORDER BY co.created_at DESC
LIMIT 1;

-- Step 6: Show the menu items that will be free
SELECT 
  mi.id,
  mi.name,
  mi.price,
  CASE 
    WHEN mi.id = ANY(
      SELECT unnest(applicable_to_ids)
      FROM public.cafe_offers
      WHERE name = 'Free Coffee on ₹300+ Order'
        AND cafe_id = (SELECT id FROM public.cafes WHERE LOWER(name) LIKE '%amor%' LIMIT 1)
    ) THEN '✅ Free with ₹300+ order'
    ELSE '❌ Not included'
  END as offer_status
FROM public.menu_items mi
WHERE mi.cafe_id = (SELECT id FROM public.cafes WHERE LOWER(name) LIKE '%amor%' LIMIT 1)
  AND (
    LOWER(mi.name) LIKE '%cappuccino%'
    OR LOWER(mi.name) LIKE '%regular%hot%coffee%'
    OR LOWER(mi.name) LIKE '%hot%coffee%'
  )
ORDER BY mi.name;

