/**
 * Development environment. Swapped in for `environment.ts` during `ng serve`
 * and development builds (see `fileReplacements` in angular.json).
 *
 * For a local Supabase stack (`supabase start`), use the URL and anon key the
 * CLI prints — typically http://127.0.0.1:54321. These are public values; keep
 * secrets out of source control.
 */
export const environment = {
  production: false,
  supabaseUrl: 'https://YOUR-PROJECT-REF.supabase.co',
  supabaseAnonKey: 'YOUR-PUBLIC-ANON-KEY',
  media: {
    // Root-relative URL to the media list endpoint (server/list.php). On
    // localhost the dev proxy (proxy.conf.mjs) maps /media to your host.
    endpoint: '/media/list.php',
  },
};
