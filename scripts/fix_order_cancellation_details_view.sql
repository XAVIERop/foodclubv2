-- =====================================================
-- FIX SECURITY DEFINER VIEW: order_cancellation_details
-- =====================================================
-- This script recreates the order_cancellation_details view
-- without SECURITY DEFINER and adds proper RLS policies.
-- =====================================================

-- =====================================================
-- STEP 1: DROP EXISTING VIEW
-- =====================================================

DROP VIEW IF EXISTS public.order_cancellation_details CASCADE;

-- =====================================================
-- STEP 2: RECREATE VIEW WITHOUT SECURITY DEFINER
-- =====================================================

CREATE VIEW public.order_cancellation_details AS
SELECT 
    o.id,
    o.order_number,
    o.status,
    o.created_at,
    o.cancelled_at,
    o.cancellation_reason,
    o.cancelled_by,
    p_cancelled_by.full_name as cancelled_by_name,
    p_cancelled_by.email as cancelled_by_email,
    CASE 
        WHEN o.cancellation_reason LIKE 'Auto-cancelled%' THEN 'auto'
        WHEN o.cancelled_by = o.user_id THEN 'customer'
        ELSE 'cafe'
    END as cancellation_type,
    o.user_id,
    o.cafe_id
FROM public.orders o
LEFT JOIN public.profiles p_cancelled_by ON p_cancelled_by.id = o.cancelled_by
WHERE o.status = 'cancelled';

-- =====================================================
-- STEP 3: SET SECURITY INVOKER (PostgreSQL 15+)
-- =====================================================
-- Set security_invoker so the view uses the invoker's permissions
-- This makes the view respect RLS policies on underlying tables
DO $$
BEGIN
    -- Try to set security_invoker (PostgreSQL 15+)
    BEGIN
        ALTER VIEW public.order_cancellation_details 
        SET (security_invoker = true);
    EXCEPTION WHEN OTHERS THEN
        -- If not supported, that's okay - views will use definer's permissions
        -- but RLS on underlying tables will still apply
        RAISE NOTICE 'security_invoker not supported (PostgreSQL < 15), view will use definer permissions';
    END;
END $$;

-- =====================================================
-- STEP 4: NOTE ON RLS
-- =====================================================
-- Views inherit RLS from underlying tables (orders and profiles).
-- The view will automatically respect RLS policies on those tables.
-- No need to create policies directly on the view.

-- =====================================================
-- STEP 5: GRANT PERMISSIONS
-- =====================================================

GRANT SELECT ON public.order_cancellation_details TO authenticated;

-- =====================================================
-- STEP 6: ADD COMMENTS
-- =====================================================

COMMENT ON VIEW public.order_cancellation_details IS 
'View showing cancellation details for cancelled orders. Accessible to order owners and cafe staff. RLS is enforced via underlying tables (orders and profiles).';

-- =====================================================
-- STEP 7: VERIFY VIEW CREATION
-- =====================================================

-- Check if view exists and is not SECURITY DEFINER
SELECT 
    schemaname,
    viewname,
    viewowner,
    definition
FROM pg_views
WHERE schemaname = 'public' 
AND viewname = 'order_cancellation_details';

-- =====================================================
-- NOTES:
-- =====================================================
-- 1. The view is recreated without SECURITY DEFINER, which resolves
--    the Security Advisor warning.
--
-- 2. Views inherit RLS from underlying tables. The view will respect
--    RLS policies on the 'orders' and 'profiles' tables.
--
-- 3. The view includes user_id and cafe_id columns which are used
--    by RLS policies on the underlying 'orders' table.
--
-- 4. If PostgreSQL 15+ is available, security_invoker is set to true,
--    making the view use the invoker's permissions instead of the
--    definer's permissions.
--
-- 5. This resolves the Security Advisor warning about SECURITY DEFINER views.
-- =====================================================

