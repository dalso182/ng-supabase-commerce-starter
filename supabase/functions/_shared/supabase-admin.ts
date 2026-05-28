import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';

import { requireEnv } from './env.ts';

/**
 * Service-role Supabase client for server-side Edge Function work. Bypasses RLS
 * — NEVER expose this key to a browser. `persistSession`/`autoRefreshToken` are
 * off because functions are stateless.
 */
export function createAdminClient(): SupabaseClient {
  return createClient(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
