import { Injectable, inject } from '@angular/core';

import type { LoyaltyTransaction } from '../catalog/commerce.types';
import { SupabaseService } from '../supabase/supabase.service';

/**
 * Customer-facing loyalty reads. Points are awarded automatically by a DB
 * trigger when an order is paid (and reversed on cancel) — see 0010_loyalty.sql.
 * How points are spent/displayed is store-specific and lives per project.
 */
@Injectable({ providedIn: 'root' })
export class LoyaltyService {
  private readonly supabase = inject(SupabaseService);

  async getMyBalance(): Promise<number> {
    const { data, error } = await this.supabase.db.rpc('my_loyalty_balance');
    if (error) throw error;
    return (data as number | null) ?? 0;
  }

  async getMyHistory(limit = 50): Promise<LoyaltyTransaction[]> {
    const { data, error } = await this.supabase.db
      .from('loyalty_transactions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data ?? [];
  }
}
