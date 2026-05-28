<?php
/**
 * Config for the media endpoints' admin gate (see _supabase-auth.php).
 *
 * Both values are PUBLIC — the same URL + anon/publishable key the browser
 * bundle ships in src/environments/environment.ts. No secret lives here. Set
 * them to your project's values. Uploaded by `npm run endpoints:upload:dev|prod`.
 */

define('SUPABASE_URL', 'https://YOUR-PROJECT-REF.supabase.co');
define('SUPABASE_ANON_KEY', 'YOUR-PUBLIC-ANON-KEY');
