import { Injectable, inject } from '@angular/core';

import type { AdminLoyaltyRow } from '../catalog/commerce.types';
import { SupabaseService } from '../supabase/supabase.service';

/** Admin loyalty report (ledger + customer identity) via admin_loyalty_report. */
@Injectable({ providedIn: 'root' })
export class LoyaltyReportService {
  private readonly supabase = inject(SupabaseService);

  async list(
    params: { search?: string; limit?: number; offset?: number } = {},
  ): Promise<AdminLoyaltyRow[]> {
    const { data, error } = await this.supabase.db.rpc('admin_loyalty_report', {
      p_search: params.search ?? '',
      p_limit: params.limit ?? 50,
      p_offset: params.offset ?? 0,
    });
    if (error) throw error;
    return data ?? [];
  }
}
