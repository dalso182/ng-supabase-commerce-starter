-- Rewards / loyalty points — the generic AWARDING half (earning + reversal).
-- How points are spent/displayed is store-specific and intentionally NOT here.
--
-- Points are earned when an order transitions to 'paid' and clawed back if a
-- paid order is later cancelled. The award reads only generic order fields
-- (subtotal, discount_amount, status, user_id) — no domain specifics.

-- ── config (on the app_settings singleton) ─────────────────────────────────
alter table public.app_settings
  add column if not exists loyalty_enabled boolean not null default false,
  add column if not exists loyalty_units_per_point numeric(12, 2) not null default 100;

-- ── ledger ─────────────────────────────────────────────────────────────────
create table if not exists public.loyalty_transactions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  order_id    uuid references public.orders (id) on delete set null,
  amount      integer not null, -- signed: + earn, − reversal/adjust
  kind        text not null check (kind in ('earn', 'reversal', 'adjust')),
  description text,
  created_at  timestamptz not null default now()
);
create index if not exists loyalty_user_idx
  on public.loyalty_transactions (user_id, created_at desc);
create index if not exists loyalty_order_idx on public.loyalty_transactions (order_id);

alter table public.loyalty_transactions enable row level security;

-- Customers read their own ledger; admins read/write all. Earn/reversal rows are
-- written by the trigger below (SECURITY DEFINER), so no customer insert policy.
create policy loyalty_self_read on public.loyalty_transactions
  for select to authenticated using (user_id = auth.uid());
create policy loyalty_admin_all on public.loyalty_transactions
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ── award / reverse on order status changes ────────────────────────────────
create or replace function public.award_or_reverse_loyalty_points()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_enabled   boolean;
  v_per_point numeric(12, 2);
  v_points    integer;
  v_earned    integer;
begin
  if new.status is not distinct from old.status then
    return new; -- no status change → nothing to do
  end if;

  select loyalty_enabled, loyalty_units_per_point
    into v_enabled, v_per_point
    from public.app_settings where id = true;

  -- Earn once, the first time the order becomes 'paid'.
  if new.status = 'paid' and old.status is distinct from 'paid' then
    if coalesce(v_enabled, false)
       and new.user_id is not null
       and not exists (
         select 1 from public.loyalty_transactions
         where order_id = new.id and kind = 'earn'
       )
    then
      v_points := floor(
        greatest(new.subtotal - coalesce(new.discount_amount, 0), 0) / nullif(v_per_point, 0)
      )::int;
      if v_points > 0 then
        insert into public.loyalty_transactions (user_id, order_id, amount, kind, description)
        values (new.user_id, new.id, v_points, 'earn', 'Compra ' || left(new.id::text, 8));
      end if;
    end if;
  end if;

  -- Claw back exactly what was earned, once, if a paid order is cancelled.
  if new.status = 'cancelled' and old.status is distinct from 'cancelled' then
    select coalesce(sum(amount), 0) into v_earned
      from public.loyalty_transactions
      where order_id = new.id and kind = 'earn';
    if v_earned > 0
       and not exists (
         select 1 from public.loyalty_transactions
         where order_id = new.id and kind = 'reversal'
       )
    then
      insert into public.loyalty_transactions (user_id, order_id, amount, kind, description)
      values (new.user_id, new.id, -v_earned, 'reversal', 'Cancelación ' || left(new.id::text, 8));
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists orders_award_loyalty on public.orders;
create trigger orders_award_loyalty
  after update of status on public.orders
  for each row execute function public.award_or_reverse_loyalty_points();

-- ── read RPCs ──────────────────────────────────────────────────────────────
-- Signed-in customer's balance (RLS-scoped sum).
create or replace function public.my_loyalty_balance()
returns integer
language sql
stable
security invoker
as $$
  select coalesce(sum(amount), 0)::int
  from public.loyalty_transactions
  where user_id = auth.uid();
$$;

-- Admin report: ledger joined to customer identity, searchable + paginated.
create or replace function public.admin_loyalty_report(
  p_search text default '',
  p_limit integer default 50,
  p_offset integer default 0
)
returns table (
  id             uuid,
  user_id        uuid,
  order_id       uuid,
  amount         integer,
  kind           text,
  description    text,
  created_at     timestamptz,
  customer_name  text,
  customer_email text,
  total_count    bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    lt.id, lt.user_id, lt.order_id, lt.amount, lt.kind, lt.description, lt.created_at,
    p.full_name as customer_name,
    u.email as customer_email,
    count(*) over () as total_count
  from public.loyalty_transactions lt
  left join public.profiles p on p.id = lt.user_id
  left join auth.users u on u.id = lt.user_id
  where public.is_admin()
    and (
      p_search = ''
      or u.email ilike '%' || p_search || '%'
      or p.full_name ilike '%' || p_search || '%'
    )
  order by lt.created_at desc
  limit greatest(0, p_limit) offset greatest(0, p_offset);
$$;

grant execute on function public.my_loyalty_balance() to authenticated;
grant execute on function public.admin_loyalty_report(text, integer, integer) to authenticated;
