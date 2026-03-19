-- Super admin full access to Stay tables
-- Run this in Supabase SQL Editor

-- Properties: super_admin can do everything
CREATE POLICY "Super admin full access to properties"
  ON public.properties FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type = 'super_admin'
    )
  );

-- Property images: super_admin can do everything
CREATE POLICY "Super admin full access to property images"
  ON public.property_images FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type = 'super_admin'
    )
  );

-- Enquiries: super_admin can view all
CREATE POLICY "Super admin can view all enquiries"
  ON public.property_enquiries FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type = 'super_admin'
    )
  );

-- Saved properties: super_admin can view all
CREATE POLICY "Super admin can view all saved properties"
  ON public.saved_properties FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type = 'super_admin'
    )
  );
