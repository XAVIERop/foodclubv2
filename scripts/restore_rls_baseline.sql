-- Restore RLS baseline on critical tables
-- Execute only after validating app queries against policy impact.
-- This script is intentionally conservative and focuses on removing known permissive policies.

begin;

-- Ensure RLS is enabled
alter table if exists public.orders enable row level security;
alter table if exists public.order_items enable row level security;
alter table if exists public.profiles enable row level security;
alter table if exists public.cafe_staff enable row level security;
alter table if exists public.order_notifications enable row level security;
alter table if exists public.order_queue enable row level security;
alter table if exists public.order_analytics enable row level security;
alter table if exists public.item_analytics enable row level security;

-- Remove known permissive policies introduced by historical emergency migrations
drop policy if exists "cafe_staff_allow_all" on public.cafe_staff;
drop policy if exists "orders_allow_all" on public.orders;
drop policy if exists "notifications_allow_all" on public.order_notifications;
drop policy if exists "queue_allow_all" on public.order_queue;
drop policy if exists "analytics_allow_all" on public.order_analytics;
drop policy if exists "item_analytics_allow_all" on public.item_analytics;

drop policy if exists "cafe_staff_final" on public.cafe_staff;
drop policy if exists "orders_final" on public.orders;
drop policy if exists "notifications_final" on public.order_notifications;
drop policy if exists "queue_final" on public.order_queue;
drop policy if exists "analytics_final" on public.order_analytics;
drop policy if exists "item_analytics_final" on public.item_analytics;

-- NOTE:
-- Recreate least-privilege policies per table after this baseline reset.
-- Use scripts/validate_rls_posture.sql to verify no permissive policies remain.

commit;
