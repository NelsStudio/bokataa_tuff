-- ============================================================================
-- Bokataa — production PostgreSQL schema (Supabase)
-- Run once in Supabase → SQL Editor, then add the two keys to .env and rebuild.
-- Safe to re-run: every statement is idempotent.
--
-- Tables
--   bokataa_products   catalog, one row per listing
--   bokataa_vendors    vendor dossiers AND vendor applications (status field)
--   bokataa_orders     orders + embedded item lines and tracking timeline (jsonb)
--   bokataa_waitlist   Saudi Arabia (and future country) waitlist leads
--   bokataa_accounts   demo/staff accounts and roles (no passwords)
--   bokataa_audit      Super Admin audit trail
--   bokataa_snapshots  full durable working copy used for instant restore
-- ============================================================================

create table if not exists public.bokataa_products (
  id text primary key,
  vendor_id text not null,
  title text not null,
  category text not null,
  country text not null default 'PK',
  region text not null,
  city text not null,
  price numeric not null,
  compare_at numeric,
  stock integer not null default 0,
  unit text not null default '',
  tags text[] not null default '{}',
  rating numeric not null default 0,
  reviews_count integer not null default 0,
  batch text not null default '',
  harvest text not null default '',
  shelf_life text not null default '',
  storage text not null default '',
  certifications text[] not null default '{}',
  featured boolean not null default false,
  published boolean not null default true,
  express boolean not null default false,
  flash_drop boolean not null default false,
  description text not null default '',
  bullets text[] not null default '{}',
  motifs text[] not null default '{}',
  palette text not null default 'emerald',
  image text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bokataa_vendors (
  id text primary key,
  brand text not null,
  owner_name text not null,
  email text not null,
  phone text not null default '',
  country text not null default 'PK',
  region text not null,
  city text not null,
  status text not null default 'PENDING_KYC'
    check (status in ('ACTIVE', 'PENDING_KYC', 'INFO_REQUESTED', 'SUSPENDED')),
  commission_rate numeric not null default 10,
  ntn text not null default '',
  iban text not null default '',
  certifications text[] not null default '{}',
  story text not null default '',
  since integer,
  rating numeric not null default 0,
  palette text not null default 'emerald',
  admin_note text,
  applied_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bokataa_orders (
  id text primary key,
  tracking_id text not null unique,
  customer_name text not null,
  email text not null,
  phone text not null default '',
  address text not null default '',
  city text not null default '',
  district text not null default '',
  country text not null default 'PK',
  items jsonb not null default '[]'::jsonb,
  tier text not null default 'standard' check (tier in ('standard', 'express')),
  payment text not null default 'cod' check (payment in ('cod', 'card', 'raast')),
  subtotal numeric not null default 0,
  shipping numeric not null default 0,
  tax numeric not null default 0,
  discount numeric not null default 0,
  total numeric not null default 0,
  promo_code text,
  status text not null default 'PLACED',
  timeline jsonb not null default '[]'::jsonb,
  courier text not null default '',
  rider text not null default '',
  created_at timestamptz not null default now(),
  refunded numeric not null default 0,
  exception text,
  updated_at timestamptz not null default now()
);

create table if not exists public.bokataa_waitlist (
  id text primary key,
  type text not null default 'customer' check (type in ('customer', 'vendor')),
  name text not null,
  email text not null,
  country text not null default 'SA',
  city text not null default '',
  note text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.bokataa_accounts (
  id text primary key,
  name text not null,
  email text not null unique,
  role text not null default 'Customer'
    check (role in ('Super Admin', 'Ops Manager', 'Vendor', 'Customer')),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'SUSPENDED')),
  vendor_id text,
  title text,
  joined timestamptz not null default now()
);

create table if not exists public.bokataa_audit (
  id text primary key,
  at timestamptz not null default now(),
  actor text not null default 'System',
  action text not null,
  detail text not null default ''
);

create table if not exists public.bokataa_snapshots (
  id text primary key,
  payload jsonb not null,
  saved_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Indexes for the storefront query shapes (search, category lanes, vendor
-- storefronts, price bands, order history). Every one is IF NOT EXISTS so this
-- file stays idempotent.
-- ----------------------------------------------------------------------------
create index if not exists bokataa_products_vendor_idx on public.bokataa_products (vendor_id);
create index if not exists bokataa_products_published_idx on public.bokataa_products (published, country);
create index if not exists bokataa_products_category_idx
  on public.bokataa_products (category, published, country);
create index if not exists bokataa_products_region_idx
  on public.bokataa_products (region, published);
create index if not exists bokataa_products_price_idx
  on public.bokataa_products (price) where published;
create index if not exists bokataa_products_rating_idx
  on public.bokataa_products (rating desc) where published;
create index if not exists bokataa_products_flags_idx
  on public.bokataa_products (featured, express, flash_drop) where published;

-- Case-insensitive substring search on titles (search box, /search page).
create extension if not exists pg_trgm;
create index if not exists bokataa_products_title_trgm_idx
  on public.bokataa_products using gin (title gin_trgm_ops);
create index if not exists bokataa_vendors_brand_trgm_idx
  on public.bokataa_vendors using gin (brand gin_trgm_ops);

create index if not exists bokataa_orders_status_idx on public.bokataa_orders (status, created_at desc);
create index if not exists bokataa_orders_tracking_idx on public.bokataa_orders (tracking_id);
create index if not exists bokataa_orders_email_idx
  on public.bokataa_orders (lower(email), created_at desc);
create index if not exists bokataa_waitlist_country_idx on public.bokataa_waitlist (country, created_at desc);
create index if not exists bokataa_vendors_status_idx on public.bokataa_vendors (status);
create index if not exists bokataa_vendors_region_idx on public.bokataa_vendors (region, status);

-- Vendor applications are vendor dossiers in PENDING_KYC / INFO_REQUESTED.
-- This view gives the Control Tower a clean KYC queue.
create or replace view public.bokataa_vendor_applications as
  select id, brand, owner_name, email, phone, country, region, city, status,
         ntn, iban, certifications, story, applied_at, admin_note
  from public.bokataa_vendors
  where status <> 'ACTIVE';

-- Keep updated_at honest for external clients.
create or replace function public.bokataa_touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists bokataa_products_touch on public.bokataa_products;
create trigger bokataa_products_touch before update on public.bokataa_products
  for each row execute function public.bokataa_touch_updated_at();

drop trigger if exists bokataa_vendors_touch on public.bokataa_vendors;
create trigger bokataa_vendors_touch before update on public.bokataa_vendors
  for each row execute function public.bokataa_touch_updated_at();

drop trigger if exists bokataa_orders_touch on public.bokataa_orders;
create trigger bokataa_orders_touch before update on public.bokataa_orders
  for each row execute function public.bokataa_touch_updated_at();

-- ============================================================================
-- Row Level Security
--
-- This starter build is a single-tenant marketplace demo: the storefront and
-- the admin console both run in the browser with the public anon key, so the
-- policies below allow the marketplace to read and write. THAT IS NOT SAFE FOR
-- A REAL MULTI-TENANT STORE.
--
-- Before exposing real customer data:
--   1. Enable Supabase Auth and bind every row to auth.uid() / a vendor id.
--   2. Replace the write policies with owner-scoped and role-scoped policies.
--   3. Move privileged writes (refunds, payouts, KYC approvals) behind an Edge
--      Function using the service-role key, never the anon key.
-- ============================================================================
alter table public.bokataa_products enable row level security;
alter table public.bokataa_vendors enable row level security;
alter table public.bokataa_orders enable row level security;
alter table public.bokataa_waitlist enable row level security;
alter table public.bokataa_accounts enable row level security;
alter table public.bokataa_audit enable row level security;
alter table public.bokataa_snapshots enable row level security;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'bokataa_products', 'bokataa_vendors', 'bokataa_orders', 'bokataa_waitlist',
    'bokataa_accounts', 'bokataa_audit', 'bokataa_snapshots'
  ]
  loop
    execute format('drop policy if exists bokataa_demo_read on public.%I', tbl);
    execute format('create policy bokataa_demo_read on public.%I for select using (true)', tbl);
    execute format('drop policy if exists bokataa_demo_write on public.%I', tbl);
    execute format('create policy bokataa_demo_write on public.%I for insert with check (true)', tbl);
    execute format('drop policy if exists bokataa_demo_update on public.%I', tbl);
    execute format('create policy bokataa_demo_update on public.%I for update using (true) with check (true)', tbl);
  end loop;
end;
$$;

-- Realtime is optional: uncomment to stream order + waitlist changes to the
-- Control Tower as they happen.
-- alter publication supabase_realtime add table public.bokataa_orders;
-- alter publication supabase_realtime add table public.bokataa_waitlist;
