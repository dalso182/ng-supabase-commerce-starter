-- Server-side cart for signed-in users. Anonymous carts live in localStorage
-- (CartService) and merge into these tables on sign-in.

-- One row per (user, product); quantity > 0. Cascades clean up on delete.
create table if not exists public.cart_items (
  user_id    uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  quantity   integer not null check (quantity > 0),
  added_at   timestamptz not null default now(),
  primary key (user_id, product_id)
);

alter table public.cart_items enable row level security;
create policy cart_items_self_all on public.cart_items
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Cross-line cart state (the applied coupon). Lazily created on first apply.
-- coupon_id is intentionally NOT a FK (coupons may be soft-deleted; invalid
-- references are filtered by get_my_applied_coupon).
create table if not exists public.carts (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  coupon_id  uuid,
  updated_at timestamptz not null default now()
);

alter table public.carts enable row level security;
create policy carts_self_all on public.carts
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create trigger carts_set_updated_at
  before update on public.carts
  for each row execute function public.tg_set_updated_at();
