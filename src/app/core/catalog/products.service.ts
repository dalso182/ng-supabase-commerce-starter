import { Injectable, inject } from '@angular/core';

import { SupabaseService } from '../supabase/supabase.service';
import type { Product, ProductInsert, ProductSearchParams, ProductUpdate } from './commerce.types';

/**
 * Products / catalog. Storefront reads go through the `search_products` RPC (RLS
 * limits results to active, in-stock, priced rows); admin reads/writes hit the
 * table directly (admin RLS).
 */
@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly supabase = inject(SupabaseService);

  /** Storefront search (paginated, RLS-scoped). */
  async search(params: ProductSearchParams = {}): Promise<Product[]> {
    const { data, error } = await this.supabase.db.rpc('search_products', {
      q: params.q ?? '',
      category: params.categoryId ?? null,
      on_sale_only: params.onSaleOnly ?? false,
      sort: params.sort ?? 'relevance',
      limit_n: params.limit ?? 24,
      offset_n: params.offset ?? 0,
    });
    if (error) throw error;
    return data ?? [];
  }

  async getBySlug(slug: string): Promise<Product | null> {
    const { data, error } = await this.supabase.db
      .from('products')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async get(id: string): Promise<Product | null> {
    const { data, error } = await this.supabase.db
      .from('products')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  /** Admin: every product regardless of active/stock (admin RLS). */
  async listAdmin(): Promise<Product[]> {
    const { data, error } = await this.supabase.db
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  }

  async create(input: ProductInsert): Promise<Product> {
    const { data, error } = await this.supabase.db
      .from('products')
      .insert(input)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  }

  async update(id: string, patch: ProductUpdate): Promise<Product> {
    const { data, error } = await this.supabase.db
      .from('products')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  }

  setActive(id: string, active: boolean): Promise<Product> {
    return this.update(id, { active });
  }

  setFeatured(id: string, featured: boolean): Promise<Product> {
    return this.update(id, { featured });
  }

  async slugInUse(slug: string, exceptId?: string): Promise<boolean> {
    let query = this.supabase.db.from('products').select('id').eq('slug', slug);
    if (exceptId) query = query.neq('id', exceptId);
    const { data, error } = await query.limit(1);
    if (error) throw error;
    return (data?.length ?? 0) > 0;
  }
}
