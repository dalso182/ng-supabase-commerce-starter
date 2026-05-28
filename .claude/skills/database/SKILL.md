---
name: database
description: Use when working on the Supabase/Postgres data layer — schema changes, migrations, Row Level Security policies, the is_admin() role check, regenerating TypeScript types, Edge Functions and their _shared helpers, or running the local Supabase stack. Reach for it for anything below the UI whose answer is a table, policy, RPC, function, or generated type.
---

# database

Supabase data layer. The app talks to Supabase only through `SupabaseService`
(`src/app/core/supabase/supabase.service.ts`) — one typed client, injected. Never call
`createClient` elsewhere in the app.

## Layout

- `supabase/config.toml` — CLI config (local ports, auth, per-function JWT flags).
- `supabase/migrations/*.sql` — schema, applied in filename order.
- `supabase/functions/` — Edge Functions (Deno); `_shared/` holds reusable helpers.
- `src/app/core/supabase/database.types.ts` — typed schema; flows into the client generic.

## Workflow

- Link once: `npx supabase link --project-ref <ref>`.
- Apply migrations: `npm run db:push`.
- Regenerate types after a schema change: `npm run db:types` (overwrites `database.types.ts`).
- Deploy functions: `npm run functions:deploy`.
- Local stack: `npx supabase start`, then `npx supabase db reset` to rebuild from migrations.

## Reusable patterns (see `migrations/0001_foundation.sql`)

- `is_admin()` reads `auth.jwt() -> app_metadata -> role`. Set the claim server-side; never
  trust client metadata for authorization — RLS enforces it in the database.
- `tg_set_updated_at()` + a `BEFORE UPDATE` trigger keeps `updated_at` fresh.
- Every table: `enable row level security`, then explicit policies. Reuse the templates —
  self-scoped (`id = auth.uid()`) and admin-all (`public.is_admin()`).
- `profiles` is 1:1 with `auth.users`, auto-created by the `handle_new_user()` trigger.
- Trigger → Edge-Function notifications use `pg_net` + `vault` secrets (commented example at
  the bottom of 0001_foundation.sql). `0002_storage_example.sql.example` shows a private
  bucket + owner/admin storage RLS.

## Edge Functions

- Deno runtime; import the `_shared/{cors,response,env,supabase-admin,html}.ts` helpers.
- `createAdminClient()` is the service-role client — bypasses RLS, server-side only.
- A function invoked by a Postgres trigger has no JWT → set `verify_jwt = false` in config.toml.
- Functions live outside `src/`, so they aren't linted or built by Angular.

## Secrets

The anon URL/key are public (browser, in `environment.ts`). The `service_role` key is secret —
only in `.env.local` (offline scripts) or the function runtime env, never in a browser bundle.
