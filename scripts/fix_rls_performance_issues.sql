-- Fix RLS Performance Issues
-- This script fixes the "Auth RLS Initialization Plan" warnings by wrapping auth functions in SELECT
-- This prevents re-evaluation for each row, significantly improving query performance

-- IMPORTANT: This script uses ALTER POLICY which requires PostgreSQL 9.5+
-- For older versions, you'll need to DROP and recreate policies

-- ===========================================
-- 1. FIX DUPLICATE INDEX (Quick Win)
-- ===========================================

-- Drop duplicate index on orders table
DROP INDEX IF EXISTS public.idx_orders_received_status_created_at;
-- Keep idx_orders_auto_cancel_check as it's more descriptive

-- ===========================================
-- 2. FIX RLS POLICIES - ORDERS TABLE
-- ===========================================

-- Fix: "Users can view cancellation info for their orders"
ALTER POLICY "Users can view cancellation info for their orders" ON public.orders
  USING ((select auth.uid()) = user_id);

-- Fix: "orders_cafe_staff_select"
ALTER POLICY "orders_cafe_staff_select" ON public.orders
  USING (
    EXISTS (
      SELECT 1 FROM public.cafe_staff cs
      WHERE cs.user_id = (select auth.uid())
      AND cs.cafe_id = orders.cafe_id
      AND cs.is_active = true
    )
  );

-- Fix: "orders_own_orders_select"
ALTER POLICY "orders_own_orders_select" ON public.orders
  USING ((select auth.uid()) = user_id);

-- Fix: "orders_cafe_staff_update"
ALTER POLICY "orders_cafe_staff_update" ON public.orders
  USING (
    EXISTS (
      SELECT 1 FROM public.cafe_staff cs
      WHERE cs.user_id = (select auth.uid())
      AND cs.cafe_id = orders.cafe_id
      AND cs.is_active = true
    )
  );

-- Fix: "orders_own_orders_update"
ALTER POLICY "orders_own_orders_update" ON public.orders
  USING ((select auth.uid()) = user_id);

-- Fix: "users_create_own_orders"
ALTER POLICY "users_create_own_orders" ON public.orders
  WITH CHECK ((select auth.uid()) = user_id);

-- Fix: "Riders can view assigned orders"
ALTER POLICY "Riders can view assigned orders" ON public.orders
  USING (
    EXISTS (
      SELECT 1 FROM public.delivery_assignments da
      WHERE da.order_id = orders.id
      AND da.rider_id = (select auth.uid())
    )
  );

-- Fix: "Super admin can view all orders"
ALTER POLICY "Super admin can view all orders" ON public.orders
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- ===========================================
-- 3. FIX RLS POLICIES - ORDER_ITEMS TABLE
-- ===========================================

-- Fix: "order_items_cafe_staff"
ALTER POLICY "order_items_cafe_staff" ON public.order_items
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.cafe_staff cs ON cs.cafe_id = o.cafe_id
      WHERE o.id = order_items.order_id
      AND cs.user_id = (select auth.uid())
      AND cs.is_active = true
    )
  );

-- Fix: "order_items_own_items"
ALTER POLICY "order_items_own_items" ON public.order_items
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id
      AND o.user_id = (select auth.uid())
    )
  );

-- Fix: "users_create_order_items"
ALTER POLICY "users_create_order_items" ON public.order_items
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id
      AND o.user_id = (select auth.uid())
    )
  );

-- Fix: "Riders can view order items for assigned orders"
ALTER POLICY "Riders can view order items for assigned orders" ON public.order_items
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.delivery_assignments da ON da.order_id = o.id
      WHERE o.id = order_items.order_id
      AND da.rider_id = (select auth.uid())
    )
  );

-- Fix: "Super admin can view all order items"
ALTER POLICY "Super admin can view all order items" ON public.order_items
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- ===========================================
-- 4. FIX RLS POLICIES - MENU_ITEMS TABLE
-- ===========================================

-- Fix: "menu_items_staff_manage"
ALTER POLICY "menu_items_staff_manage" ON public.menu_items
  USING (
    EXISTS (
      SELECT 1 FROM public.cafe_staff cs
      WHERE cs.user_id = (select auth.uid())
      AND cs.cafe_id = menu_items.cafe_id
      AND cs.is_active = true
    )
  );

-- Fix: "Super admin can insert menu items"
ALTER POLICY "Super admin can insert menu items" ON public.menu_items
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- Fix: "Super admin can update menu items"
ALTER POLICY "Super admin can update menu items" ON public.menu_items
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- Fix: "Super admin can delete menu items"
ALTER POLICY "Super admin can delete menu items" ON public.menu_items
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- Fix: "Super admin can view all menu items"
ALTER POLICY "Super admin can view all menu items" ON public.menu_items
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- ===========================================
-- 5. FIX RLS POLICIES - CAFES TABLE
-- ===========================================

-- Fix: "cafes_staff_manage"
ALTER POLICY "cafes_staff_manage" ON public.cafes
  USING (
    EXISTS (
      SELECT 1 FROM public.cafe_staff cs
      WHERE cs.user_id = (select auth.uid())
      AND cs.cafe_id = cafes.id
      AND cs.is_active = true
    )
  );

-- Fix: "Super admin can insert cafes"
ALTER POLICY "Super admin can insert cafes" ON public.cafes
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- Fix: "Super admin can update all cafes"
ALTER POLICY "Super admin can update all cafes" ON public.cafes
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- Fix: "Super admin can delete cafes"
ALTER POLICY "Super admin can delete cafes" ON public.cafes
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- Fix: "Super admin can view all cafes"
ALTER POLICY "Super admin can view all cafes" ON public.cafes
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- Fix: "Cafe owners can update their cafe"
ALTER POLICY "Cafe owners can update their cafe" ON public.cafes
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'cafe_owner'
      AND p.cafe_id = cafes.id
    )
  );

-- Fix: "Riders can view cafes for assigned orders"
ALTER POLICY "Riders can view cafes for assigned orders" ON public.cafes
  USING (
    EXISTS (
      SELECT 1 FROM public.delivery_assignments da
      JOIN public.orders o ON o.id = da.order_id
      WHERE o.cafe_id = cafes.id
      AND da.rider_id = (select auth.uid())
    )
  );

-- ===========================================
-- 6. FIX RLS POLICIES - PROFILES TABLE
-- ===========================================

-- Fix: "profiles_simple_access"
ALTER POLICY "profiles_simple_access" ON public.profiles
  USING ((select auth.uid()) = id);

-- Fix: "Riders can view customer profiles for assigned orders"
ALTER POLICY "Riders can view customer profiles for assigned orders" ON public.profiles
  USING (
    EXISTS (
      SELECT 1 FROM public.delivery_assignments da
      JOIN public.orders o ON o.id = da.order_id
      WHERE o.user_id = profiles.id
      AND da.rider_id = (select auth.uid())
    )
  );

-- Fix: "Super admin can view all profiles"
ALTER POLICY "Super admin can view all profiles" ON public.profiles
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- Fix: "Super admin can update all profiles"
ALTER POLICY "Super admin can update all profiles" ON public.profiles
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- ===========================================
-- 7. FIX RLS POLICIES - ORDER_NOTIFICATIONS TABLE
-- ===========================================

-- Fix: "cafe_owners_notifications_access"
ALTER POLICY "cafe_owners_notifications_access" ON public.order_notifications
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.profiles p ON p.cafe_id = o.cafe_id
      WHERE o.id = order_notifications.order_id
      AND p.id = (select auth.uid())
      AND p.user_type = 'cafe_owner'
    )
  );

-- Fix: "cafe_staff_notifications_access"
ALTER POLICY "cafe_staff_notifications_access" ON public.order_notifications
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.cafe_staff cs ON cs.cafe_id = o.cafe_id
      WHERE o.id = order_notifications.order_id
      AND cs.user_id = (select auth.uid())
      AND cs.is_active = true
    )
  );

-- Fix: "cafe_staff_view_notifications"
ALTER POLICY "cafe_staff_view_notifications" ON public.order_notifications
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.cafe_staff cs ON cs.cafe_id = o.cafe_id
      WHERE o.id = order_notifications.order_id
      AND cs.user_id = (select auth.uid())
      AND cs.is_active = true
    )
  );

-- Fix: "users_view_own_notifications"
ALTER POLICY "users_view_own_notifications" ON public.order_notifications
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_notifications.order_id
      AND o.user_id = (select auth.uid())
    )
  );

-- ===========================================
-- 8. FIX RLS POLICIES - USER_FAVORITES TABLE
-- ===========================================

-- Fix: "favorites_delete_policy"
ALTER POLICY "favorites_delete_policy" ON public.user_favorites
  USING ((select auth.uid()) = user_id);

-- Fix: "favorites_insert_policy"
ALTER POLICY "favorites_insert_policy" ON public.user_favorites
  WITH CHECK ((select auth.uid()) = user_id);

-- Fix: "favorites_select_policy"
ALTER POLICY "favorites_select_policy" ON public.user_favorites
  USING ((select auth.uid()) = user_id);

-- ===========================================
-- 9. FIX RLS POLICIES - OTHER TABLES
-- ===========================================

-- Fix: "order_ratings_authenticated_access"
ALTER POLICY "order_ratings_authenticated_access" ON public.order_ratings
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_ratings.order_id
      AND o.user_id = (select auth.uid())
    )
  );

-- Fix: "push_subscriptions" policies
ALTER POLICY "Users can view their own push subscriptions" ON public.push_subscriptions
  USING ((select auth.uid()) = user_id);

ALTER POLICY "Users can insert their own push subscriptions" ON public.push_subscriptions
  WITH CHECK ((select auth.uid()) = user_id);

ALTER POLICY "Users can update their own push subscriptions" ON public.push_subscriptions
  USING ((select auth.uid()) = user_id);

ALTER POLICY "Users can delete their own push subscriptions" ON public.push_subscriptions
  USING ((select auth.uid()) = user_id);

-- Fix: "cafe_staff" policies
ALTER POLICY "cafe_staff_view_own" ON public.cafe_staff
  USING ((select auth.uid()) = user_id);

ALTER POLICY "cafe_staff_update_own" ON public.cafe_staff
  USING ((select auth.uid()) = user_id);

-- Fix: "saved_addresses" policies
ALTER POLICY "users_view_own_addresses" ON public.saved_addresses
  USING ((select auth.uid()) = user_id);

ALTER POLICY "users_insert_own_addresses" ON public.saved_addresses
  WITH CHECK ((select auth.uid()) = user_id);

ALTER POLICY "users_update_own_addresses" ON public.saved_addresses
  USING ((select auth.uid()) = user_id);

ALTER POLICY "users_delete_own_addresses" ON public.saved_addresses
  USING ((select auth.uid()) = user_id);

-- Fix: "delivery_riders" policies
ALTER POLICY "Riders can view their own profile" ON public.delivery_riders
  USING ((select auth.uid()) = user_id);

ALTER POLICY "Riders can update their own profile" ON public.delivery_riders
  USING ((select auth.uid()) = user_id);

ALTER POLICY "Riders can update their own location" ON public.delivery_riders
  USING ((select auth.uid()) = user_id);

-- Fix: "Cafe staff can view all active riders"
ALTER POLICY "Cafe staff can view all active riders" ON public.delivery_riders
  USING (
    EXISTS (
      SELECT 1 FROM public.cafe_staff cs
      WHERE cs.user_id = (select auth.uid())
      AND cs.is_active = true
    )
  );

-- Fix: "delivery_assignments" policies
ALTER POLICY "Customers can view assignments for their orders" ON public.delivery_assignments
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = delivery_assignments.order_id
      AND o.user_id = (select auth.uid())
    )
  );

ALTER POLICY "Cafes can view assignments for their orders" ON public.delivery_assignments
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.cafe_staff cs ON cs.cafe_id = o.cafe_id
      WHERE o.id = delivery_assignments.order_id
      AND cs.user_id = (select auth.uid())
      AND cs.is_active = true
    )
  );

ALTER POLICY "Riders can view their own assignments" ON public.delivery_assignments
  USING ((select auth.uid()) = rider_id);

ALTER POLICY "Riders can update their own assignments" ON public.delivery_assignments
  USING ((select auth.uid()) = rider_id);

-- Fix: "delivery_tracking" policies
ALTER POLICY "Riders can insert their own location updates" ON public.delivery_tracking
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.delivery_assignments da
      WHERE da.id = delivery_tracking.assignment_id
      AND da.rider_id = (select auth.uid())
    )
  );

ALTER POLICY "Customers can view tracking for their orders" ON public.delivery_tracking
  USING (
    EXISTS (
      SELECT 1 FROM public.delivery_assignments da
      JOIN public.orders o ON o.id = da.order_id
      WHERE da.id = delivery_tracking.assignment_id
      AND o.user_id = (select auth.uid())
    )
  );

-- Fix: "delivery_earnings" policies
ALTER POLICY "Riders can view their own earnings" ON public.delivery_earnings
  USING ((select auth.uid()) = rider_id);

-- Fix: "delivery_batches" policies
ALTER POLICY "Riders can view their own batches" ON public.delivery_batches
  USING ((select auth.uid()) = rider_id);

ALTER POLICY "Riders can update their own batches" ON public.delivery_batches
  USING ((select auth.uid()) = rider_id);

-- Fix: "cafe_rider_mappings" policies
ALTER POLICY "Riders can view their own mappings" ON public.cafe_rider_mappings
  USING ((select auth.uid()) = rider_id);

-- Fix: "support_tickets" policies
ALTER POLICY "Users can view their own tickets" ON public.support_tickets
  USING ((select auth.uid()) = user_id);

ALTER POLICY "Users can create their own tickets" ON public.support_tickets
  WITH CHECK ((select auth.uid()) = user_id);

ALTER POLICY "Users can update their own open tickets" ON public.support_tickets
  USING ((select auth.uid()) = user_id);

-- Fix: "Admins can view all tickets"
ALTER POLICY "Admins can view all tickets" ON public.support_tickets
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- Fix: "Admins can update all tickets"
ALTER POLICY "Admins can update all tickets" ON public.support_tickets
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- Fix: "support_ticket_responses" policies
ALTER POLICY "Users can view responses to their tickets" ON public.support_ticket_responses
  USING (
    EXISTS (
      SELECT 1 FROM public.support_tickets st
      WHERE st.id = support_ticket_responses.ticket_id
      AND st.user_id = (select auth.uid())
    )
  );

ALTER POLICY "Users can create responses to their tickets" ON public.support_ticket_responses
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.support_tickets st
      WHERE st.id = support_ticket_responses.ticket_id
      AND st.user_id = (select auth.uid())
    )
  );

-- Fix: "Admins can view all responses"
ALTER POLICY "Admins can view all responses" ON public.support_ticket_responses
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- Fix: "Admins can create responses to any ticket"
ALTER POLICY "Admins can create responses to any ticket" ON public.support_ticket_responses
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- Fix: "cafe_ratings" policies
ALTER POLICY "cafe_ratings_insert_own" ON public.cafe_ratings
  WITH CHECK ((select auth.uid()) = user_id);

ALTER POLICY "cafe_ratings_update_own" ON public.cafe_ratings
  USING ((select auth.uid()) = user_id);

ALTER POLICY "cafe_ratings_delete_own" ON public.cafe_ratings
  USING ((select auth.uid()) = user_id);

-- Fix: "cafe_offers" policies
ALTER POLICY "Cafe owners and admins can view their cafe offers" ON public.cafe_offers
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND (p.user_type = 'cafe_owner' OR p.user_type = 'admin')
      AND p.cafe_id = cafe_offers.cafe_id
    )
  );

ALTER POLICY "Cafe owners and admins can create offers" ON public.cafe_offers
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND (p.user_type = 'cafe_owner' OR p.user_type = 'admin')
      AND p.cafe_id = cafe_offers.cafe_id
    )
  );

ALTER POLICY "Cafe owners and admins can update their offers" ON public.cafe_offers
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND (p.user_type = 'cafe_owner' OR p.user_type = 'admin')
      AND p.cafe_id = cafe_offers.cafe_id
    )
  );

ALTER POLICY "Cafe owners and admins can delete their offers" ON public.cafe_offers
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND (p.user_type = 'cafe_owner' OR p.user_type = 'admin')
      AND p.cafe_id = cafe_offers.cafe_id
    )
  );

-- Fix: "order_applied_offers" policies
ALTER POLICY "Users can view their order applied offers" ON public.order_applied_offers
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_applied_offers.order_id
      AND o.user_id = (select auth.uid())
    )
  );

ALTER POLICY "Cafe owners can view their cafe order applied offers" ON public.order_applied_offers
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.profiles p ON p.cafe_id = o.cafe_id
      WHERE o.id = order_applied_offers.order_id
      AND p.id = (select auth.uid())
      AND p.user_type = 'cafe_owner'
    )
  );

ALTER POLICY "Admins can view all order applied offers" ON public.order_applied_offers
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

ALTER POLICY "Authenticated users can insert order applied offers" ON public.order_applied_offers
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_applied_offers.order_id
      AND o.user_id = (select auth.uid())
    )
  );

-- Fix: "banners" policies
ALTER POLICY "Super admins can manage all banners" ON public.banners
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- Fix: "app_settings" policies
ALTER POLICY "Admins can update app settings" ON public.app_settings
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

ALTER POLICY "Admins can insert app settings" ON public.app_settings
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- Fix: "events" policies
ALTER POLICY "Admins can manage events" ON public.events
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- Fix: "event_registrations" policies
ALTER POLICY "Users can view their own registrations" ON public.event_registrations
  USING ((select auth.uid()) = user_id);

ALTER POLICY "Admins can update registrations" ON public.event_registrations
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

ALTER POLICY "Admins can delete registrations" ON public.event_registrations
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- Fix: "payment_transactions" policies
ALTER POLICY "Users can view their own payment transactions" ON public.payment_transactions
  USING ((select auth.uid()) = user_id);

ALTER POLICY "Users can create their own payment transactions" ON public.payment_transactions
  WITH CHECK ((select auth.uid()) = user_id);

ALTER POLICY "Cafe owners can view payments for their orders" ON public.payment_transactions
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.profiles p ON p.cafe_id = o.cafe_id
      WHERE o.id = payment_transactions.order_id
      AND p.id = (select auth.uid())
      AND p.user_type = 'cafe_owner'
    )
  );

-- Fix: "audit_log" policies
ALTER POLICY "Super admin can read audit log" ON public.audit_log
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

ALTER POLICY "Super admin can insert audit log" ON public.audit_log
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- Fix: "subscription_history" policies
ALTER POLICY "Super admin can insert subscription history" ON public.subscription_history
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

ALTER POLICY "Super admin can update subscription history" ON public.subscription_history
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

ALTER POLICY "Super admin can delete subscription history" ON public.subscription_history
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

ALTER POLICY "Super admin can view subscription history" ON public.subscription_history
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND p.user_type = 'super_admin'
    )
  );

-- Fix: "menu_categories" policies
ALTER POLICY "Authenticated users can manage menu categories" ON public.menu_categories
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (select auth.uid())
      AND (p.user_type = 'super_admin' OR p.user_type = 'cafe_owner')
    )
  );

-- Fix: "cuisine_categories" policies
ALTER POLICY "Authenticated users can view all categories" ON public.cuisine_categories
  USING ((select auth.uid()) IS NOT NULL);

-- ===========================================
-- NOTES
-- ===========================================
-- 
-- This script fixes the most critical RLS performance issues by wrapping
-- auth.uid() calls in (select auth.uid()) to cache the result.
--
-- The "Multiple Permissive Policies" warnings require manual review to
-- merge policies correctly. This is a more complex refactoring that should
-- be done carefully to avoid breaking access control.
--
-- Expected performance improvement: 20-40% reduction in query execution time
-- for queries that scan many rows with RLS policies enabled.
--
-- After running this script, verify that:
-- 1. All policies still work correctly
-- 2. No access control is broken
-- 3. Query performance has improved (check Supabase dashboard)

