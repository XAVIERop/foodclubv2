-- =====================================================
-- 🍕 CREATE PIZZA BAKERS BOGO OFFER
-- =====================================================
-- Offer: Buy 1 Large Pizza (12"), Get 1 Regular Pizza (7") FREE
-- This replaces the hardcoded BOGO logic
-- =====================================================

-- Step 1: Find Pizza Bakers cafe ID
DO $$
DECLARE
  pizza_bakers_cafe_id UUID;
  offer_id UUID;
BEGIN
  -- Get Pizza Bakers cafe ID
  SELECT id INTO pizza_bakers_cafe_id
  FROM public.cafes
  WHERE LOWER(name) LIKE '%pizza%bakers%'
     OR slug = 'pizza-bakers'
  LIMIT 1;
  
  IF pizza_bakers_cafe_id IS NULL THEN
    RAISE EXCEPTION 'Pizza Bakers cafe not found!';
  END IF;
  
  RAISE NOTICE '✅ Found Pizza Bakers cafe: %', pizza_bakers_cafe_id;
  
  -- Step 2: Check if offer already exists
  SELECT id INTO offer_id
  FROM public.cafe_offers
  WHERE cafe_id = pizza_bakers_cafe_id
    AND offer_type = 'bogo'
    AND name ILIKE '%large%pizza%'
  LIMIT 1;
  
  IF offer_id IS NOT NULL THEN
    RAISE NOTICE '⚠️  BOGO offer already exists for Pizza Bakers. ID: %', offer_id;
    RAISE NOTICE '📝 Skipping creation. Use UPDATE if you need to modify it.';
    RETURN;
  END IF;
  
  -- Step 3: Create the BOGO offer
  -- Note: discount_value must be > 0 due to check constraint, even though BOGO doesn't use it
  INSERT INTO public.cafe_offers (
    cafe_id,
    name,
    description,
    offer_type,
    discount_type,
    discount_value,
    applicable_to_type,
    applicable_to_categories,
    bogo_buy_quantity,
    bogo_get_quantity,
    bogo_cheapest_free,
    is_active,
    priority,
    menu_type,
    created_at,
    updated_at
  ) VALUES (
    pizza_bakers_cafe_id,
    'Buy Large Get Regular Free',
    'Buy any Large Pizza (12") and get the corresponding Regular Pizza (7") absolutely FREE! Same pizza type, different size.',
    'bogo',
    'percentage', -- Not used for BOGO, but required field
    1.00, -- Must be > 0 due to constraint, but not used for BOGO offers
    'category', -- Applies to Large pizzas (identified by name containing "(Large 12")")
    ARRAY[]::TEXT[], -- Will be handled by the pairing logic in code
    1, -- Buy 1
    1, -- Get 1 free
    true, -- Cheapest free (Regular is cheaper than Large)
    true, -- Active
    10, -- High priority
    'both', -- Applies to both regular and table orders
    NOW(),
    NOW()
  )
  RETURNING id INTO offer_id;
  
  RAISE NOTICE '✅ Created Pizza Bakers BOGO offer!';
  RAISE NOTICE '📋 Offer ID: %', offer_id;
  RAISE NOTICE '🎯 Offer: Buy 1 Large Pizza (12"), Get 1 Regular Pizza (7") FREE';
  
END $$;

-- Step 4: Verify the offer was created
SELECT 
  'Verification:' as status,
  co.id as offer_id,
  co.name as offer_name,
  co.description,
  co.offer_type,
  co.bogo_buy_quantity,
  co.bogo_get_quantity,
  co.is_active,
  c.name as cafe_name,
  c.slug as cafe_slug
FROM public.cafe_offers co
JOIN public.cafes c ON co.cafe_id = c.id
WHERE c.name ILIKE '%pizza%bakers%'
  AND co.offer_type = 'bogo'
ORDER BY co.created_at DESC
LIMIT 1;

SELECT '✅ Pizza Bakers BOGO offer created successfully!' as status;
SELECT '📝 Note: The pairing logic (Large → Regular) is handled in code. This offer enables it.' as note;

