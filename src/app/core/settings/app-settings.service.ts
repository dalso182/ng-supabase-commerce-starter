import { Injectable, inject } from '@angular/core';

import { SupabaseService } from '../supabase/supabase.service';
import type { AppSettings, AppSettingsUpdate } from '../catalog/commerce.types';

/** Site-wide settings (singleton row, id = true). Public-read, admin-write. */
@Injectable({ providedIn: 'root' })
export class AppSettingsService {
  private readonly supabase = inject(SupabaseService);

  async get(): Promise<AppSettings | null> {
    const { data, error } = await this.supabase.db
      .from('app_settings')
      .select('*')
      .eq('id', true)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async update(patch: AppSettingsUpdate): Promise<AppSettings> {
    const { data, error } = await this.supabase.db
      .from('app_settings')
      .update(patch)
      .eq('id', true)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  }
}
