// Example Edge Function: example-notify
//
// POST { user_id?: string }
//
// A minimal template wiring up the reusable `_shared` scaffolding:
//   - CORS preflight + JSON responses (_shared/response.ts)
//   - service-role Supabase client, bypasses RLS (_shared/supabase-admin.ts)
//   - env validation (_shared/env.ts)
//
// `verify_jwt = false` in supabase/config.toml so a Postgres trigger (pg_net,
// see migrations/0001_foundation.sql) can call it without a session JWT.
// Deploy with `npm run functions:deploy`. Test locally with `supabase start`
// + `supabase functions serve example-notify`.

import { corsPreflight, jsonResponse } from '../_shared/response.ts';
import { createAdminClient } from '../_shared/supabase-admin.ts';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return corsPreflight();
  if (req.method !== 'POST') return jsonResponse({ ok: false, error: 'METHOD_NOT_ALLOWED' }, 405);

  let body: { user_id?: string };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ ok: false, error: 'INVALID_JSON' }, 400);
  }

  const supabase = createAdminClient();

  // TODO: do the real work here (send an email, write a row, call an API…).
  // Example: confirm the user exists when a user_id was provided.
  const userId = (body.user_id ?? '').trim();
  if (userId) {
    const { data, error } = await supabase.auth.admin.getUserById(userId);
    if (error || !data?.user) {
      return jsonResponse({ ok: false, error: 'USER_NOT_FOUND' }, 404);
    }
  }

  return jsonResponse({ ok: true });
});
