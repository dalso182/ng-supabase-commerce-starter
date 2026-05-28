import { Injectable, inject } from '@angular/core';

import type { Database } from '../supabase/database.types';
import { SupabaseService } from '../supabase/supabase.service';

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];

/**
 * Thin wrapper for the `profiles` table. {@link AuthService} owns the session /
 * user-state signals; this service reads/writes application-level profile data.
 * RLS enforces self-only access, so reads don't need to pass the user id — but
 * we filter by id anyway for robustness.
 */
@Injectable({ providedIn: 'root' })
export class ProfilesService {
  private readonly supabase = inject(SupabaseService);

  async getMine(): Promise<Profile | null> {
    const {
      data: { user },
    } = await this.supabase.client.auth.getUser();
    if (!user) return null;

    const { data, error } = await this.supabase.client
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();
    if (error) throw error;
    if (data) return data;

    // Self-heal: row missing for the current user (e.g. predates the
    // handle_new_user trigger). Create it from session metadata.
    const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
    const metaFullName = meta['full_name'];
    const metaName = meta['name'];
    const fullName =
      (typeof metaFullName === 'string' && metaFullName.trim()) ||
      (typeof metaName === 'string' && metaName.trim()) ||
      null;

    const { data: created, error: createErr } = await this.supabase.client
      .from('profiles')
      .insert({ id: user.id, full_name: fullName })
      .select('*')
      .single();
    if (createErr) {
      console.error('[profiles] self-heal failed', createErr);
      return null;
    }
    return created;
  }

  async updateMine(patch: ProfileUpdate): Promise<Profile> {
    const {
      data: { user },
    } = await this.supabase.client.auth.getUser();
    if (!user) throw new Error('No hay sesión activa.');

    const { data, error } = await this.supabase.client
      .from('profiles')
      .update(patch)
      .eq('id', user.id)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  }
}
