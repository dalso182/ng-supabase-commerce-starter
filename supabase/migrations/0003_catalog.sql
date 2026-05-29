-- Catalog: categories + products + storefront search.
-- Generic e-commerce — no domain-specific columns. Builds on 0001_foundation
-- (is_admin(), tg_set_updated_at()).

-- ── categories ──────────────────────────────────────────────────────────────
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  slug       text unique not null,
  name       text not null,
  active     boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.categories enable row level security;

create policy categories_public_read on public.categories
  for select to anon, authenticated using (active = true);
create policy categories_admin_all on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.tg_set_updated_at();

-- ── products ──────────────────────────────────────────────────────────────
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories (id) on delete set null,
  slug        text unique not null,
  name        text not null,
  description text,
  price       numeric(12, 2) not null check (price >= 0),
  sale_price  numeric(12, 2) check (sale_price is null or sale_price >= 0),
  stock       integer not null default 0 check (stock >= 0),
  image_url   text,
  active      boolean not null default true,
  featured    boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists products_category_idx on public.products (category_id);
create index if not exists products_active_idx on public.products (active) where active;

alter table public.products enable row level security;

-- Storefront sees only sellable rows; admins see everything.
create policy products_public_read on public.products
  for select to anon, authenticated
  using (active = true and stock > 0 and price > 0);
create policy products_admin_all on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.tg_set_updated_at();

-- ── storefront search ───────────────────────────────────────────────────────
-- View runs with the CALLER's rights (security_invoker = on), so the products
-- RLS (active + in-stock + priced) applies to its results — even when reached
-- through search_products(). Without this the view would run as owner and leak
-- hidden rows (Supabase Advisor 0010_security_definer_view).
create or replace view public.products_search
  with (security_invoker = on) as
select
  p.*,
  lower(p.name || ' ' || coalesce(p.slug, '')) as search_text,
  (p.sale_price is not null and p.sale_price < p.price) as on_sale
from public.products p;

-- Paginated storefront search. SECURITY INVOKER so the view's RLS applies.
create or replace function public.search_products(
  q text default '',
  category uuid default null,
  on_sale_only boolean default false,
  sort text default 'relevance',
  limit_n integer default 24,
  offset_n integer default 0
)
returns setof public.products_search
language sql
stable
security invoker
as $$
  select *
  from public.products_search s
  where (q = '' or s.search_text like '%' || lower(q) || '%')
    and (category is null or s.category_id = category)
    and (not on_sale_only or s.on_sale)
  order by
    case when sort = 'price-asc' then s.price end asc nulls last,
    case when sort = 'price-desc' then s.price end desc nulls last,
    case
      when sort = 'relevance' and q <> '' and s.search_text like lower(q) || '%' then 0
      else 1
    end,
    s.created_at desc
  limit greatest(0, limit_n) offset greatest(0, offset_n);
$$;

grant execute on function public.search_products(text, uuid, boolean, text, integer, integer)
  to anon, authenticated;
