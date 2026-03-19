-- =====================================================
-- ADD LOYALTY POINTS ENABLED FIELD TO CAFES
-- =====================================================
-- This migration adds a loyalty_points_enabled field to the cafes table
-- to allow manual control over which cafes offer loyalty points

-- Add the new column with default value of FALSE
ALTER TABLE public.cafes 
ADD COLUMN IF NOT EXISTS loyalty_points_enabled BOOLEAN DEFAULT FALSE;

-- Enable loyalty points for all GHS cafes (location_scope = 'ghs' or NULL which defaults to GHS)
UPDATE public.cafes 
SET loyalty_points_enabled = TRUE 
WHERE location_scope = 'ghs' OR location_scope IS NULL;

-- =====================================================
-- UPDATE get_cafes_ordered FUNCTION TO INCLUDE NEW FIELD
-- =====================================================
DROP FUNCTION IF EXISTS public.get_cafes_ordered();

CREATE FUNCTION public.get_cafes_ordered()
RETURNS TABLE (
    id UUID,
    name TEXT,
    type TEXT,
    description TEXT,
    location TEXT,
    phone TEXT,
    hours TEXT,
    image_url TEXT,
    rating DECIMAL(2,1),
    total_reviews INTEGER,
    is_active BOOLEAN,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    average_rating DECIMAL(3,2),
    total_ratings INTEGER,
    cuisine_categories TEXT[],
    accepting_orders BOOLEAN,
    accept_delivery_orders BOOLEAN,
    accept_table_orders BOOLEAN,
    priority INTEGER,
    slug TEXT,
    location_scope cafe_scope,
    loyalty_points_enabled BOOLEAN,
    enable_gst BOOLEAN,
    gst_rate DECIMAL(5,2),
    gstin TEXT,
    menu_card_url TEXT
) AS $$
DECLARE
    user_scope residency_scope := 'ghs';
BEGIN
    IF auth.uid() IS NOT NULL THEN
        SELECT CASE 
            WHEN p.residency_scope IS NOT NULL THEN p.residency_scope
            ELSE 'ghs'::residency_scope
        END INTO user_scope
        FROM public.profiles p
        WHERE p.id = auth.uid();
    END IF;

    RETURN QUERY
    SELECT 
        c.id,
        c.name,
        c.type,
        c.description,
        c.location,
        c.phone,
        c.hours,
        c.image_url,
        c.rating,
        c.total_reviews,
        c.is_active,
        c.created_at,
        c.updated_at,
        c.average_rating,
        c.total_ratings,
        c.cuisine_categories,
        c.accepting_orders,
        c.accept_delivery_orders,
        c.accept_table_orders,
        c.priority,
        c.slug,
        c.location_scope,
        COALESCE(c.loyalty_points_enabled, FALSE) as loyalty_points_enabled,
        COALESCE(c.enable_gst, FALSE) as enable_gst,
        COALESCE(c.gst_rate, 5.00) as gst_rate,
        c.gstin,
        c.menu_card_url
    FROM public.cafes c
    WHERE 
        c.is_active = true
        AND (
            user_scope = 'ghs'
            OR c.location_scope = 'off_campus'
        )
    ORDER BY 
        c.priority ASC,
        c.average_rating DESC NULLS LAST,
        c.total_ratings DESC NULLS LAST,
        c.name ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

ALTER FUNCTION get_cafes_ordered() SET search_path = public;

GRANT EXECUTE ON FUNCTION get_cafes_ordered() TO authenticated;
GRANT EXECUTE ON FUNCTION get_cafes_ordered() TO anon;

-- =====================================================
-- VERIFY THE UPDATE
-- =====================================================
SELECT 
    name,
    slug,
    location_scope,
    loyalty_points_enabled
FROM public.cafes
ORDER BY loyalty_points_enabled DESC, name;

-- Show summary
SELECT 
    'Cafes with loyalty points enabled' as description,
    COUNT(*) as count
FROM public.cafes 
WHERE loyalty_points_enabled = TRUE

UNION ALL

SELECT 
    'Cafes with loyalty points disabled' as description,
    COUNT(*) as count
FROM public.cafes 
WHERE loyalty_points_enabled = FALSE OR loyalty_points_enabled IS NULL;

