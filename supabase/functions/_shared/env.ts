// Read + validate environment variables (set via `supabase secrets set` or the
// dashboard → Edge Functions). SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are
// auto-injected into the function runtime.

export function requireEnv(name: string): string {
  const value = Deno.env.get(name) ?? '';
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

export function optionalEnv(name: string, fallback = ''): string {
  return Deno.env.get(name) ?? fallback;
}
