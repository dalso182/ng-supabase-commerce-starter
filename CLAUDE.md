# CLAUDE.md

Lean, always-on guidance. Detail lives in `.claude/skills/` (loaded on demand) — see the
index at the bottom.

## Project

Generic, reusable Angular starter: public + admin layout split, static (SSG) output, neutral
design tokens, and a typed Supabase client. Brand-free — fill in tokens, copy, schema, and auth
per project.

## Stack

Angular 21.2 (standalone, signals, new control flow, `inject()`, OnPush, **zoneless**),
**static output** (`outputMode: static`, prerender for SEO — no Node server), SCSS tokens,
Supabase, Angular Material (admin only) + CDK, ESLint + Prettier, Vitest.

## Hard rules

- **UI split:** custom components + Angular CDK on the public site; Angular Material ONLY in
  admin. Never put Material (its theme or `mat-*`) on the public surface. The Material theme is
  scoped to `.admin-shell, .cdk-overlay-container` in `src/app/styles/_material.scss`.
- **Language:** user-facing copy in Spanish; code, naming, comments, and docs in English. URL
  segments lowercase English.
- **Static hosting:** the app deploys static to Apache/SFTP — do NOT reintroduce
  `outputMode: server`, `ssr.entry`, or a Node server.
- **Prerender-safe code:** pages are prerendered at build time, so never touch `window`,
  `document`, or `localStorage` directly — guard with `isPlatformBrowser()` (see
  `core/storage/local-storage.service.ts`). Unguarded browser-API access breaks the build.
- **Secrets:** anon Supabase URL/key are public (`environment.ts`). The `service_role` key and
  deploy creds live only in `.env.local` (gitignored) — never commit or ship them to a bundle.
- **Versions:** `@angular/*` framework packages are pinned to exact `21.2.14` (a registry skew
  once broke peer resolution) — keep them aligned; bump together.

## Conventions

Standalone + signals + `inject()` + OnPush; functional router/guards; strict TS. Class names
have no `Component` suffix (`Home`, `AdminLayout`). Angular Material is imported per-component
via the `imports:` array (no shared barrel module). Reference styling via `var(--token)`;
component SCSS can `@use 'tokens' as t;`.

## Directory map

```
src/app/core/      # singletons: supabase, auth (+guards), cart, catalog, orders, reports,
                   #   settings, seo, overlay (toast/dialog), storage, media, config, format, errors
src/app/shared/    # ui/ (button, form-field, alert, card, spinner, file-upload) + validators/
src/app/layouts/   # public-layout (custom, auth-aware navbar), admin-layout (Material)
src/app/features/  # public/ (home, about, products, product-detail, cart, checkout,
                   #   order-confirmation, account, login, library, not-found) +
                   #   admin/ (dashboard, products, orders, settings, media; lazy)
src/app/styles/    # design tokens + global SCSS (+ _overlay.scss)
server/            # PHP media endpoints (list/upload/create-folder + Supabase admin gate)
supabase/          # config.toml, migrations/, functions/ (Deno + _shared/)
scripts/           # deploy.mjs, upload-endpoints.mjs (SFTP)
proxy.conf.mjs     # dev-server /media proxy
```

Building blocks (styled minimally, theme at handoff): `CartService` (dual-backend cart) + `formatMoney`,
`SeoService`, `ToastService` + `DialogService` (CDK, public-safe) + a global `ErrorHandler`,
`SupabaseStorageService`, `PresenceService`, `ConfigService`, `shared/validators`, the admin media
picker (PHP-backed), and the `/library` component gallery. The storefront navbar is auth-aware
(cart count, account/admin/login/logout), so the public bundle includes Supabase auth.

A generic **commerce data layer** also ships: catalog/cart/coupons/orders/shipping/reports schema +
RLS + RPCs (`place_order`, `validate_coupon`, …) in `supabase/migrations/0003–0008`, with typed
services under `core/{catalog,orders,reports,settings}` and a dual-backend `CartService`. These
services use the untyped `SupabaseService.db` handle until `npm run db:types` is run. A minimal
storefront + admin **reference UI** drives it (products, cart, checkout, order confirmation; admin
dashboard/products/orders) — customize per store (see the `stores` skill). NOTE: admin auth is
temporarily disabled for dev (`TODO(auth)` in `admin.routes.ts` + the navbar).

## Commands

`npm start` (4244) · `npm run build` (static) · `npm run lint` · `npm run format` ·
`npm run db:types | db:push | functions:deploy` · `npm run deploy:dev | deploy:prod` ·
`npm run endpoints:upload:dev | :prod` (PHP media endpoints)

## Skills (`.claude/skills/`)

- **database** — Supabase data layer: migrations, RLS + `is_admin()`, type regen, Edge Functions.
- **deploy** — static build + SFTP deploy, env tiers, `.htaccess` SPA fallback, PHP media endpoints.
- **theme** — design tokens, applying a brand handoff, fonts, admin Material theme, `/library`.
- **stores** — e-commerce data layer (catalog, cart, coupons, orders, shipping, reports) + services; storefront/admin UI per store.
- **commit-and-document** — wrap-up: refresh docs + clean, targeted commit.

> Optional Claude config templates live at `.mcp.json.example` and
> `.claude/settings.example.json` — copy them to `.mcp.json` / `.claude/settings.json` and set
> your Supabase `project_ref` to enable the Supabase MCP server.
