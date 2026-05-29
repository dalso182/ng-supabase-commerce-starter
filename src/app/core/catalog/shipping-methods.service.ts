import { Injectable, inject } from '@angular/core';

import { SupabaseService } from '../supabase/supabase.service';
import type { ShippingMethod, ShippingMethodInsert } from './commerce.types';

@Injectable({ providedIn: 'root' })
export class ShippingMethodsService {
  private readonly supabase = inject(SupabaseService);

  /** Customer-facing: active, not deleted, ordered. */
  async listActive(): Promise<ShippingMethod[]> {
    const { data, error } = await this.supabase.db
      .from('shipping_methods')
      .select('*')
      .eq('is_active', true)
      .is('deleted_at', null)
      .order('sort_order')
      .order('name');
    if (error) throw error;
    return data ?? [];
  }

  /** Admin list. */
  async list(opts: { includeDeleted?: boolean } = {}): Promise<ShippingMethod[]> {
    let query = this.supabase.db
      .from('shipping_methods')
      .select('*')
      .order('sort_order')
      .order('name');
    if (!opts.includeDeleted) query = query.is('deleted_at', null);
    const { data, error } = await query;
    if (error) throw error;
    return data ?? [];
  }

  async get(id: string): Promise<ShippingMethod | null> {
    const { data, error } = await this.supabase.db
      .from('shipping_methods')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async create(input: ShippingMethodInsert): Promise<ShippingMethod> {
    const { data, error } = await this.supabase.db
      .from('shipping_methods')
      .insert(input)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  }

  async update(id: string, patch: Partial<ShippingMethod>): Promise<ShippingMethod> {
    const { data, error } = await this.supabase.db
      .from('shipping_methods')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  }

  setActive(id: string, active: boolean): Promise<ShippingMethod> {
    return this.update(id, { is_active: active });
  }

  softDelete(id: string): Promise<ShippingMethod> {
    return this.update(id, { deleted_at: new Date().toISOString() });
  }

  restore(id: string): Promise<ShippingMethod> {
    return this.update(id, { deleted_at: null });
  }
}
