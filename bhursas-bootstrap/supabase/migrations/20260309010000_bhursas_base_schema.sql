create extension if not exists pgcrypto;

create table if not exists public.cafes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  location text,
  is_active boolean not null default true,
  accepting_orders boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key,
  email text unique,
  full_name text,
  user_type text not null default 'cafe_staff',
  cafe_id uuid references public.cafes(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cafe_staff (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  cafe_id uuid not null references public.cafes(id) on delete cascade,
  role text not null default 'staff',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, cafe_id)
);

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references public.cafes(id) on delete cascade,
  name text not null,
  category text,
  price numeric(12, 2) not null default 0,
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references public.cafes(id) on delete cascade,
  user_id uuid,
  order_number text not null unique,
  order_type text not null default 'takeaway',
  status text not null default 'received',
  payment_status text not null default 'pending',
  payment_method text,
  customer_name text,
  phone_number text,
  delivery_block text,
  delivery_address text,
  table_number text,
  delivery_rider_id uuid,
  delivery_notes text,
  total_amount numeric(12, 2) not null default 0,
  status_updated_at timestamptz,
  accepted_at timestamptz,
  preparing_at timestamptz,
  out_for_delivery_at timestamptz,
  completed_at timestamptz,
  points_credited boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  menu_item_id uuid references public.menu_items(id) on delete set null,
  quantity integer not null default 1,
  unit_price numeric(12, 2) not null default 0,
  total_price numeric(12, 2) not null default 0,
  special_instructions text,
  created_at timestamptz not null default now()
);

create table if not exists public.cafe_offers (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references public.cafes(id) on delete cascade,
  name text not null,
  discount_type text not null default 'percentage',
  discount_value numeric(12, 2) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_cafe_created on public.orders(cafe_id, created_at desc);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_cafe_staff_lookup on public.cafe_staff(cafe_id, user_id);
create index if not exists idx_menu_items_cafe on public.menu_items(cafe_id, is_available);

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant select on all tables in schema public to anon;
grant usage, select on all sequences in schema public to authenticated, service_role;

insert into public.cafes (id, name, location, is_active, accepting_orders)
values ('ce69ecf0-6f34-4da5-a2a8-81b73dbc4749', 'Bhursa''s', 'off_campus', true, true)
on conflict (id) do update
set name = excluded.name,
    location = excluded.location,
    is_active = excluded.is_active,
    accepting_orders = excluded.accepting_orders,
    updated_at = now();
