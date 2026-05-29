import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, effect, inject, signal } from '@angular/core';

import { AuthService } from '../auth/auth.service';
import type { AppliedCoupon, CouponType } from '../catalog/commerce.types';
import { LocalStorageService } from '../storage/local-storage.service';
import { SupabaseService } from '../supabase/supabase.service';

export interface CartItem {
  /** Stable unique id for the line — the product id. */
  readonly id: string;
  readonly name: string;
  /** Unit price in major units (sale price when on sale). */
  readonly price: number;
  readonly quantity: number;
  readonly imageUrl?: string;
  readonly meta?: Record<string, unknown>;
}

const STORAGE_KEY = 'cart:v1';

interface ValidateCouponResponse {
  ok: boolean;
  error?: string;
  gap?: number;
  coupon_id?: string;
  code?: string;
  type?: CouponType;
  discount_value?: number;
  min_purchase_amount?: number;
  expires_at?: string | null;
}

/**
 * Dual-backend shopping cart.
 *
 * - **Anonymous** → items live in `localStorage`.
 * - **Signed in** → items live in the Supabase `cart_items` table; the applied
 *   coupon lives in `carts`. On sign-in the anonymous cart is merged into the DB
 *   and localStorage is cleared. SSR-safe: all backend work is browser-only.
 *
 * The view (`items`, `itemCount`, `subtotal`, `discount`, `total`) is identical
 * for both backends, so components don't care which is active.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly storage = inject(LocalStorageService);
  private readonly supabase = inject(SupabaseService);
  private readonly auth = inject(AuthService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly _items = signal<CartItem[]>([]);
  private readonly _appliedCoupon = signal<AppliedCoupon | null>(null);
  private readonly _open = signal(false);

  readonly items = this._items.asReadonly();
  readonly appliedCoupon = this._appliedCoupon.asReadonly();
  readonly open = this._open.asReadonly();
  readonly itemCount = computed(() => this._items().reduce((n, i) => n + i.quantity, 0));
  readonly subtotal = computed(() => this._items().reduce((s, i) => s + i.price * i.quantity, 0));
  readonly isEmpty = computed(() => this._items().length === 0);

  /** Client-side discount preview (mirrors calculate_coupon_discount; the server
   *  recomputes authoritatively at checkout). */
  readonly discount = computed(() => {
    const c = this._appliedCoupon();
    const sub = this.subtotal();
    if (!c || sub < c.min_purchase_amount) return 0;
    const raw =
      c.type === 'percentage'
        ? Math.round((sub * c.discount_value) / 100 + Number.EPSILON)
        : c.discount_value;
    return Math.min(raw, sub);
  });
  readonly total = computed(() => Math.max(0, this.subtotal() - this.discount()));

  constructor() {
    this._items.set(this.loadLocal());
    if (this.isBrowser) {
      // React to sign-in / sign-out: merge → hydrate, or fall back to localStorage.
      effect(() => {
        const user = this.auth.currentUser();
        void this.onAuthChange(user === undefined ? undefined : (user?.id ?? null));
      });
    }
  }

  add(item: Omit<CartItem, 'quantity'>, quantity = 1): void {
    let resulting = quantity;
    this._items.update((items) => {
      const existing = items.find((i) => i.id === item.id);
      if (existing) {
        resulting = existing.quantity + quantity;
        return items.map((i) => (i.id === item.id ? { ...i, quantity: resulting } : i));
      }
      return [...items, { ...item, quantity }];
    });
    this.syncLine(item.id, resulting);
  }

  setQuantity(id: string, quantity: number): void {
    if (quantity <= 0) {
      this.remove(id);
      return;
    }
    this._items.update((items) => items.map((i) => (i.id === id ? { ...i, quantity } : i)));
    this.syncLine(id, quantity);
  }

  remove(id: string): void {
    this._items.update((items) => items.filter((i) => i.id !== id));
    this.syncLine(id, 0);
  }

  clear(): void {
    this._items.set([]);
    this._appliedCoupon.set(null);
    const uid = this.uid();
    if (uid) {
      void this.run(async () => {
        await this.supabase.db.from('cart_items').delete().eq('user_id', uid);
        await this.supabase.db.from('carts').update({ coupon_id: null }).eq('user_id', uid);
      });
    } else {
      this.persistLocal();
    }
  }

  openCart(): void {
    this._open.set(true);
  }
  closeCart(): void {
    this._open.set(false);
  }
  toggleCart(): void {
    this._open.update((o) => !o);
  }

  /** Validate + apply a coupon code (the server is the source of truth). */
  async applyCoupon(code: string): Promise<{ error?: string; gap?: number }> {
    const { data, error } = await this.supabase.db.rpc('validate_coupon', {
      p_code: code,
      p_subtotal: this.subtotal(),
    });
    if (error) return { error: error.message };
    const res = data as unknown as ValidateCouponResponse | null;
    if (!res || !res.ok) return { error: res?.error ?? 'INVALID', gap: res?.gap };
    this._appliedCoupon.set({
      coupon_id: res.coupon_id ?? '',
      code: res.code ?? code,
      type: res.type ?? 'percentage',
      discount_value: res.discount_value ?? 0,
      min_purchase_amount: res.min_purchase_amount ?? 0,
      expires_at: res.expires_at ?? null,
    });
    const uid = this.uid();
    if (uid) {
      void this.run(() =>
        this.supabase.db
          .from('carts')
          .upsert({ user_id: uid, coupon_id: res.coupon_id ?? null }, { onConflict: 'user_id' }),
      );
    }
    return {};
  }

  removeCoupon(): void {
    this._appliedCoupon.set(null);
    const uid = this.uid();
    if (uid) {
      void this.run(() =>
        this.supabase.db.from('carts').update({ coupon_id: null }).eq('user_id', uid),
      );
    }
  }

  // ── internals ────────────────────────────────────────────────────────────
  private uid(): string | undefined {
    return this.auth.currentUser()?.id;
  }

  private syncLine(productId: string, quantity: number): void {
    const uid = this.uid();
    if (!uid) {
      this.persistLocal();
      return;
    }
    void this.run(async () => {
      if (quantity <= 0) {
        await this.supabase.db
          .from('cart_items')
          .delete()
          .eq('user_id', uid)
          .eq('product_id', productId);
      } else {
        await this.supabase.db
          .from('cart_items')
          .upsert(
            { user_id: uid, product_id: productId, quantity },
            { onConflict: 'user_id,product_id' },
          );
      }
    });
  }

  private persistLocal(): void {
    this.storage.set(STORAGE_KEY, JSON.stringify(this._items()));
  }

  private loadLocal(): CartItem[] {
    const raw = this.storage.get(STORAGE_KEY);
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
    } catch {
      return [];
    }
  }

  private async onAuthChange(userId: string | null | undefined): Promise<void> {
    if (userId === undefined) return; // session still resolving
    if (userId === null) {
      this._items.set(this.loadLocal()); // signed out → localStorage view
      this._appliedCoupon.set(null);
      return;
    }
    await this.mergeLocalIntoDb(userId);
    await this.hydrateFromDb(userId);
  }

  private async mergeLocalIntoDb(userId: string): Promise<void> {
    const local = this.loadLocal();
    if (local.length === 0) return;
    await this.run(async () => {
      for (const item of local) {
        const { data: existing } = await this.supabase.db
          .from('cart_items')
          .select('quantity')
          .eq('user_id', userId)
          .eq('product_id', item.id)
          .maybeSingle();
        const quantity = (existing?.quantity ?? 0) + item.quantity;
        await this.supabase.db
          .from('cart_items')
          .upsert(
            { user_id: userId, product_id: item.id, quantity },
            { onConflict: 'user_id,product_id' },
          );
      }
      this.storage.remove(STORAGE_KEY);
    });
  }

  private async hydrateFromDb(userId: string): Promise<void> {
    await this.run(async () => {
      const { data: rows } = await this.supabase.db
        .from('cart_items')
        .select('product_id, quantity')
        .eq('user_id', userId);
      const lines = rows ?? [];
      if (lines.length === 0) {
        this._items.set([]);
      } else {
        const ids = lines.map((r) => r.product_id);
        const { data: products } = await this.supabase.db
          .from('products')
          .select('*')
          .in('id', ids);
        const byId = new Map((products ?? []).map((p) => [p.id, p]));
        this._items.set(
          lines.flatMap((r) => {
            const p = byId.get(r.product_id);
            if (!p) return [];
            return [
              {
                id: p.id,
                name: p.name,
                price: p.sale_price ?? p.price,
                quantity: r.quantity,
                imageUrl: p.image_url ?? undefined,
              },
            ];
          }),
        );
      }
      const { data: coupon } = await this.supabase.db.rpc('get_my_applied_coupon', {});
      this._appliedCoupon.set(coupon ? (coupon as unknown as AppliedCoupon) : null);
    });
  }

  /** Run a best-effort backend op; log (don't throw) on failure. */
  private async run(op: () => PromiseLike<unknown>): Promise<void> {
    try {
      await op();
    } catch (err) {
      console.error('[cart] sync failed', err);
    }
  }
}
