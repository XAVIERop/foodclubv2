-- Enable table ordering for all existing menu items
-- This makes all items available in both Regular Menu and Table Menu tabs initially
-- You can then customize availability later in the Menu Organizer

UPDATE public.menu_items
SET available_for_table_order = true
WHERE available_for_table_order = false;

-- Verify the update
SELECT 
  COUNT(*) as total_items,
  COUNT(*) FILTER (WHERE available_for_normal_order = true) as available_for_normal,
  COUNT(*) FILTER (WHERE available_for_table_order = true) as available_for_table,
  COUNT(*) FILTER (WHERE available_for_normal_order = true AND available_for_table_order = true) as available_for_both
FROM public.menu_items;



