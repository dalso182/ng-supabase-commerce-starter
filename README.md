# Angular Starter

A generic, reusable Angular starter to copy into new projects. It ships with a public/admin
layout split, **static (SSG) output** (SEO-friendly and cheap to host on shared hosting), a
neutral design-token system, a typed Supabase client with auth + guards, ready-to-use UX
building blocks (SEO, toasts, dialogs, storage, media manager), and an SFTP deploy — all
brand-free and ready to fill in per project.

> The npm package is named `rivendel` (this template's name). See
> [Use as a template](#use-as-a-template) for the per-project rename checklist.

## Tech stack

- **Angular 21.2** — standalone, signals, new control flow, `inject()`, `OnPush`, **zoneless**,
  strict TypeScript.
- **Static output** (`outputMode: static`) — prerendering for SEO, no Node server at runtime.
- **SCSS** with a neutral design-token system (no web fonts).
- **Supabase** (Postgres + Auth + Storage) via `@supabase/supabase-js`.
- **Angular CDK** for public-site behavior + overlays (toasts/dialogs); **Angular Material** for
  the admin panel only.
- **ESLint + Prettier**; **Vitest**.
- **SFTP deploy** to shared hosting (e.g. SiteGround), plus PHP media endpoints.

## Conventions

- **User-facing copy is Spanish**; code, file/class naming, comments, and docs are **English**.
  URL path segments are lowercase English.
- Standalone components, signals, `inject()`, `OnPush`, functional router/guards. Class names
  have no `Component` suffix (`Home`, `AdminLayout`).
- **No Angular Material on the public site** — custom components + CDK only. Material is admin-only.

## Prerequisites

- **Node.js** `^20.19 || ^22.12 || ^24`, **npm**.
- Supabase CLI is invoked via `npx` (no global install needed).

## Getting started

```bash
npm install
```

Add your Supabase credentials to `src/environments/environment*.ts` (the anon key is public),
then:

```bash
npm start            # → http://localhost:4244/
```

## npm scripts

| Script                                   | What it does                                              |
| ---------------------------------------- | --------------------------------------------------------- |
| `npm start`                              | Dev server with HMR on **port 4244**                      |
| `npm run build`                          | Production **static** build → `dist/rivendel/browser`     |
| `npm run build:dev` / `:prod`            | Static build (development / production configuration)     |
| `npm test`                               | Unit tests (Vitest via the Angular test builder)          |
| `npm run lint` / `npm run format`        | ESLint / Prettier                                         |
| `npm run deploy:dev` / `:prod`           | Build + SFTP upload of the static site                    |
| `npm run db:push` / `db:types`           | Apply migrations / regenerate `database.types.ts`         |
| `npm run functions:deploy`               | Deploy `supabase/functions/`                              |
| `npm run endpoints:upload:dev` / `:prod` | SFTP the PHP media endpoints (`server/*.php`) to the host |

## Project structure

```
src/app/
  core/
    auth/        # auth.service.ts, admin.guard.ts, customer.guard.ts, profiles.service.ts
    supabase/    # supabase.service.ts (typed client + untyped `db` handle), database.types.ts
    catalog/     # products / categories / coupons / shipping / static-pages services + commerce.types.ts
    cart/        # cart.service.ts (dual-backend: localStorage + Supabase cart_items, coupons)
    orders/      # orders.service.ts (place_order checkout, order history, admin queue)
    reports/     # dashboard.service.ts + customers.service.ts (admin reporting RPCs)
    settings/    # app-settings.service.ts (singleton site settings)
    storage/     # local-storage.service.ts (SSR-safe), supabase-storage.service.ts (uploads)
    seo/         # seo.service.ts (title/meta/canonical/OG per route)
    overlay/     # toast.service.ts + dialog.service.ts (CDK; public-safe)
    media/       # media-browser.service.ts (client for the PHP media endpoints)
    config/      # config.service.ts (typed env / boot hook)
    format/      # money.ts (formatMoney)
    errors/      # global-error-handler.ts
  shared/
    ui/          # button, form-field, alert, card, spinner, file-upload
    validators/  # generic validators + error-message map
  layouts/       # public-layout (custom, auth-aware navbar), admin-layout (Material)
  features/
    public/      # home, about, products, product-detail, cart, checkout, order-confirmation,
                 #   account, login, library (gallery), not-found
    admin/       # dashboard, products (+ editor dialog), orders, settings, media/ (lazy)
  styles/        # design tokens + global SCSS
  app.routes.server.ts   # prerender / client render modes
server/          # PHP media endpoints (list/upload/create-folder + admin gate)
supabase/        # config.toml, migrations/ (0001 foundation + 0003–0008 commerce), functions/
scripts/         # deploy.mjs, upload-endpoints.mjs (SFTP)
proxy.conf.mjs   # dev-server /media proxy
.claude/skills/  # database, deploy, theme, stores, commit-and-document
```

## Routing & rendering

- **Public** routes render inside `PublicLayout` — an **auth-aware navbar** (cart count;
  Cuenta/Admin/Salir when signed in, Iniciar sesión when out): `/` (Inicio), `/about` (Acerca de),
  `/cart` (Carrito), `/account` (Mi cuenta, `customerGuard`), `/login` (lazy),
  `/library` (component gallery, lazy, not in nav), `**` 404.
- **Admin** is lazy-loaded under `/admin` behind `adminGuard`: `/admin` (Panel),
  `/admin/settings` (Configuración). Unauthenticated visitors are redirected to `/login`.
- Render strategy is in `src/app/app.routes.server.ts`: static pages are **prerendered**, the
  admin area and wildcard are **client-rendered**. The SPA fallback for client routes is served
  by the `.htaccess` the deploy writes.

## Reusable building blocks

Wired and ready (styled minimally — theme them at design handoff):

- **SEO** — `SeoService` sets per-route title/description/canonical/OpenGraph (works in prerender).
- **Overlays** — `ToastService` (notifications) + `DialogService` (modals) on the CDK overlay
  (no Material, so they work on the public site); a global `ErrorHandler` surfaces a toast.
- **UI primitives** — `shared/ui/`: button, form-field, alert, card, spinner, file-upload. View
  them all at **`/library`** — the component gallery and styling canvas.
- **Storage** — `SupabaseStorageService` (upload / remove / signed URLs) for Supabase buckets.
- **Media manager** — an admin media browser/uploader backed by the PHP endpoints in `server/`
  (browse folders, upload, create folders) for self-hosted media on Apache hosting. The admin
  dashboard has a demo "Seleccionar imagen" button.
- **Realtime** — `PresenceService` (a "who's online" example over Supabase Channels).
- **Commerce** — a complete generic **data layer**: catalog/cart/coupons/orders/shipping schema +
  RLS + RPCs (`place_order`, `validate_coupon`, …) and typed services (`CatalogService`,
  `OrdersService`, dual-backend `CartService`, admin reporting), plus `formatMoney` — and a minimal
  storefront + admin **reference UI** on top (products, cart, checkout, confirmation; admin
  dashboard/products/orders). Customize per store; see the **`stores`** skill.
- **Config / forms** — `ConfigService` (+ app-initializer hook) and `shared/validators/`.

## Supabase

- One typed client via `src/app/core/supabase/supabase.service.ts` — inject `SupabaseService`.
- `AuthService` (signal-based: `currentUser`/`isSignedIn`/`isAdmin`; email/password, Google,
  magic-link, reset) + `adminGuard`/`customerGuard` + `ProfilesService`. `isAdmin` reads
  `app_metadata.role` — set that claim server-side; RLS enforces real authorization.
- `migrations/0001_foundation.sql` ships reusable primitives: `is_admin()`,
  `tg_set_updated_at()`, a `profiles` table auto-created on signup, and RLS templates.
- Edge Functions live in `supabase/functions/` with shared helpers in `_shared/`.
- Workflow: `npx supabase link --project-ref <ref>`, then `npm run db:push` / `db:types` /
  `functions:deploy`. Local stack: `npx supabase start`.
- The anon key is public; the `service_role` key and deploy creds live only in `.env.local`.

## Supabase setup checklist

Get the app talking to a real Supabase project:

- [ ] **Create a project** at [supabase.com](https://supabase.com); note the **project ref**.
- [ ] **Add the public keys** — Project Settings → API → copy the **Project URL** and **anon**
      key into `src/environments/environment.ts` (prod) and `environment.development.ts` (dev).
      These are browser-safe.
- [ ] **Link the CLI**: `npx supabase link --project-ref <ref>`.
- [ ] **Apply the schema**: `npm run db:push` — `0001` foundation (`profiles`, `is_admin()`, RLS,
      triggers) + `0003–0008` commerce (catalog, cart, coupons, orders, shipping, reports).
- [ ] **Regenerate types**: `npm run db:types` → `src/app/core/supabase/database.types.ts`. This
      covers the commerce tables/RPCs, so the commerce services can switch from the untyped
      `SupabaseService.db` handle back to `.client` for full type-safety.
- [ ] **Configure Auth** — Authentication → URL Configuration: set the **Site URL** (and add
      `http://localhost:4244` for local dev). Enable the **Email** provider; for **Google**, add
      OAuth credentials under Providers.
- [ ] **Make yourself an admin** — in the SQL editor (replace the email), then sign out/in so the
      JWT refreshes (`adminGuard` reads `app_metadata.role`):
  ```sql
  update auth.users
    set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}'
    where email = 'you@example.com';
  ```
- [ ] **Edge Functions (optional)** — set secrets (`npx supabase secrets set …`), then
      `npm run functions:deploy`.
- [ ] **Media endpoints (optional)** — set `SUPABASE_URL` / `SUPABASE_ANON_KEY` in
      `server/auth-config.php`, then `npm run endpoints:upload:dev|prod` to install them in your
      host's media folder. The admin media picker reads `environment.media.endpoint`.
- [ ] **Script / deploy secrets** — copy `.env.local.example` → `.env.local` and fill
      `SUPABASE_DEV_SERVICE_ROLE_KEY` (offline scripts only — **never** ship to a browser bundle)
      and your SFTP deploy credentials. `.env.local` is gitignored.
- [ ] **Run it**: `npm install` → `npm start` → open `http://localhost:4244/`, then `/login`.

> Local-only alternative: `npx supabase start` runs the whole stack in Docker — use the URL +
> anon key it prints in `environment.development.ts`, and `npx supabase db reset` to rebuild from
> migrations.

## Styling / design tokens

Neutral placeholder tokens in `src/app/styles/_design-tokens.scss` (`var(--token)`) — a full
contract: color, typography scale, spacing, radius, elevation, z-index, motion. No web fonts by
default. Angular Material's theme is **scoped to the admin surface only**
(`.admin-shell, .cdk-overlay-container`) so it never leaks into the storefront. Applying a brand
is mostly replacing token values; verify everything at **`/library`**. See the `theme` skill.

## Deploying

Static build uploaded via SFTP to Apache shared hosting. Copy `.env.local.example` →
`.env.local`, fill in host/user/remote-dir (+ password or SSH key), then `npm run deploy:dev` /
`deploy:prod`. Apache config (SPA fallback + caching + security headers) is the committed
`public/.htaccess`, bundled into every build automatically. The PHP media endpoints go
to the host's media folder separately via `npm run endpoints:upload:dev|prod`; on localhost,
`proxy.conf.mjs` forwards `/media` to your host (set `MEDIA_PROXY_TARGET`). See the `deploy` skill.

## Claude Code

`.claude/skills/` holds on-demand skills (`database`, `deploy`, `theme`, `stores`,
`commit-and-document`); `CLAUDE.md` is the slim always-on index. To enable the Supabase MCP
server, copy `.mcp.json.example` → `.mcp.json` and `.claude/settings.example.json` →
`.claude/settings.json`, then set your `project_ref`.

## Building a store

This base ships the full commerce **data layer** — catalog, cart, coupons, orders, shipping, and
admin-reporting schema + RLS + RPCs (`place_order`, `validate_coupon`, …) with typed services and a
dual-backend `CartService` — **plus a minimal reference UI** (storefront product list/detail, cart
with coupons, checkout, order confirmation; admin dashboard, product CRUD, and an orders queue).
Customize and extend it per store. The **`stores`** skill maps every table, RPC, service, and the
shipped UI, and lists what's deferred (category/coupon/shipping admin, order emails, payments).

## Use as a template

Rename from `rivendel` for a new project:

1. `package.json` — `name`.
2. `angular.json` — project key (`projects.rivendel`) and its `buildTarget` references.
3. `scripts/deploy.mjs` — the `dist/rivendel/browser` build-output path.
4. `supabase/config.toml` — `project_id`.
5. `src/index.html` `<title>` + `SeoService`'s `SITE_NAME`, and the public-layout wordmark/footer.
6. `.mcp.json` and `server/auth-config.php` — Supabase `project_ref` / URL + anon key.

Then fill in: Supabase credentials, design tokens, and the admin role claim.

## What's next

1. Add real Supabase URL + anon key to the environment files.
2. `supabase link`, `npm run db:push`, then `npm run db:types`.
3. Grant yourself the admin role: set `app_metadata.role = 'admin'` on your user.
4. Apply your brand to the design tokens (verify at `/library`) and build out the feature pages.
