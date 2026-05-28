---
name: deploy
description: Use when shipping the app or wrangling deploy environments — building the static site, uploading via SFTP to shared hosting (e.g. SiteGround), the dev/prod env tiers, the .htaccess SPA fallback, asset-only uploads, or the deploy safety guard. Reach for it on anything about getting a build onto a server.
---

# deploy

This app builds as a **static site** (`outputMode: static`) and deploys to Apache shared
hosting (e.g. SiteGround) over SFTP. There is no Node server at runtime — prerendered pages
are static files; client routes fall back to the CSR shell via `.htaccess`.

## Commands

- `npm run deploy:prod` — build (production) + upload to the prod target.
- `npm run deploy:dev` — build (development) + upload to the dev/staging target.
- Flags: `--only=code|assets|all`, `--skip-build`, `--dry-run`.

## How it works (`scripts/deploy.mjs`)

- `--env=prod|dev` selects creds (unprefixed vs `DEV_`-prefixed in `.env.local`) AND the
  Angular build configuration. One `.env.local` holds both targets.
- Uploads `dist/rivendel/browser/` via SFTP (`ssh2-sftp-client`).
- Writes `.htaccess` into the upload root: unmatched URLs rewrite to `index.csr.html`
  (or `index.html`) so deep links / client routes load the SPA. `assets` mode skips it.
- `BLOCKED_REMOTE_PATHS` is a safety guard — add a regex for any path you must never
  overwrite (e.g. a live site before cutover).

## Setup

Copy `.env.local.example` → `.env.local` and fill host/user/remote-dir plus either a password
or an SSH key path + passphrase. `.env.local` is gitignored.

## Constraint

SSR/Node won't run on this host. Keep the app static — prerender (SSG) for SEO, client-render
stateful/auth routes. Don't reintroduce `outputMode: server` / `ssr.entry` unless hosting changes.
