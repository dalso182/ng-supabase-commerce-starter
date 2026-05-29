-- Admin reporting RPCs. All admin-guarded; SECURITY DEFINER so they can read
-- auth.users for customer emails. Realized revenue = paid/shipped/completed.

create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v jsonb;
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN';
  end if;
  select jsonb_build_object(
    'total_orders', (select count(*) from public.orders where status <> 'cancelled'),
    'total_sales', (
      select coalesce(sum(total), 0) from public.orders
        where status in ('paid', 'shipped', 'completed')),
    'total_customers', (select count(*) from public.profiles),
    'pending_orders', (select count(*) from public.orders where status = 'pending'),
    'series', (
      select coalesce(
        jsonb_agg(jsonb_build_object('d', d::date, 'orders', o, 'sales', s) order by d), '[]'::jsonb)
      from (
        select date_trunc('day', created_at) as d,
               count(*) as o,
               coalesce(sum(total) filter (where status in ('paid', 'shipped', 'completed')), 0) as s
        from public.orders
        where created_at >= now() - interval '30 days' and status <> 'cancelled'
        group by 1
      ) t
    )
  ) into v;
  return v;
end;
$$;

create or replace function public.admin_customers(
  p_search text default '', p_limit integer default 50, p_offset integer default 0
)
returns table (
  id uuid,
  full_name text,
  email text,
  phone text,
  created_at timestamptz,
  order_count bigint,
  total_spent numeric,
  last_order_at timestamptz,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN';
  end if;
  return query
  with cust as (
    select
      pr.id as id,
      pr.full_name as full_name,
      u.email as email,
      pr.phone as phone,
      pr.created_at as created_at,
      (select count(*) from public.orders o
         where o.status <> 'cancelled'
           and (o.user_id = pr.id or lower(o.customer_email) = lower(u.email))) as order_count,
      (select coalesce(sum(o.total), 0) from public.orders o
         where o.status in ('paid', 'shipped', 'completed')
           and (o.user_id = pr.id or lower(o.customer_email) = lower(u.email))) as total_spent,
      (select max(o.created_at) from public.orders o
         where (o.user_id = pr.id or lower(o.customer_email) = lower(u.email))) as last_order_at
    from public.profiles pr
    join auth.users u on u.id = pr.id
    where p_search = ''
      or pr.full_name ilike '%' || p_search || '%'
      or u.email ilike '%' || p_search || '%'
  )
  select
    cust.id, cust.full_name, cust.email, cust.phone, cust.created_at,
    cust.order_count, cust.total_spent, cust.last_order_at,
    count(*) over () as total_count
  from cust
  order by cust.created_at desc
  limit greatest(0, p_limit) offset greatest(0, p_offset);
end;
$$;

grant execute on function public.admin_dashboard_stats() to authenticated;
grant execute on function public.admin_customers(text, integer, integer) to authenticated;
