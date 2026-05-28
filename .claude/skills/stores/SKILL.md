---
name: stores
description: Use when building storefront / e-commerce features on this starter — a products/catalog table + service, the shopping cart, checkout / order placement (a place_order RPC), product images via the media picker, pricing / money formatting, or admin product CRUD. Reach for it whenever the task involves products, cart, prices, orders, or storefront commerce.
---

# stores

This starter is a brand-free base for building stores. It ships the reusable commerce plumbing;
you add the catalog + checkout per store. Already here:

- **Cart** — `core/cart/cart.service.ts` (`CartService`): signal state, localStorage-persisted,
  anonymous-friendly (no Supabase coupling). API: `add(item, qty?)`, `setQuantity(id, qty)`,
  `remove(id)`, `clear()`, `openCart/closeCart/toggleCart`; signals `items`, `itemCount`,
  `subtotal`, `isEmpty`, `open`. `CartItem = { id, name, price, quantity, imageUrl?, meta? }`.
- **Cart page** — `features/public/cart/` at `/cart` (has a demo "add sample" button — remove it
  once a real catalog feeds the cart).
- **Auth** — `AuthService` + `adminGuard` / `customerGuard` + `ProfilesService`. The navbar is
  auth-aware (cart count; Cuenta / Admin / Salir vs Iniciar sesión); `/account` uses `customerGuard`.
- **Money** — `core/format/money.ts` `formatMoney(amount, { currency, locale })`. Prices are major
  units (e.g. 9.99) — be consistent (or store integer cents and divide before formatting).
- **Media** — the admin media picker (`features/admin/media/`) + PHP endpoints (`server/`) for
  product images; store the picked relative `/media/...` URL on the product.

## 1. Catalog (products)

Add a migration (see the `database` skill), e.g. `supabase/migrations/0003_products.sql`:

```sql
create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  price numeric(12,2) not null,   -- major units (or integer cents — pick one)
  image_url text,                 -- relative /media/... path from the media picker
  stock integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.products enable row level security;
create policy products_public_read on public.products
  for select to anon, authenticated using (active = true);
create policy products_admin_all on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.tg_set_updated_at();
```

`npm run db:push` then `npm run db:types` (the `products` row type flows into the typed client).
Add a `CatalogService` in `core/catalog/`:

```ts
@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly supabase = inject(SupabaseService);
  async list() {
    const { data, error } = await this.supabase.client
      .from('products').select('*').eq('active', true).order('name');
    if (error) throw error;
    return data;
  }
  async bySlug(slug: string) {
    const { data, error } = await this.supabase.client
      .from('products').select('*').eq('slug', slug).maybeSingle();
    if (error) throw error;
    return data;
  }
}
```

Build product list/detail pages under `features/public/`; "add to cart" calls
`cart.add({ id: p.id, name: p.name, price: p.price, imageUrl: p.image_url })`.

## 2. Checkout (orders)

Do checkout in ONE transactional Postgres function so stock can't oversell and prices can't be
spoofed. Migration sketch:

```sql
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  email text not null,
  total numeric(12,2) not null,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);
create table public.order_items (
  order_id uuid references public.orders(id) on delete cascade,
  product_id uuid references public.products(id),
  name text not null, unit_price numeric(12,2) not null, quantity int not null
);
-- RLS: buyers read their own orders (user_id = auth.uid()); admins read all (is_admin()).

create or replace function public.place_order(p_email text, p_items jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_order uuid; v_total numeric(12,2) := 0; v_item jsonb; v_price numeric; v_stock int;
begin
  insert into public.orders (user_id, email, total) values (auth.uid(), p_email, 0)
    returning id into v_order;
  for v_item in select * from jsonb_array_elements(p_items) loop
    select price, stock into v_price, v_stock from public.products
      where id = (v_item->>'product_id')::uuid for update;          -- lock the row
    if v_stock is null or v_stock < (v_item->>'quantity')::int then
      raise exception 'OUT_OF_STOCK';
    end if;
    update public.products set stock = stock - (v_item->>'quantity')::int
      where id = (v_item->>'product_id')::uuid;
    insert into public.order_items (order_id, product_id, name, unit_price, quantity)
      select v_order, id, name, price, (v_item->>'quantity')::int
      from public.products where id = (v_item->>'product_id')::uuid;
    v_total := v_total + v_price * (v_item->>'quantity')::int;
  end loop;
  update public.orders set total = v_total where id = v_order;
  return v_order;
end; $$;
```

Client `CheckoutService`:

```ts
async placeOrder(email: string, items: CartItem[]): Promise<string> {
  const payload = items.map((i) => ({ product_id: i.id, quantity: i.quantity }));
  const { data, error } = await this.supabase.client
    .rpc('place_order', { p_email: email, p_items: payload });
  if (error) throw error;          // map 'OUT_OF_STOCK' to a friendly toast
  return data as string;           // new order id
}
```

Wire the cart page's "Pagar (pendiente)" button to it; on success `cart.clear()` and route to a
confirmation page. **The DB recomputes prices/totals — the client total is display-only.**

## 3. Order notifications (optional)

Email on order-placed via an Edge Function fired by a trigger (pg_net + vault) — adapt
`supabase/functions/example-notify` and the commented notify block in `0001_foundation.sql`
(`database` skill).

## 4. Admin product CRUD

Build admin screens under `features/admin/` (Material is fine there; it's the admin surface).
Use the media picker (`MediaPickerDialog` — the dashboard's "Seleccionar imagen" button shows how)
to attach `image_url`s. `/admin` is already `adminGuard`'d.

## 5. Cart that follows the user (optional)

The cart is local by default. To persist per user, add a `cart_items` table and, in `CartService`,
sync `items()` to it on `AuthService.currentUser()` change (an `effect`), merging the anonymous
cart into the DB cart on sign-in and keeping localStorage as the signed-out fallback.

## Launch-a-store checklist

1. README "Supabase setup checklist" — link, `db:push`, `db:types`, grant admin role.
2. Add the `products` migration + `CatalogService`; `db:push` + `db:types`.
3. Build product list/detail pages; wire `cart.add(...)`.
4. Add `orders` + `place_order` migration + `CheckoutService`; wire the cart "Pagar" button.
5. Build admin product CRUD (media picker for images).
6. Set `formatMoney` defaults (currency/locale); remove the cart demo button.
7. Apply your brand (`theme` skill + verify at `/library`).
