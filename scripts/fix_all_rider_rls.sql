-- =====================================================
-- FIX ALL RLS POLICIES FOR RIDER PORTAL
-- =====================================================
-- This fixes RLS policies for:
-- 1. delivery_assignments (already fixed)
-- 2. orders (needs policy for riders)
-- 3. profiles (needs policy for riders)
-- 4. cafes (check if needed)
-- =====================================================

-- 1. Fix orders RLS - Allow riders to view assigned orders
DROP POLICY IF EXISTS "Riders can view assigned orders" ON public.orders;
CREATE POLICY "Riders can view assigned orders"
  ON public.orders FOR SELECT
  USING (
    EXISTS (
      SELECT 1 
      FROM public.delivery_assignments da
      JOIN public.delivery_riders dr ON da.rider_id = dr.id
      WHERE da.order_id = orders.id
        AND dr.user_id = auth.uid()
    )
  );

-- 2. Fix profiles RLS - Allow riders to view customer profiles for assigned orders
DROP POLICY IF EXISTS "Riders can view customer profiles for assigned orders" ON public.profiles;
CREATE POLICY "Riders can view customer profiles for assigned orders"
  ON public.profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 
      FROM public.orders o
      JOIN public.delivery_assignments da ON da.order_id = o.id
      JOIN public.delivery_riders dr ON da.rider_id = dr.id
      WHERE o.user_id = profiles.id
        AND dr.user_id = auth.uid()
    )
  );

-- 3. Check cafes RLS - Add policy if RLS is enabled
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_tables 
    WHERE schemaname = 'public' 
    AND tablename = 'cafes'
    AND rowsecurity = true
  ) THEN
    DROP POLICY IF EXISTS "Riders can view cafes for assigned orders" ON public.cafes;
    CREATE POLICY "Riders can view cafes for assigned orders"
      ON public.cafes FOR SELECT
      USING (
        EXISTS (
          SELECT 1 
          FROM public.orders o
          JOIN public.delivery_assignments da ON da.order_id = o.id
          JOIN public.delivery_riders dr ON da.rider_id = dr.id
          WHERE o.cafe_id = cafes.id
            AND dr.user_id = auth.uid()
        )
      );
  END IF;
END $$;

-- 4. Verify all policies
SELECT 
  '✅ All RLS Policies Fixed' as status,
  'orders' as table_name,
  COUNT(*) as policies_count
FROM pg_policies
WHERE tablename = 'orders'
  AND policyname = 'Riders can view assigned orders'

UNION ALL

SELECT 
  '✅ All RLS Policies Fixed' as status,
  'profiles' as table_name,
  COUNT(*) as policies_count
FROM pg_policies
WHERE tablename = 'profiles'
  AND policyname = 'Riders can view customer profiles for assigned orders'

UNION ALL

SELECT 
  '✅ All RLS Policies Fixed' as status,
  'cafes' as table_name,
  COUNT(*) as policies_count
FROM pg_policies
WHERE tablename = 'cafes'
  AND policyname = 'Riders can view cafes for assigned orders';

