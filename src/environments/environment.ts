/**
 * Production environment (default).
 *
 * `supabaseUrl` and `supabaseAnonKey` are PUBLIC values — the anon key is meant
 * for the browser and is protected by Row Level Security. Replace the
 * placeholders below with your project's values from
 * Supabase → Project Settings → API.
 *
 * NEVER put the `service_role` key (or any secret) in this file — it ships to
 * the client. Secrets belong in server-only configuration.
 */
export const environment = {
  production: true,
  supabaseUrl: 'https://YOUR-PROJECT-REF.supabase.co',
  supabaseAnonKey: 'YOUR-PUBLIC-ANON-KEY',
  media: {
    // Root-relative URL to the media list endpoint (server/list.php). Same-origin
    // in production; on localhost the dev proxy maps /media to your host.
    endpoint: '/media/list.php',
  },
};
