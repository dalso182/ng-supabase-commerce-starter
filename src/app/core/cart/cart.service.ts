import { Injectable, computed, effect, inject, signal } from '@angular/core';

import { LocalStorageService } from '../storage/local-storage.service';

export interface CartItem {
  /** Stable unique id for the line — usually the product (or variant) id. */
  readonly id: string;
  readonly name: string;
  /** Unit price in the store's currency. Pick a unit (major units, e.g. 9.99,
   *  or integer cents) and be consistent across the app. */
  readonly price: number;
  readonly quantity: number;
  readonly imageUrl?: string;
  /** Free-form extra data (sku, slug, variant…) carried with the line. */
  readonly meta?: Record<string, unknown>;
}

const STORAGE_KEY = 'cart:v1';

/**
 * Client-side shopping cart: signal state persisted to `localStorage` (SSR-safe
 * via {@link LocalStorageService}). Works anonymously — no Supabase coupling —
 * so it's reusable across stores as-is.
 *
 * To make the cart follow a signed-in user across devices, sync `items()` to a
 * Supabase `cart_items` table on `AuthService.currentUser()` changes — see the
 * `stores` skill for that pattern. Checkout (turning the cart into an order)
 * is a per-store `place_order` RPC, also documented there.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly storage = inject(LocalStorageService);

  private readonly _items = signal<CartItem[]>(this.load());
  private readonly _open = signal(false);

  readonly items = this._items.asReadonly();
  readonly itemCount = computed(() => this._items().reduce((n, i) => n + i.quantity, 0));
  readonly subtotal = computed(() => this._items().reduce((s, i) => s + i.price * i.quantity, 0));
  readonly isEmpty = computed(() => this._items().length === 0);

  /** Optional cart-drawer open state for store UIs. */
  readonly open = this._open.asReadonly();

  constructor() {
    // Persist on every change. No-op on the server (LocalStorageService guard).
    effect(() => this.storage.set(STORAGE_KEY, JSON.stringify(this._items())));
  }

  /** Add an item (or increase its quantity if already in the cart). */
  add(item: Omit<CartItem, 'quantity'>, quantity = 1): void {
    this._items.update((items) => {
      const existing = items.find((i) => i.id === item.id);
      if (existing) {
        return items.map((i) => (i.id === item.id ? { ...i, quantity: i.quantity + quantity } : i));
      }
      return [...items, { ...item, quantity }];
    });
  }

  /** Set an exact quantity; quantities <= 0 remove the line. */
  setQuantity(id: string, quantity: number): void {
    if (quantity <= 0) {
      this.remove(id);
      return;
    }
    this._items.update((items) => items.map((i) => (i.id === id ? { ...i, quantity } : i)));
  }

  remove(id: string): void {
    this._items.update((items) => items.filter((i) => i.id !== id));
  }

  clear(): void {
    this._items.set([]);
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

  private load(): CartItem[] {
    const raw = this.storage.get(STORAGE_KEY);
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
    } catch {
      return [];
    }
  }
}
