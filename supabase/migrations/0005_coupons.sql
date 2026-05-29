-- Coupons + redemptions + the validation RPCs customers reach them through.
-- (Category-targeted coupons are an optional extension — not included in v1.)

create table if not exists public.coupons (
  id                  uuid primary key default gen_random_uuid(),
  code                text unique not null,
  type                text not null check (type in ('percentage', 'fixed_on_threshold')),
  discount_value      numeric(12, 2) not null check (discount_value >= 0),
  min_purchase_amount numeric(12, 2) not null default 0 check (min_purchase_amount >= 0),
  expires_at          timestamptz,
  max_uses_per_user   integer not null default 1 check (max_uses_per_user >= 1),
  is_active           boolean not null default true,
  deleted_at          timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

alter table public.coupons enable row level security;
-- Admin-only direct access; customers validate/apply via the RPCs below.
create policy coupons_admin_all on public.coupons
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create trigger coupons_set_updated_at
  before update on public.coupons
  for each row execute function public.tg_set_updated_at();

create table if not exists public.coupon_redemptions (
  id                      uuid primary key default gen_random_uuid(),
  coupon_id               uuid not null references public.coupons (id),
  user_id                 uuid references auth.users (id),
  guest_email             text,
  order_id                uuid,
  discount_amount_applied numeric(12, 2) not null,
  redeemed_at             timestamptz not null default now()
);

alter table public.coupon_redemptions enable row level security;
create policy coupon_redemptions_self_read on public.coupon_redemptions
  for select to authenticated using (user_id = auth.uid());
create policy coupon_redemptions_admin_all on public.coupon_redemptions
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
-- Rows are inserted only by place_order() (security definer) — no insert policy.

-- Pure math; no auth. Returns the discount for a (coupon, subtotal), capped.
create or replace function public.calculate_coupon_discount(p_coupon_id uuid, p_subtotal numeric)
returns numeric
language plpgsql
stable
as $$
declare
  c public.coupons;
  d numeric(12, 2);
begin
  select * into c from public.coupons
    where id = p_coupon_id and is_active and deleted_at is null;
  if not found then
    return 0;
  end if;
  if c.type = 'percentage' then
    d := round(p_subtotal * c.discount_value / 100, 2);
  elsif c.type = 'fixed_on_threshold' then
    d := case when p_subtotal >= c.min_purchase_amount then c.discount_value else 0 end;
  else
    d := 0;
  end if;
  return least(d, p_subtotal); -- never exceed the subtotal
end;
$$;

-- Customer applies a code; returns coupon details or an error code.
create or replace function public.validate_coupon(p_code text, p_subtotal numeric)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  c public.coupons;
begin
  select * into c from public.coupons
    where lower(code) = lower(p_code) and is_active and deleted_at is null;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
  end if;
  if c.expires_at is not null and c.expires_at < now() then
    return jsonb_build_object('ok', false, 'error', 'EXPIRED');
  end if;
  if p_subtotal < c.min_purchase_amount then
    return jsonb_build_object(
      'ok', false, 'error', 'MIN_NOT_MET', 'gap', c.min_purchase_amount - p_subtotal
    );
  end if;
  return jsonb_build_object(
    'ok', true, 'coupon_id', c.id, 'code', c.code, 'type', c.type,
    'discount_value', c.discount_value, 'min_purchase_amount', c.min_purchase_amount,
    'expires_at', c.expires_at
  );
end;
$$;

-- Hydrate the signed-in user's applied coupon (silently drops invalid ones).
create or replace function public.get_my_applied_coupon()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_coupon_id uuid;
  c public.coupons;
begin
  select coupon_id into v_coupon_id from public.carts where user_id = auth.uid();
  if v_coupon_id is null then
    return null;
  end if;
  select * into c from public.coupons
    where id = v_coupon_id and is_active and deleted_at is null
      and (expires_at is null or expires_at >= now());
  if not found then
    return null;
  end if;
  return jsonb_build_object(
    'coupon_id', c.id, 'code', c.code, 'type', c.type, 'discount_value', c.discount_value,
    'min_purchase_amount', c.min_purchase_amount, 'expires_at', c.expires_at
  );
end;
$$;

grant execute on function public.calculate_coupon_discount(uuid, numeric) to anon, authenticated;
grant execute on function public.validate_coupon(text, numeric) to authenticated;
grant execute on function public.get_my_applied_coupon() to authenticated;
