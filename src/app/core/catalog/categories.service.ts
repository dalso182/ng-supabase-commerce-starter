import { Injectable, inject } from '@angular/core';

import { SupabaseService } from '../supabase/supabase.service';
import type { Category, CategoryInsert } from './commerce.types';

@Injectable({ providedIn: 'root' })
export class CategoriesService {
  private readonly supabase = inject(SupabaseService);

  async list(opts: { activeOnly?: boolean } = {}): Promise<Category[]> {
    let query = this.supabase.db.from('categories').select('*').order('sort_order').order('name');
    if (opts.activeOnly) query = query.eq('active', true);
    const { data, error } = await query;
    if (error) throw error;
    return data ?? [];
  }

  async create(input: CategoryInsert): Promise<Category> {
    const { data, error } = await this.supabase.db
      .from('categories')
      .insert(input)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  }

  async update(id: string, patch: Partial<Category>): Promise<Category> {
    const { data, error } = await this.supabase.db
      .from('categories')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  }

  setActive(id: string, active: boolean): Promise<Category> {
    return this.update(id, { active });
  }
}
