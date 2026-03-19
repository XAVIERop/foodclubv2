-- Production RLS posture validation
-- Run in Supabase SQL editor (production) before/after migrations.

-- 1) RLS enabled status for critical tables
select
  n.nspname as schema_name,
  c.relname as table_name,
  c.relrowsecurity as rls_enabled
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in (
    'orders',
    'order_items',
    'profiles',
    'cafe_staff',
    'order_notifications',
    'order_queue',
    'order_analytics',
    'item_analytics'
  )
order by c.relname;

-- 2) Flag permissive policies that should not exist on critical tables
select
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
from pg_policies
where schemaname = 'public'
  and tablename in (
    'orders',
    'order_items',
    'profiles',
    'cafe_staff',
    'order_notifications',
    'order_queue',
    'order_analytics',
    'item_analytics'
  )
  and (
    coalesce(qual, '') ilike '%true%'
    or coalesce(with_check, '') ilike '%true%'
  )
order by tablename, policyname;

-- 3) Optional: quickly inspect all policies for critical tables
select
  schemaname,
  tablename,
  policyname,
  cmd,
  roles,
  qual,
  with_check
from pg_policies
where schemaname = 'public'
  and tablename in (
    'orders',
    'order_items',
    'profiles',
    'cafe_staff',
    'order_notifications',
    'order_queue',
    'order_analytics',
    'item_analytics'
  )
order by tablename, policyname;
