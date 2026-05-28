-- Foundation: reusable primitives every authenticated app needs.
--   * is_admin()           — role check for RLS (reads app_metadata.role)
--   * tg_set_updated_at()  — keeps updated_at fresh on UPDATE
--   * profiles             — 1:1 with auth.users, auto-created on signup
--   * RLS                  — self-read/insert/update + an admin-all template
-- This is generic auth scaffolding, not domain schema — extend or drop per project.

-- pg_net lets Postgres triggers call Edge Functions over HTTP (see the optional
-- notify block at the bottom). vault (enabled by default on Supabase) stores the
-- secrets those calls need.
create extension if not exists pg_net with schema extensions;

-- Admin check used throughout RLS. Set the claim server-side, e.g.:
--   update auth.users
--     set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}'
--     where id = '<uuid>';
create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

-- Generic updated_at trigger function. Attach via a BEFORE UPDATE trigger.
create or replace function public.tg_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Application-level user data, keyed 1:1 to auth.users.
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text,
  phone       text,
  default_shipping_address jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Self-scoped access.
create policy profiles_self_read on public.profiles
  for select to authenticated using (id = auth.uid());
create policy profiles_self_insert on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy profiles_self_update on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Admin-all template — reuse this shape on any table that needs admin access.
create policy profiles_admin_all on public.profiles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.tg_set_updated_at();

-- Auto-create a profile row on signup. Captures full_name from the metadata
-- providers fill (Google: full_name/name; email signup: full_name; magic link:
-- null until the user edits their profile).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for any users that predate this migration.
insert into public.profiles (id, full_name)
select u.id, coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name')
from auth.users u
on conflict (id) do nothing;

-- ───────────────────────────────────────────────────────────────────────────
-- OPTIONAL: notify an Edge Function on signup via pg_net + vault.
-- Store the secrets once per environment, then swap in the version below:
--   select vault.create_secret(
--     'https://<project-ref>.supabase.co/functions/v1/example-notify', 'notify_url');
--   select vault.create_secret('<anon-key>', 'supabase_anon_key');
-- ───────────────────────────────────────────────────────────────────────────
-- create or replace function public.handle_new_user()
-- returns trigger language plpgsql security definer set search_path = public as $$
-- declare v_url text; v_anon text;
-- begin
--   insert into public.profiles (id, full_name)
--   values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name',
--                            new.raw_user_meta_data ->> 'name'));
--   begin
--     select decrypted_secret into v_url  from vault.decrypted_secrets where name = 'notify_url';
--     select decrypted_secret into v_anon from vault.decrypted_secrets where name = 'supabase_anon_key';
--     if v_url is not null and v_anon is not null then
--       perform extensions.http_post(
--         url := v_url,
--         headers := jsonb_build_object('Content-Type', 'application/json',
--                                       'Authorization', 'Bearer ' || v_anon),
--         body := jsonb_build_object('user_id', new.id));
--     end if;
--   exception when others then null;  -- never block signup on a failed notify
--   end;
--   return new;
-- end; $$;
