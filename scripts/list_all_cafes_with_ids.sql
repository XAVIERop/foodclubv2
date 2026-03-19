-- =====================================================
-- LIST ALL CAFES WITH IDs
-- =====================================================
-- This query lists all cafes with their IDs, names, and key information
-- =====================================================

SELECT 
    id as cafe_id,
    name as cafe_name,
    slug,
    type,
    location_scope,
    phone,
    accepting_orders,
    accept_delivery_orders,
    accept_table_orders,
    is_active,
    priority,
    created_at
FROM public.cafes
ORDER BY 
    CASE location_scope
        WHEN 'ghs' THEN 1
        WHEN 'off_campus' THEN 2
        ELSE 3
    END,
    name ASC;

-- Summary by location scope
SELECT 
    '=== SUMMARY BY LOCATION SCOPE ===' as check_type;
SELECT 
    location_scope,
    COUNT(*) as cafe_count,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_count,
    COUNT(CASE WHEN accepting_orders = true THEN 1 END) as accepting_orders_count
FROM public.cafes
GROUP BY location_scope
ORDER BY location_scope;

-- List with owner information
SELECT 
    '=== CAFES WITH OWNER INFORMATION ===' as check_type;
SELECT 
    c.id as cafe_id,
    c.name as cafe_name,
    c.slug,
    c.location_scope,
    c.is_active,
    COUNT(DISTINCT cs.user_id) FILTER (WHERE cs.role = 'owner' AND cs.is_active = true) as owner_count,
    STRING_AGG(DISTINCT p.email, ', ') FILTER (WHERE cs.role = 'owner' AND cs.is_active = true) as owner_emails
FROM public.cafes c
LEFT JOIN public.cafe_staff cs ON cs.cafe_id = c.id AND cs.role = 'owner' AND cs.is_active = true
LEFT JOIN public.profiles p ON cs.user_id = p.id
GROUP BY c.id, c.name, c.slug, c.location_scope, c.is_active
ORDER BY c.name ASC;

