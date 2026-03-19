-- =====================================================
-- FIX RLS SECURITY FOR LOYALTY POINTS TABLES
-- =====================================================
-- This script enables Row Level Security (RLS) and creates
-- appropriate policies for cafe_loyalty_points and 
-- cafe_loyalty_transactions tables.
-- =====================================================

-- =====================================================
-- STEP 1: ENABLE ROW LEVEL SECURITY
-- =====================================================

-- Enable RLS on cafe_loyalty_points
ALTER TABLE IF EXISTS public.cafe_loyalty_points 
ENABLE ROW LEVEL SECURITY;

-- Enable RLS on cafe_loyalty_transactions
ALTER TABLE IF EXISTS public.cafe_loyalty_transactions 
ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- STEP 2: DROP EXISTING POLICIES (IF ANY)
-- =====================================================
-- Drop policies if they exist to avoid conflicts

DROP POLICY IF EXISTS "Users can view their own cafe loyalty points" 
ON public.cafe_loyalty_points;

DROP POLICY IF EXISTS "Users can view their own cafe loyalty transactions" 
ON public.cafe_loyalty_transactions;

DROP POLICY IF EXISTS "users_view_own_cafe_loyalty_points" 
ON public.cafe_loyalty_points;

DROP POLICY IF EXISTS "users_view_own_cafe_loyalty_transactions" 
ON public.cafe_loyalty_transactions;

-- =====================================================
-- STEP 3: CREATE SELECT POLICIES FOR USERS
-- =====================================================
-- Users can only view their own points and transactions

-- Policy: Users can view their own cafe loyalty points
CREATE POLICY "users_view_own_cafe_loyalty_points" 
ON public.cafe_loyalty_points
FOR SELECT
USING (auth.uid() = user_id);

-- Policy: Users can view their own cafe loyalty transactions
CREATE POLICY "users_view_own_cafe_loyalty_transactions" 
ON public.cafe_loyalty_transactions
FOR SELECT
USING (auth.uid() = user_id);

-- =====================================================
-- STEP 4: GRANT PERMISSIONS
-- =====================================================
-- Grant SELECT permission to authenticated users
-- (INSERT/UPDATE will be handled by SECURITY DEFINER functions)

GRANT SELECT ON public.cafe_loyalty_points TO authenticated;
GRANT SELECT ON public.cafe_loyalty_transactions TO authenticated;

-- =====================================================
-- STEP 5: VERIFY RLS IS ENABLED
-- =====================================================
-- Check if RLS is enabled (informational query)

DO $$
DECLARE
    v_rls_enabled_points BOOLEAN;
    v_rls_enabled_transactions BOOLEAN;
BEGIN
    -- Check cafe_loyalty_points
    SELECT relrowsecurity INTO v_rls_enabled_points
    FROM pg_class
    WHERE relname = 'cafe_loyalty_points' 
    AND relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public');
    
    -- Check cafe_loyalty_transactions
    SELECT relrowsecurity INTO v_rls_enabled_transactions
    FROM pg_class
    WHERE relname = 'cafe_loyalty_transactions' 
    AND relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public');
    
    IF v_rls_enabled_points THEN
        RAISE NOTICE '✅ RLS enabled on cafe_loyalty_points';
    ELSE
        RAISE WARNING '❌ RLS NOT enabled on cafe_loyalty_points';
    END IF;
    
    IF v_rls_enabled_transactions THEN
        RAISE NOTICE '✅ RLS enabled on cafe_loyalty_transactions';
    ELSE
        RAISE WARNING '❌ RLS NOT enabled on cafe_loyalty_transactions';
    END IF;
END $$;

-- =====================================================
-- STEP 6: VERIFY POLICIES EXIST
-- =====================================================
-- List all policies on these tables (informational query)

SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE schemaname = 'public' 
AND tablename IN ('cafe_loyalty_points', 'cafe_loyalty_transactions')
ORDER BY tablename, policyname;

-- =====================================================
-- NOTES:
-- =====================================================
-- 1. SECURITY DEFINER functions (award_points, redeem_points, etc.)
--    bypass RLS automatically, so they can INSERT/UPDATE without policies.
--
-- 2. Users can only SELECT their own records via RLS policies.
--
-- 3. The functions are already granted EXECUTE to authenticated/anon users
--    in reset_and_implement_new_points_system.sql
--
-- 4. No INSERT/UPDATE policies are needed because:
--    - All writes happen through SECURITY DEFINER functions
--    - These functions bypass RLS
--    - Users should not directly INSERT/UPDATE these tables
-- =====================================================











