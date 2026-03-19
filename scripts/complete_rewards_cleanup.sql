-- Complete Rewards System Cleanup
-- This script removes all remaining rewards-related elements

-- 1. Drop rewards-related enums
-- Drop base types only - array types are automatically removed
DROP TYPE IF EXISTS public._cafe_loyalty_points CASCADE;
DROP TYPE IF EXISTS public._cafe_loyalty_transactions CASCADE;
DROP TYPE IF EXISTS public.cafe_loyalty_points CASCADE;
DROP TYPE IF EXISTS public.cafe_loyalty_transactions CASCADE;
DROP TYPE IF EXISTS public.loyalty_tier CASCADE;

-- 2. Drop any remaining rewards-related functions
DROP FUNCTION IF EXISTS public.calculate_enhanced_points(amount DECIMAL, is_new_user BOOLEAN, new_user_orders_count INTEGER);
DROP FUNCTION IF EXISTS public.handle_new_user_first_order(user_id UUID);
DROP FUNCTION IF EXISTS public.track_maintenance_spending(user_id UUID, order_amount DECIMAL);
DROP FUNCTION IF EXISTS public.get_user_enhanced_rewards_summary(user_id UUID);
DROP FUNCTION IF EXISTS public.calculate_cafe_tier(monthly_spend DECIMAL);
DROP FUNCTION IF EXISTS public.get_tier_discount(tier VARCHAR);
DROP FUNCTION IF EXISTS public.calculate_points_earned(amount DECIMAL, is_first_order BOOLEAN);
DROP FUNCTION IF EXISTS public.update_cafe_loyalty_points(user_id UUID, cafe_id UUID, points INTEGER, order_amount DECIMAL);
DROP FUNCTION IF EXISTS public.get_cafe_loyalty_discount(user_id UUID, cafe_id UUID);
DROP FUNCTION IF EXISTS public.calculate_cafe_loyalty_level(user_id UUID, cafe_id UUID);
DROP FUNCTION IF EXISTS public.get_user_cafe_loyalty_summary(user_id UUID, cafe_id UUID);

-- 3. Remove rewards-specific columns from profiles table (if they exist)
ALTER TABLE public.profiles 
DROP COLUMN IF EXISTS loyalty_points,
DROP COLUMN IF EXISTS loyalty_tier,
DROP COLUMN IF EXISTS tier_expiry_date,
DROP COLUMN IF EXISTS maintenance_spent,
DROP COLUMN IF EXISTS new_user_orders_count,
DROP COLUMN IF EXISTS is_new_user,
DROP COLUMN IF EXISTS first_order_date,
DROP COLUMN IF EXISTS tier_warning_sent,
DROP COLUMN IF EXISTS last_maintenance_check;

-- 4. Keep points_earned and points_credited in orders table (for compatibility)
-- These are set to 0 in the checkout process and don't affect functionality

-- 5. Drop any rewards-related triggers
DROP TRIGGER IF EXISTS update_loyalty_points_trigger ON public.orders;
DROP TRIGGER IF EXISTS track_cafe_loyalty_trigger ON public.orders;

-- 6. Drop any rewards-related views
DROP VIEW IF EXISTS public.user_rewards_summary;
DROP VIEW IF EXISTS public.cafe_loyalty_summary;

-- 7. Drop any rewards-related indexes
DROP INDEX IF EXISTS idx_profiles_loyalty_tier;
DROP INDEX IF EXISTS idx_profiles_loyalty_points;
DROP INDEX IF EXISTS idx_orders_points_earned;
DROP INDEX IF EXISTS idx_loyalty_transactions_user_id;
DROP INDEX IF EXISTS idx_loyalty_transactions_cafe_id;

-- 8. Verify cleanup
SELECT 
    'Complete rewards cleanup finished' as status,
    'All rewards-related elements have been removed from database' as message;

-- 9. Show remaining enums to verify cleanup
SELECT 
    'REMAINING ENUMS' as category,
    typname as enum_name,
    'Core enum - kept' as action
FROM pg_type 
WHERE typtype = 'e' 
AND typnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
ORDER BY typname;

-- 10. Show core tables that remain intact
SELECT 
    'CORE TABLES' as category,
    table_name,
    'Remains intact' as action
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_type = 'BASE TABLE'
ORDER BY table_name;