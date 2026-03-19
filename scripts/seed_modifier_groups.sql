-- Seed sample modifier groups for a cafe
-- Run after migrations 20260317000004_modifier_groups.sql is applied
-- Replace YOUR_CAFE_ID with your cafe UUID

DO $$
DECLARE
  v_cafe_id UUID := 'YOUR_CAFE_ID'::UUID;
  v_size_group_id UUID;
  v_milk_group_id UUID;
BEGIN
  -- Skip if cafe doesn't exist
  IF NOT EXISTS (SELECT 1 FROM cafes WHERE id = v_cafe_id) THEN
    RAISE NOTICE 'Cafe % not found. Set v_cafe_id to a valid cafe UUID.', v_cafe_id;
    RETURN;
  END IF;

  -- 1. Size group (create if not exists)
  SELECT id INTO v_size_group_id FROM modifier_groups WHERE cafe_id = v_cafe_id AND name = 'Size' LIMIT 1;
  IF v_size_group_id IS NULL THEN
    INSERT INTO modifier_groups (cafe_id, name, display_order, is_required, min_selections, max_selections)
    VALUES (v_cafe_id, 'Size', 0, true, 1, 1)
    RETURNING id INTO v_size_group_id;
  END IF;

  INSERT INTO modifier_options (modifier_group_id, name, price_modifier, display_order, is_default)
  SELECT v_size_group_id, t.n, t.p, t.d, t.def FROM (VALUES
    ('Small'::text, 0::numeric, 0, false),
    ('Medium', 20, 1, true),
    ('Large', 40, 2, false)
  ) AS t(n, p, d, def)
  WHERE NOT EXISTS (SELECT 1 FROM modifier_options WHERE modifier_group_id = v_size_group_id AND name = t.n);

  -- 2. Milk group
  SELECT id INTO v_milk_group_id FROM modifier_groups WHERE cafe_id = v_cafe_id AND name = 'Milk' LIMIT 1;
  IF v_milk_group_id IS NULL THEN
    INSERT INTO modifier_groups (cafe_id, name, display_order, is_required, min_selections, max_selections)
    VALUES (v_cafe_id, 'Milk', 1, false, 0, 1)
    RETURNING id INTO v_milk_group_id;
  END IF;

  INSERT INTO modifier_options (modifier_group_id, name, price_modifier, display_order, is_default)
  SELECT v_milk_group_id, t.n, t.p, t.d, t.def FROM (VALUES
    ('Regular'::text, 0::numeric, 0, true),
    ('Skim', 10, 1, false),
    ('Soy', 20, 2, false),
    ('Oat', 25, 3, false)
  ) AS t(n, p, d, def)
  WHERE NOT EXISTS (SELECT 1 FROM modifier_options WHERE modifier_group_id = v_milk_group_id AND name = t.n);

  -- 3. Link coffee items to Size group (run once)
  INSERT INTO menu_item_modifier_groups (menu_item_id, modifier_group_id)
  SELECT mi.id, v_size_group_id
  FROM menu_items mi
  WHERE mi.cafe_id = v_cafe_id
    AND (mi.category ILIKE '%coffee%' OR mi.category ILIKE '%latte%' OR mi.category ILIKE '%espresso%')
  ON CONFLICT (menu_item_id, modifier_group_id) DO NOTHING;

  RAISE NOTICE 'Modifier groups seeded for cafe %', v_cafe_id;
END $$;
