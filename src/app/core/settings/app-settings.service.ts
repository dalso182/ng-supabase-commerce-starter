import { Injectable, inject } from '@angular/core';

import type { AppSettings, AppSettingsUpdate } from '../catalog/commerce.types';
import { SupabaseService } from '../supabase/supabase.service';

/**
 * Site-wide settings (singleton row, id = true). Public-read, admin-write.
 * A short-TTL cache backs the maintenance guard so it doesn't hit the DB on
 * every navigation.
 */
@Injectable({ providedIn: 'root' })
export class AppSettingsService {
  private readonly supabase = inject(SupabaseService);

  private cached: AppSettings | null = null;
  private fetchedAt = 0;
  private inFlight: Promise<AppSettings | null> | null = null;

  /** Always-fresh read (used by the admin settings form). */
  async get(): Promise<AppSettings | null> {
    const { data, error } = await this.supabase.db
      .from('app_settings')
      .select('*')
      .eq('id', true)
      .maybeSingle();
    if (error) throw error;
    this.cache(data);
    return data;
  }

  /** Cached read — dedupes concurrent calls, refreshes after maxAgeMs. */
  async load(maxAgeMs = 60_000): Promise<AppSettings | null> {
    if (this.cached && Date.now() - this.fetchedAt < maxAgeMs) return this.cached;
    this.inFlight ??= this.get().finally(() => {
      this.inFlight = null;
    });
    return this.inFlight;
  }

  /** Maintenance flag + message (cached). Degrades to "off" on error. */
  async getMaintenance(): Promise<{ on: boolean; message: string | null }> {
    try {
      const s = await this.load();
      return { on: s?.maintenance_mode ?? false, message: s?.maintenance_message ?? null };
    } catch {
      return { on: false, message: null };
    }
  }

  async update(patch: AppSettingsUpdate): Promise<AppSettings> {
    const { data, error } = await this.supabase.db
      .from('app_settings')
      .update(patch)
      .eq('id', true)
      .select('*')
      .single();
    if (error) throw error;
    this.cache(data);
    return data;
  }

  private cache(value: AppSettings | null): void {
    this.cached = value;
    this.fetchedAt = Date.now();
  }
}
