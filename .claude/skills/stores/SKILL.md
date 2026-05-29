---
name: stores
description: Use when building storefront / e-commerce features on this template — products/catalog, the shopping cart, coupons, checkout / order placement (the place_order RPC), shipping methods, static pages, admin dashboards/reports, product images via the media picker, pricing / money formatting, or admin commerce CRUD. Reach for it whenever the task involves products, cart, coupons, prices, orders, or storefront commerce.
---

# stores

This template ships a complete, generic **commerce data layer** (schema + RLS + RPCs + typed
services) **plus a minimal, brand-free reference UI** that drives it end-to-end. Treat the UI as a
starting point — customize/extend it per store, then theme it (`theme` skill).

> **Untyped DB handle.** The commerce tables/RPCs aren't in `database.types.ts` yet, so the
> commerce services reach Supabase through `SupabaseService.db` (an untyped client) instead of
> `.client`. After you link a project and run `npm run db:types`, the generated `Database` covers
> every table/RPC — switch those call sites back to `.client` for full type-safety, or leave them.

## Schema (migrations 0003–0010)

Applied with `npm run db:push`. Every table has RLS; catalog-ish tables soft-delete via
`deleted_at`; money is `numeric(12,2)` major units; storefront views are `security_invoker = on`.

| Migration         | Tables                                                   | RPCs                                                                        |
| ----------------- | -------------------------------------------------------- | --------------------------------------------------------------------------- |
| `0003_catalog`    | `categories`, `products` (+ `products_search` view)      | `search_products(q, category, on_sale_only, sort, limit_n, offset_n)`       |
| `0004_cart`       | `cart_items` (PK user+product), `carts` (applied coupon) | —                                                                           |
| `0005_coupons`    | `coupons`, `coupon_redemptions`                          | `validate_coupon(code, subtotal)`, `calculate_coupon_discount`, `get_my_applied_coupon()` |
| `0006_store_config` | `shipping_methods`, `app_settings` (singleton), `static_pages` | —                                                                     |
| `0007_orders`     | `orders`, `order_items`                                  | `place_order(p_input jsonb)`, `cancel_order(id)`, `get_guest_order(id, email)` |
| `0008_admin_reports` | —                                                     | `admin_dashboard_stats()`, `admin_customers(search, limit, offset)`         |
| `0009_store_settings` | `app_settings` columns added: `store_name`, `contact_email`, `order_notification_recipients` | — |
| `0010_loyalty`    | `loyalty_transactions` (ledger)                          | `my_loyalty_balance()`, `admin_loyalty_report(search, limit, offset)`, `award_or_reverse_loyalty_points` trigger on orders |

RLS shape: **public-read** sellable/published rows (products gated to `active AND stock>0 AND
price>0`) + **admin-all** (`is_admin()`). Orders/cart are **self-only**; coupons are admin-only
(customers reach them through the RPCs). Order rows **snapshot** product/coupon/shipping data so
history survives later edits. Guest checkout works (nullable `user_id` + `customer_email`).

## Services (`src/app/core/`)

- `catalog/products.service.ts` — `CatalogService`: `search(params)` (storefront, RLS-scoped via
  `search_products`), `getBySlug`/`get`, admin `listAdmin`/`create`/`update`/`setActive`/
  `setFeatured`/`slugInUse`.
- `catalog/categories.service.ts` — `list(activeOnly?)`, `create`, `update`, `setActive`.
- `catalog/coupons.service.ts` (+ `coupon-errors.ts`) — admin CRUD, soft-delete/restore,
  `existsByCode`; `couponErrorMessage(code, gap?)` maps `validate_coupon` errors to Spanish copy.
- `catalog/shipping-methods.service.ts`, `catalog/static-pages.service.ts` — list/get/CRUD
  (+ soft-delete/restore).
- `settings/app-settings.service.ts` — `get()` (fresh read), `load(maxAgeMs)` (TTL-cached),
  `getMaintenance()` (flagged for the maintenance guard), `update(patch)`. Fields: maintenance mode
  + message, loyalty config, store identity, order-notify emails.
- `orders/orders.service.ts` — `OrdersService`: `placeOrder(input)`, `getMyOrders`/`getMyOrder`,
  `getGuestOrder`, admin `getAdminOrders`/`getStatusCounts`/`cancelOrder`/`updateStatus`.
- `reports/dashboard.service.ts`, `reports/customers.service.ts`, `reports/loyalty-report.service.ts`
  — admin reporting RPC wrappers (graceful-degrade on error).
- `loyalty/loyalty.service.ts` — `getMyBalance()`, `getMyHistory(limit)` (customer-facing reads,
  RLS-scoped). Points are earned/reversed automatically by the DB trigger on order status changes.
- **`core/cart/cart.service.ts`** — `CartService`, now **dual-backend**: anonymous cart in
  localStorage; on sign-in it merges into `cart_items` + hydrates from the DB (an `effect` on
  `AuthService.currentUser()`), browser-guarded for SSR. Adds `applyCoupon(code)` / `removeCoupon()`
  (via `validate_coupon` + `carts`) and `discount`/`total` computed signals on top of the existing
  `items`/`itemCount`/`subtotal`. The view API is unchanged for components.

Types: view-models + row shapes in `core/catalog/commerce.types.ts` (`Product`, `Order`, `Coupon`,
`PlaceOrderInput`, `PlaceOrderResult`, `AppliedCoupon`, `OrderStatus`, …).

## `place_order` (the checkout RPC)

Input: `PlaceOrderInput` — `{ buyer:{email,name?,phone?,address?}, items:[{product_id,quantity}],
shipping_method_id?, coupon_code?, payment_method?, notes? }`. Returns
`{ ok:true, order_id, total } | { ok:false, error }`.

It is `SECURITY DEFINER` and atomic: validates buyer/shipping, **locks each product `FOR UPDATE`
in ascending id order** (deadlock-safe), verifies active + priced + in-stock, snapshots line items,
decrements stock, validates + caps the coupon (per-user redemption cap), records the redemption,
recomputes `subtotal/discount/total` **server-side** (client amounts are display-only), clears the
signed-in user's server cart, and rolls everything back on any error. Call it from
`OrdersService.placeOrder`; on `ok` route to a confirmation page and `cart.clear()`.

## Reference UI (shipped)

**Storefront** (`features/public/`, all lazy + client-rendered): `products/` (filterable grid →
`CatalogService.search`), `product-detail/` (`/products/:slug` → `getBySlug`), `cart/` (coupon field
via `cart.applyCoupon` + discount/total), `checkout/` (buyer + shipping form → `placeOrder`),
`order-confirmation/` (`/order/:id`; total from router state, `getMyOrder` signed-in or
`getGuestOrder` for guests). The navbar has a "Productos" link.

**Admin** (`features/admin/`, Material): `dashboard/` (stat cards from `DashboardService`),
`products/` (MatTable list + active/featured toggles + a `product-editor-dialog` reusing the media
picker for `image_url`), `orders/` (status-filter queue → `updateStatus` / `cancelOrder`),
`loyalty/` (read-only ledger search/pagination), `settings/` (store identity, maintenance mode +
message, loyalty enabled + earn-rate, order-notify emails). Maintenance is enforced: a
`maintenanceGuard` redirects non-admin visitors to a `/maintenance` splash if the flag is on;
admins always bypass.

> **Dev shortcut — revert before shipping.** `admin.routes.ts` currently has **no `adminGuard`** and
> the navbar shows the Admin link to everyone (both marked `TODO(auth)`). The data layer is still
> protected (admin RPCs/RLS require `is_admin()`), so a non-admin who reaches `/admin` just sees
> empty/errored data. Restore the guard + the `isAdmin()` nav gate for production.

## Rewards (generic awarding; spending is store-specific)

Points are earned when a signed-in customer's order transitions to `paid` (amount = `floor(subtotal
- discount) / earn_rate`, configurable). A SECURITY DEFINER trigger on the `orders` table manages
the ledger (`loyalty_transactions`) atomically, with idempotency guards (no duplicate earns/reversals).
Guests and closed orders are skipped. An admin can view the full ledger in `/admin/loyalty`.

**Store-specific** (not here): spending points (redemptions, discounts, a "use points" button), a
customer balance display, any gamification/tiers.

## Still to build (the "full" pass)
Admin CRUD for categories / coupons / shipping / static-pages, account order history, dashboard
charts, payment integration, customer-facing rewards balance + redemption UI, and **order emails**
— an Edge Function fired on order-placed (adapt `supabase/functions/example-notify` + the notify
block in `0001_foundation.sql`; see the `database` skill).

## Conventions when extending

- New schema → a migration (see the `database` skill), then `npm run db:push` + `db:types`.
- Keep prices/stock authoritative in the DB; never trust client totals.
- Storefront reads only sellable rows (RLS handles it); admin reads go through the admin-all policy.
- Money: `core/format/money.ts` `formatMoney(amount, { currency, locale })` — set the defaults once.
- Apply your brand via the `theme` skill; verify components at `/library`.
