---
name: stores
description: Use when building storefront / e-commerce features on this template — products/catalog, the shopping cart, coupons, checkout / order placement (the place_order RPC), shipping methods, static pages, admin dashboards/reports, product images via the media picker, pricing / money formatting, or admin commerce CRUD. Reach for it whenever the task involves products, cart, coupons, prices, orders, or storefront commerce.
---

# stores

This template ships a complete, generic **commerce data layer** — schema + RLS + RPCs + typed
services. What's NOT here yet: the storefront pages, the checkout UI, and the admin CRUD screens.
You build the UI; the plumbing is done.

> **Untyped DB handle.** The commerce tables/RPCs aren't in `database.types.ts` yet, so the
> commerce services reach Supabase through `SupabaseService.db` (an untyped client) instead of
> `.client`. After you link a project and run `npm run db:types`, the generated `Database` covers
> every table/RPC — switch those call sites back to `.client` for full type-safety, or leave them.

## Schema (migrations 0003–0008)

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
- `catalog/shipping-methods.service.ts`, `catalog/static-pages.service.ts`,
  `settings/app-settings.service.ts` — list/get/CRUD (+ soft-delete/restore where applicable).
- `orders/orders.service.ts` — `OrdersService`: `placeOrder(input)`, `getMyOrders`/`getMyOrder`,
  `getGuestOrder`, admin `getAdminOrders`/`getStatusCounts`/`cancelOrder`/`updateStatus`.
- `reports/dashboard.service.ts`, `reports/customers.service.ts` — admin reporting RPC wrappers
  (graceful-degrade on error).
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

## What's left to build (UI passes)

1. **Storefront** under `features/public/`: product list/detail (`CatalogService.search` /
   `getBySlug`), a coupon field on the cart (`cart.applyCoupon`), a checkout form → `placeOrder`,
   and an order-confirmation page (`getGuestOrder` for guests). Wire the cart page's "Pagar
   (pendiente)" button; remove the demo "add sample" button.
2. **Admin** under `features/admin/` (Material is fine here): product/category/coupon/shipping/
   static-page CRUD (use the media picker for `image_url`), an orders queue (`getAdminOrders`,
   `updateStatus`, `cancelOrder`), and dashboard widgets (`DashboardService`, `CustomersService`).
3. **Order emails** (optional): an Edge Function fired on order-placed (pg_net + vault) — adapt
   `supabase/functions/example-notify` and the notify block in `0001_foundation.sql` (`database` skill).

## Conventions when extending

- New schema → a migration (see the `database` skill), then `npm run db:push` + `db:types`.
- Keep prices/stock authoritative in the DB; never trust client totals.
- Storefront reads only sellable rows (RLS handles it); admin reads go through the admin-all policy.
- Money: `core/format/money.ts` `formatMoney(amount, { currency, locale })` — set the defaults once.
- Apply your brand via the `theme` skill; verify components at `/library`.
