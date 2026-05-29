import { Injectable, inject } from '@angular/core';

import type {
  Order,
  OrderItem,
  OrderStatus,
  PlaceOrderInput,
  PlaceOrderResult,
} from '../catalog/commerce.types';
import type { Json } from '../supabase/database.types';
import { SupabaseService } from '../supabase/supabase.service';

export interface OrderWithItems {
  order: Order;
  items: OrderItem[];
}

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly supabase = inject(SupabaseService);

  /** Checkout: the DB recomputes prices/totals — the input is intent, not amounts. */
  async placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
    const { data, error } = await this.supabase.db.rpc('place_order', {
      p_input: input as unknown as Json,
    });
    if (error) return { ok: false, error: error.message };
    return (data as unknown as PlaceOrderResult) ?? { ok: false, error: 'NO_RESPONSE' };
  }

  /** Signed-in customer's orders (RLS-scoped). */
  async getMyOrders(): Promise<Order[]> {
    const { data, error } = await this.supabase.db
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  }

  async getMyOrder(id: string): Promise<OrderWithItems | null> {
    const { data: order, error } = await this.supabase.db
      .from('orders')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    if (!order) return null;
    const { data: items, error: itemsError } = await this.supabase.db
      .from('order_items')
      .select('*')
      .eq('order_id', id);
    if (itemsError) throw itemsError;
    return { order, items: items ?? [] };
  }

  /** Guest confirmation lookup (no session) — order id + email must match. */
  async getGuestOrder(orderId: string, email: string): Promise<OrderWithItems | null> {
    const { data, error } = await this.supabase.db.rpc('get_guest_order', {
      p_order_id: orderId,
      p_email: email,
    });
    if (error) throw error;
    return data ? (data as unknown as OrderWithItems) : null;
  }

  // ── admin ──────────────────────────────────────────────────────────────
  async getAdminOrders(
    params: { status?: OrderStatus; search?: string; limit?: number; offset?: number } = {},
  ): Promise<Order[]> {
    let query = this.supabase.db
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });
    if (params.status) query = query.eq('status', params.status);
    if (params.search) query = query.ilike('customer_email', `%${params.search}%`);
    const offset = params.offset ?? 0;
    query = query.range(offset, offset + (params.limit ?? 50) - 1);
    const { data, error } = await query;
    if (error) throw error;
    return data ?? [];
  }

  async getStatusCounts(): Promise<Partial<Record<OrderStatus, number>>> {
    const { data, error } = await this.supabase.db.from('orders').select('status');
    if (error) throw error;
    const counts: Partial<Record<OrderStatus, number>> = {};
    for (const row of (data ?? []) as { status: OrderStatus }[]) {
      counts[row.status] = (counts[row.status] ?? 0) + 1;
    }
    return counts;
  }

  async cancelOrder(id: string): Promise<{ ok: boolean; error?: string }> {
    const { data, error } = await this.supabase.db.rpc('cancel_order', { p_order_id: id });
    if (error) return { ok: false, error: error.message };
    return (
      (data as unknown as { ok: boolean; error?: string }) ?? { ok: false, error: 'NO_RESPONSE' }
    );
  }

  async updateStatus(id: string, status: OrderStatus): Promise<Order> {
    const { data, error } = await this.supabase.db
      .from('orders')
      .update({ status })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  }
}
