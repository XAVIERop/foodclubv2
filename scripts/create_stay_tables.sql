-- =============================================
-- CIRCL STAY — Database Schema
-- Run this in the Supabase SQL Editor
-- =============================================

-- 1. Properties table (main listings)
CREATE TABLE IF NOT EXISTS public.properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  property_type TEXT NOT NULL CHECK (property_type IN ('hostel', 'pg', 'flat', 'airbnb', 'hotel')),
  price_monthly DECIMAL(10, 2) NOT NULL,
  price_daily DECIMAL(10, 2),
  security_deposit DECIMAL(10, 2) DEFAULT 0,
  location TEXT NOT NULL,
  area TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Jaipur',
  latitude DECIMAL(10, 7),
  longitude DECIMAL(10, 7),
  gender_preference TEXT NOT NULL DEFAULT 'co-ed' CHECK (gender_preference IN ('boys', 'girls', 'co-ed')),
  furnishing TEXT NOT NULL DEFAULT 'furnished' CHECK (furnishing IN ('furnished', 'semi', 'unfurnished')),
  room_type TEXT NOT NULL DEFAULT 'single' CHECK (room_type IN ('single', 'double', 'shared')),
  -- Amenities stored as individual booleans for easy querying/filtering
  amenity_ac BOOLEAN DEFAULT false,
  amenity_wifi BOOLEAN DEFAULT false,
  amenity_laundry BOOLEAN DEFAULT false,
  amenity_food BOOLEAN DEFAULT false,
  amenity_parking BOOLEAN DEFAULT false,
  amenity_gym BOOLEAN DEFAULT false,
  amenity_security BOOLEAN DEFAULT false,
  amenity_power_backup BOOLEAN DEFAULT false,
  nearby_landmarks TEXT[] DEFAULT '{}',
  house_rules TEXT[] DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  is_featured BOOLEAN DEFAULT false,
  is_verified BOOLEAN DEFAULT false,
  contact_phone TEXT,
  contact_whatsapp TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Property images
CREATE TABLE IF NOT EXISTS public.property_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  display_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Enquiries (student contacts host)
CREATE TABLE IF NOT EXISTS public.property_enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message TEXT,
  phone_number TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'contacted', 'closed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Saved/favorited properties
CREATE TABLE IF NOT EXISTS public.saved_properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, property_id)
);

-- =============================================
-- Indexes for performance
-- =============================================
CREATE INDEX IF NOT EXISTS idx_properties_owner ON public.properties(owner_id);
CREATE INDEX IF NOT EXISTS idx_properties_type ON public.properties(property_type);
CREATE INDEX IF NOT EXISTS idx_properties_active ON public.properties(is_active);
CREATE INDEX IF NOT EXISTS idx_properties_city_area ON public.properties(city, area);
CREATE INDEX IF NOT EXISTS idx_properties_price ON public.properties(price_monthly);
CREATE INDEX IF NOT EXISTS idx_properties_gender ON public.properties(gender_preference);
CREATE INDEX IF NOT EXISTS idx_property_images_property ON public.property_images(property_id);
CREATE INDEX IF NOT EXISTS idx_property_enquiries_property ON public.property_enquiries(property_id);
CREATE INDEX IF NOT EXISTS idx_property_enquiries_user ON public.property_enquiries(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_properties_user ON public.saved_properties(user_id);

-- =============================================
-- RLS Policies
-- =============================================

ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_properties ENABLE ROW LEVEL SECURITY;

-- Properties: anyone can read active listings, owners can manage their own
CREATE POLICY "Anyone can view active properties"
  ON public.properties FOR SELECT
  USING (is_active = true);

CREATE POLICY "Owners can insert their properties"
  ON public.properties FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can update their properties"
  ON public.properties FOR UPDATE
  USING (auth.uid() = owner_id);

CREATE POLICY "Owners can view their inactive properties"
  ON public.properties FOR SELECT
  USING (auth.uid() = owner_id);

-- Property images: anyone can view, owners can manage
CREATE POLICY "Anyone can view property images"
  ON public.property_images FOR SELECT
  USING (true);

CREATE POLICY "Owners can manage property images"
  ON public.property_images FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.properties
      WHERE id = property_images.property_id
      AND owner_id = auth.uid()
    )
  );

-- Enquiries: users can create, property owners can view their property's enquiries
CREATE POLICY "Users can create enquiries"
  ON public.property_enquiries FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own enquiries"
  ON public.property_enquiries FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Owners can view enquiries for their properties"
  ON public.property_enquiries FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.properties
      WHERE id = property_enquiries.property_id
      AND owner_id = auth.uid()
    )
  );

CREATE POLICY "Owners can update enquiry status"
  ON public.property_enquiries FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.properties
      WHERE id = property_enquiries.property_id
      AND owner_id = auth.uid()
    )
  );

-- Saved properties: users manage their own
CREATE POLICY "Users can manage their saved properties"
  ON public.saved_properties FOR ALL
  USING (auth.uid() = user_id);

-- =============================================
-- Updated_at trigger
-- =============================================
CREATE OR REPLACE FUNCTION update_properties_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER properties_updated_at
  BEFORE UPDATE ON public.properties
  FOR EACH ROW
  EXECUTE FUNCTION update_properties_updated_at();
