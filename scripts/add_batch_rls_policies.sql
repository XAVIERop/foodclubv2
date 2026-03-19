-- =====================================================
-- ADD RLS POLICIES FOR BATCH DELIVERY SYSTEM
-- =====================================================

-- Enable RLS on new tables
ALTER TABLE public.delivery_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cafe_rider_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_batch_config ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- DELIVERY_BATCHES POLICIES
-- =====================================================

-- Riders can view their own batches
CREATE POLICY "Riders can view their own batches"
  ON public.delivery_batches FOR SELECT
  USING (
    EXISTS (
      SELECT 1 
      FROM public.delivery_riders
      WHERE delivery_riders.id = delivery_batches.rider_id
        AND delivery_riders.user_id = auth.uid()
    )
  );

-- Riders can update their own batches
CREATE POLICY "Riders can update their own batches"
  ON public.delivery_batches FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 
      FROM public.delivery_riders
      WHERE delivery_riders.id = delivery_batches.rider_id
        AND delivery_riders.user_id = auth.uid()
    )
  );

-- Super admins can view all batches
CREATE POLICY "Super admins can view all batches"
  ON public.delivery_batches FOR SELECT
  USING (public.is_super_admin());

-- Super admins can manage all batches
CREATE POLICY "Super admins can manage all batches"
  ON public.delivery_batches FOR ALL
  USING (public.is_super_admin());

-- =====================================================
-- CAFE_RIDER_MAPPINGS POLICIES
-- =====================================================

-- Riders can view their own mappings
CREATE POLICY "Riders can view their own mappings"
  ON public.cafe_rider_mappings FOR SELECT
  USING (
    EXISTS (
      SELECT 1 
      FROM public.delivery_riders
      WHERE delivery_riders.id = cafe_rider_mappings.rider_id
        AND delivery_riders.user_id = auth.uid()
    )
  );

-- Super admins can manage all mappings
CREATE POLICY "Super admins can manage cafe-rider mappings"
  ON public.cafe_rider_mappings FOR ALL
  USING (public.is_super_admin());

-- =====================================================
-- DELIVERY_BATCH_CONFIG POLICIES
-- =====================================================

-- Everyone can read config (it's not sensitive)
CREATE POLICY "Everyone can read batch config"
  ON public.delivery_batch_config FOR SELECT
  TO authenticated, anon
  USING (true);

-- Only super admins can update config
CREATE POLICY "Super admins can update batch config"
  ON public.delivery_batch_config FOR UPDATE
  USING (public.is_super_admin());

-- =====================================================
-- VERIFY POLICIES
-- =====================================================

SELECT 
  '✅ RLS Policies Created' as status,
  COUNT(*) as total_policies
FROM pg_policies
WHERE tablename IN ('delivery_batches', 'cafe_rider_mappings', 'delivery_batch_config');


