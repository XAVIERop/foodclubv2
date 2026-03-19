-- =====================================================
-- EMERGENCY FIX: Restore get_cafes_ordered function
-- This ensures the function works correctly and doesn't hang
-- =====================================================

-- 1. First, ensure the function exists and is correct
CREATE OR REPLACE FUNCTION get_cafes_ordered()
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
    priority INTEGER,
    slug TEXT,
    location_scope cafe_scope
) AS $$
DECLARE
    user_scope residency_scope := 'ghs';
BEGIN
    -- Get user scope with safe fallback - use COALESCE to avoid hanging
    IF auth.uid() IS NOT NULL THEN
        SELECT COALESCE(residency_scope, 'ghs')
        INTO user_scope
        FROM public.profiles
        WHERE id = auth.uid()
        LIMIT 1;  -- Add LIMIT 1 to prevent multiple row issues

        -- If profile not found, default to ghs
        IF user_scope IS NULL THEN
            user_scope := 'ghs';
        END IF;
    ELSE
        -- No auth user, default to ghs
        user_scope := 'ghs';
    END IF;

    -- Return cafes filtered by scope with safe null handling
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
        c.priority,
        c.slug,
        COALESCE(c.location_scope, 'ghs'::cafe_scope) as location_scope
    FROM public.cafes c
    WHERE 
        c.is_active = true
        AND (
            user_scope = 'ghs'
            OR c.location_scope = 'off_campus'
        )
    ORDER BY 
        COALESCE(c.priority, 999) ASC,
        COALESCE(c.average_rating, 0) DESC NULLS LAST,
        COALESCE(c.total_ratings, 0) DESC NULLS LAST,
        c.name ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Set search path for security
ALTER FUNCTION get_cafes_ordered() SET search_path = public;

-- 3. Grant permissions
GRANT EXECUTE ON FUNCTION get_cafes_ordered() TO authenticated;
GRANT EXECUTE ON FUNCTION get_cafes_ordered() TO anon;

-- 4. Verify function works
SELECT 'get_cafes_ordered function restored successfully!' as status;

-- 5. Test the function (should return cafes immediately)
SELECT COUNT(*) as cafe_count FROM get_cafes_ordered();
