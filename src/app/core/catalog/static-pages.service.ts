import { Injectable, inject } from '@angular/core';

import { SupabaseService } from '../supabase/supabase.service';
import type { StaticPage, StaticPageInsert } from './commerce.types';

/** Admin-managed CMS pages (About, FAQ, policies…). Soft-deleted via deleted_at. */
@Injectable({ providedIn: 'root' })
export class StaticPagesService {
  private readonly supabase = inject(SupabaseService);

  /** Customer-facing: published, not deleted, ordered. */
  async listActive(): Promise<StaticPage[]> {
    const { data, error } = await this.supabase.db
      .from('static_pages')
      .select('*')
      .eq('is_published', true)
      .is('deleted_at', null)
      .order('sort_order')
      .order('title');
    if (error) throw error;
    return data ?? [];
  }

  async list(opts: { includeDeleted?: boolean } = {}): Promise<StaticPage[]> {
    let query = this.supabase.db.from('static_pages').select('*').order('sort_order');
    if (!opts.includeDeleted) query = query.is('deleted_at', null);
    const { data, error } = await query;
    if (error) throw error;
    return data ?? [];
  }

  async getBySlug(slug: string): Promise<StaticPage | null> {
    const { data, error } = await this.supabase.db
      .from('static_pages')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async create(input: StaticPageInsert): Promise<StaticPage> {
    const { data, error } = await this.supabase.db
      .from('static_pages')
      .insert(input)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  }

  async update(id: string, patch: Partial<StaticPage>): Promise<StaticPage> {
    const { data, error } = await this.supabase.db
      .from('static_pages')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  }

  softDelete(id: string): Promise<StaticPage> {
    return this.update(id, { deleted_at: new Date().toISOString() });
  }

  restore(id: string): Promise<StaticPage> {
    return this.update(id, { deleted_at: null });
  }
}
