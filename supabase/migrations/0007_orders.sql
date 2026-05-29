-- Orders + order items + the transactional checkout. Snapshots product/coupon/
-- shipping data so historical orders stay readable after edits. Guest checkout
-- is supported (nullable user_id + customer_email).

create table if not exists public.orders (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid references auth.users (id),
  status               text not null default 'pending'
                         check (status in ('pending', 'paid', 'shipped', 'completed', 'cancelled')),
  customer_email       text not null,
  customer_name        text,
  customer_phone       text,
  shipping_address     jsonb,
  shipping_method_id   uuid,
  shipping_method_name text,
  shipping_amount      numeric(12, 2) not null default 0,
  payment_method       text,
  subtotal             numeric(12, 2) not null default 0,
  discount_amount      numeric(12, 2) not null default 0,
  coupon_id            uuid,
  coupon_code          text,
  total                numeric(12, 2) not null default 0,
  customer_notes       text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index if not exists orders_user_idx on public.orders (user_id);
create index if not exists orders_status_idx on public.orders (status);
alter table public.orders enable row level security;
create policy orders_self_read on public.orders
  for select to authenticated using (user_id = auth.uid());
create policy orders_admin_all on public.orders
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.tg_set_updated_at();

create table if not exists public.order_items (
  id                uuid primary key default gen_random_uuid(),
  order_id          uuid not null references public.orders (id) on delete cascade,
  product_id        uuid references public.products (id) on delete set null,
  product_slug      text,
  product_name      text not null,
  product_image_url text,
  unit_price        numeric(12, 2) not null,
  quantity          integer not null check (quantity > 0),
  line_total        numeric(12, 2) not null,
  created_at        timestamptz not null default now()
);
create index if not exists order_items_order_idx on public.order_items (order_id);
alter table public.order_items enable row level security;
create policy order_items_self_read on public.order_items
  for select to authenticated using (
    exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );
create policy order_items_admin_all on public.order_items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Transactional checkout. SECURITY DEFINER so it can write orders/items/stock/
-- redemptions under controlled logic. Prices + totals are recomputed from the
-- DB — client-supplied amounts are never trusted.
create or replace function public.place_order(p_input jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email     text := nullif(trim(p_input -> 'buyer' ->> 'email'), '');
  v_name      text := nullif(trim(p_input -> 'buyer' ->> 'name'), '');
  v_phone     text := nullif(trim(p_input -> 'buyer' ->> 'phone'), '');
  v_address   jsonb := p_input -> 'buyer' -> 'address';
  v_items     jsonb := p_input -> 'items';
  v_ship_id   uuid := nullif(p_input ->> 'shipping_method_id', '')::uuid;
  v_code      text := nullif(trim(p_input ->> 'coupon_code'), '');
  v_payment   text := nullif(p_input ->> 'payment_method', '');
  v_notes     text := nullif(p_input ->> 'notes', '');
  v_order_id  uuid;
  v_subtotal  numeric(12, 2) := 0;
  v_discount  numeric(12, 2) := 0;
  v_ship_amt  numeric(12, 2) := 0;
  v_ship_name text;
  v_coupon    public.coupons;
  v_item      jsonb;
  v_qty       integer;
  p           public.products;
  v_used      integer;
begin
  if v_email is null then
    return jsonb_build_object('ok', false, 'error', 'EMAIL_REQUIRED');
  end if;
  if v_items is null or jsonb_array_length(v_items) = 0 then
    return jsonb_build_object('ok', false, 'error', 'EMPTY_CART');
  end if;

  if v_ship_id is not null then
    select name, price into v_ship_name, v_ship_amt from public.shipping_methods
      where id = v_ship_id and is_active and deleted_at is null;
    if not found then
      return jsonb_build_object('ok', false, 'error', 'BAD_SHIPPING');
    end if;
  end if;

  insert into public.orders (
      user_id, customer_email, customer_name, customer_phone, shipping_address,
      shipping_method_id, shipping_method_name, shipping_amount, payment_method, customer_notes)
    values (
      auth.uid(), v_email, v_name, v_phone, v_address,
      v_ship_id, v_ship_name, coalesce(v_ship_amt, 0), v_payment, v_notes)
    returning id into v_order_id;

  -- Lock + verify each product in ascending id order (deadlock-safe); snapshot it.
  for v_item in
    select value from jsonb_array_elements(v_items) order by (value ->> 'product_id')::uuid
  loop
    v_qty := (v_item ->> 'quantity')::integer;
    if v_qty is null or v_qty <= 0 then
      raise exception 'BAD_QTY';
    end if;
    select * into p from public.products where id = (v_item ->> 'product_id')::uuid for update;
    if not found or not p.active or p.price <= 0 then
      raise exception 'PRODUCT_UNAVAILABLE';
    end if;
    if p.stock < v_qty then
      raise exception 'OUT_OF_STOCK';
    end if;
    update public.products set stock = stock - v_qty where id = p.id;
    insert into public.order_items (
        order_id, product_id, product_slug, product_name, product_image_url,
        unit_price, quantity, line_total)
      values (v_order_id, p.id, p.slug, p.name, p.image_url, p.price, v_qty, p.price * v_qty);
    v_subtotal := v_subtotal + p.price * v_qty;
  end loop;

  -- Optional coupon (validated + capped server-side).
  if v_code is not null then
    select * into v_coupon from public.coupons
      where lower(code) = lower(v_code) and is_active and deleted_at is null
        and (expires_at is null or expires_at >= now());
    if found and v_subtotal >= v_coupon.min_purchase_amount then
      select count(*) into v_used from public.coupon_redemptions
        where coupon_id = v_coupon.id
          and ((auth.uid() is not null and user_id = auth.uid())
            or (auth.uid() is null and lower(guest_email) = lower(v_email)));
      if v_used < v_coupon.max_uses_per_user then
        v_discount := public.calculate_coupon_discount(v_coupon.id, v_subtotal);
        insert into public.coupon_redemptions (
            coupon_id, user_id, guest_email, order_id, discount_amount_applied)
          values (
            v_coupon.id, auth.uid(),
            case when auth.uid() is null then v_email end, v_order_id, v_discount);
      end if;
    end if;
  end if;

  update public.orders set
      subtotal = v_subtotal,
      discount_amount = v_discount,
      coupon_id = case when v_discount > 0 then v_coupon.id end,
      coupon_code = case when v_discount > 0 then v_coupon.code end,
      total = greatest(0, v_subtotal - v_discount) + coalesce(v_ship_amt, 0)
    where id = v_order_id;

  -- Clear the signed-in user's server cart.
  if auth.uid() is not null then
    delete from public.cart_items where user_id = auth.uid();
    update public.carts set coupon_id = null where user_id = auth.uid();
  end if;

  return jsonb_build_object(
    'ok', true, 'order_id', v_order_id,
    'total', greatest(0, v_subtotal - v_discount) + coalesce(v_ship_amt, 0));
exception
  when others then
    -- Any raised code (OUT_OF_STOCK, …) or unexpected error → rolls back, reports.
    return jsonb_build_object('ok', false, 'error', sqlerrm);
end;
$$;

-- Admin: cancel an order and restock its items.
create or replace function public.cancel_order(p_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  o  public.orders;
  it public.order_items;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'error', 'FORBIDDEN');
  end if;
  select * into o from public.orders where id = p_order_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
  end if;
  if o.status in ('cancelled', 'completed') then
    return jsonb_build_object('ok', false, 'error', 'NOT_CANCELLABLE');
  end if;
  for it in
    select * from public.order_items where order_id = p_order_id and product_id is not null
  loop
    update public.products set stock = stock + it.quantity where id = it.product_id;
  end loop;
  update public.orders set status = 'cancelled' where id = p_order_id;
  return jsonb_build_object('ok', true);
end;
$$;

-- Guest order lookup (no session): returns the order + items if email matches.
create or replace function public.get_guest_order(p_order_id uuid, p_email text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  o       public.orders;
  v_items jsonb;
begin
  select * into o from public.orders
    where id = p_order_id and lower(customer_email) = lower(p_email);
  if not found then
    return null;
  end if;
  select coalesce(jsonb_agg(to_jsonb(oi)), '[]'::jsonb) into v_items
    from public.order_items oi where oi.order_id = p_order_id;
  return jsonb_build_object('order', to_jsonb(o), 'items', v_items);
end;
$$;

grant execute on function public.place_order(jsonb) to anon, authenticated;
grant execute on function public.cancel_order(uuid) to authenticated;
grant execute on function public.get_guest_order(uuid, text) to anon, authenticated;
