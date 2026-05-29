-- Store configuration: shipping methods, singleton app settings, CMS pages.
-- Placed before 0007_orders so place_order() can reference shipping_methods.

create table if not exists public.shipping_methods (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  description text,
  price       numeric(12, 2) not null default 0 check (price >= 0),
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  deleted_at  timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.shipping_methods enable row level security;
create policy shipping_methods_public_read on public.shipping_methods
  for select to anon, authenticated using (is_active and deleted_at is null);
create policy shipping_methods_admin_all on public.shipping_methods
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create trigger shipping_methods_set_updated_at
  before update on public.shipping_methods
  for each row execute function public.tg_set_updated_at();

-- Singleton row (id is always true) for site-wide flags.
create table if not exists public.app_settings (
  id                  boolean primary key default true check (id),
  maintenance_mode    boolean not null default false,
  maintenance_message text,
  updated_at          timestamptz not null default now()
);
alter table public.app_settings enable row level security;
create policy app_settings_public_read on public.app_settings
  for select to anon, authenticated using (true);
create policy app_settings_admin_write on public.app_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create trigger app_settings_set_updated_at
  before update on public.app_settings
  for each row execute function public.tg_set_updated_at();
insert into public.app_settings (id) values (true) on conflict (id) do nothing;

-- Admin-managed CMS pages (About, FAQ, policies…).
create table if not exists public.static_pages (
  id               uuid primary key default gen_random_uuid(),
  slug             text unique not null,
  title            text not null,
  content          text,
  meta_description text,
  is_published     boolean not null default false,
  sort_order       integer not null default 0,
  deleted_at       timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
alter table public.static_pages enable row level security;
create policy static_pages_public_read on public.static_pages
  for select to anon, authenticated using (is_published and deleted_at is null);
create policy static_pages_admin_all on public.static_pages
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create trigger static_pages_set_updated_at
  before update on public.static_pages
  for each row execute function public.tg_set_updated_at();
