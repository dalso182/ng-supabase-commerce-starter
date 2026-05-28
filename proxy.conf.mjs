// Dev-server proxy (only affects `ng serve`). Forwards `/media` to your host so
// the admin media browser/picker and uploaded files load on localhost, where
// there's no PHP / media folder. Production is same-origin and never proxies.
//
// Setup (optional): add to .env.local
//   MEDIA_PROXY_TARGET=https://your-domain.com
//   MEDIA_PROXY_USER=...        # only if the host is HTTP-Basic protected
//   MEDIA_PROXY_PASSWORD=...
// then restart `npm start`. If MEDIA_PROXY_TARGET is unset, no proxying happens.

import path from 'node:path';
import { fileURLToPath } from 'node:url';

import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env.local') });

const target = process.env.MEDIA_PROXY_TARGET?.trim();
const user = process.env.MEDIA_PROXY_USER?.trim();
const pass = process.env.MEDIA_PROXY_PASSWORD?.trim();
const authHeader =
  user && pass ? `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}` : null;

export default target
  ? {
      '/media': {
        target,
        secure: true,
        changeOrigin: true,
        ...(authHeader ? { headers: { Authorization: authHeader } } : {}),
      },
    }
  : {};
