import { Injectable, inject } from '@angular/core';

import { SupabaseService } from '../supabase/supabase.service';
import type { Coupon, CouponInsert, CouponUpdate } from './commerce.types';

/**
 * Admin coupon management. Customers never read coupons directly — they apply
 * them via the validate_coupon RPC (see CartService). Soft-deleted via deleted_at.
 */
@Injectable({ providedIn: 'root' })
export class CouponsService {
  private readonly supabase = inject(SupabaseService);

  async list(opts: { includeDeleted?: boolean; search?: string } = {}): Promise<Coupon[]> {
    let query = this.supabase.db
      .from('coupons')
      .select('*')
      .order('created_at', { ascending: false });
    if (!opts.includeDeleted) query = query.is('deleted_at', null);
    if (opts.search) query = query.ilike('code', `%${opts.search}%`);
    const { data, error } = await query;
    if (error) throw error;
    return data ?? [];
  }

  async get(id: string): Promise<Coupon | null> {
    const { data, error } = await this.supabase.db
      .from('coupons')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async create(input: CouponInsert): Promise<Coupon> {
    const { data, error } = await this.supabase.db
      .from('coupons')
      .insert(input)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  }

  async update(id: string, patch: CouponUpdate): Promise<Coupon> {
    const { data, error } = await this.supabase.db
      .from('coupons')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  }

  setActive(id: string, active: boolean): Promise<Coupon> {
    return this.update(id, { is_active: active });
  }

  softDelete(id: string): Promise<Coupon> {
    return this.update(id, { deleted_at: new Date().toISOString() });
  }

  restore(id: string): Promise<Coupon> {
    return this.update(id, { deleted_at: null });
  }

  async existsByCode(code: string, exceptId?: string): Promise<boolean> {
    let query = this.supabase.db.from('coupons').select('id').ilike('code', code);
    if (exceptId) query = query.neq('id', exceptId);
    const { data, error } = await query.limit(1);
    if (error) throw error;
    return (data?.length ?? 0) > 0;
  }
}
