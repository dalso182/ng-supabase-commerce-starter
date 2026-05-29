// Generic e-commerce view-models + row shapes.
//
// HAND-WRITTEN plain interfaces mirroring supabase/migrations/0003–0008, so the
// commerce services compile before a DB is linked. The commerce services talk to
// Supabase through the untyped `SupabaseService.db` handle; once you run
// `npm run db:types` you can derive these from the generated Database instead.

import type { Json } from '../supabase/database.types';

export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'completed' | 'cancelled';
export type CouponType = 'percentage' | 'fixed_on_threshold';

export interface Product {
  id: string;
  category_id: string | null;
  slug: string;
  name: string;
  description: string | null;
  price: number;
  sale_price: number | null;
  stock: number;
  image_url: string | null;
  active: boolean;
  featured: boolean;
  created_at: string;
  updated_at: string;
}
export type ProductInsert = Partial<Product>;
export type ProductUpdate = Partial<Product>;

export interface Category {
  id: string;
  slug: string;
  name: string;
  active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}
export type CategoryInsert = Partial<Category>;

export interface Coupon {
  id: string;
  code: string;
  type: CouponType;
  discount_value: number;
  min_purchase_amount: number;
  expires_at: string | null;
  max_uses_per_user: number;
  is_active: boolean;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}
export type CouponInsert = Partial<Coupon>;
export type CouponUpdate = Partial<Coupon>;

export interface Order {
  id: string;
  user_id: string | null;
  status: OrderStatus;
  customer_email: string;
  customer_name: string | null;
  customer_phone: string | null;
  shipping_address: Json | null;
  shipping_method_id: string | null;
  shipping_method_name: string | null;
  shipping_amount: number;
  payment_method: string | null;
  subtotal: number;
  discount_amount: number;
  coupon_id: string | null;
  coupon_code: string | null;
  total: number;
  customer_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_slug: string | null;
  product_name: string;
  product_image_url: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
  created_at: string;
}

export interface ShippingMethod {
  id: string;
  name: string;
  description: string | null;
  price: number;
  sort_order: number;
  is_active: boolean;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}
export type ShippingMethodInsert = Partial<ShippingMethod>;

export interface StaticPage {
  id: string;
  slug: string;
  title: string;
  content: string | null;
  meta_description: string | null;
  is_published: boolean;
  sort_order: number;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}
export type StaticPageInsert = Partial<StaticPage>;

export interface AppSettings {
  id: boolean;
  maintenance_mode: boolean;
  maintenance_message: string | null;
  loyalty_enabled: boolean;
  loyalty_units_per_point: number;
  order_notification_recipients: string | null;
  store_name: string | null;
  contact_email: string | null;
  updated_at: string;
}
export type AppSettingsUpdate = Partial<AppSettings>;

export type LoyaltyTransactionKind = 'earn' | 'reversal' | 'adjust';

/** A loyalty ledger row (earn / reversal / adjust). */
export interface LoyaltyTransaction {
  id: string;
  user_id: string;
  order_id: string | null;
  amount: number;
  kind: LoyaltyTransactionKind;
  description: string | null;
  created_at: string;
}

/** A row from the admin_loyalty_report RPC (ledger + customer identity). */
export interface AdminLoyaltyRow extends LoyaltyTransaction {
  customer_name: string | null;
  customer_email: string | null;
  total_count: number;
}

/** A row from the admin_customers RPC (profile + aggregated order stats). */
export interface AdminCustomer {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  created_at: string;
  order_count: number;
  total_spent: number;
  last_order_at: string | null;
  total_count: number;
}

export interface ProductSearchParams {
  q?: string;
  categoryId?: string | null;
  onSaleOnly?: boolean;
  sort?: 'relevance' | 'price-asc' | 'price-desc' | 'recent';
  limit?: number;
  offset?: number;
}

/** A coupon hydrated onto the cart (from validate_coupon / get_my_applied_coupon). */
export interface AppliedCoupon {
  coupon_id: string;
  code: string;
  type: CouponType;
  discount_value: number;
  min_purchase_amount: number;
  expires_at: string | null;
}

/** Payload for the place_order RPC (mirrors its jsonb contract). */
export interface PlaceOrderInput {
  buyer: { email: string; name?: string; phone?: string; address?: Json };
  items: { product_id: string; quantity: number }[];
  shipping_method_id?: string | null;
  coupon_code?: string | null;
  payment_method?: string | null;
  notes?: string | null;
}

export type PlaceOrderResult =
  | { ok: true; order_id: string; total: number }
  | { ok: false; error: string };
