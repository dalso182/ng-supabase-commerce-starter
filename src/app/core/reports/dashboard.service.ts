import { Injectable, inject } from '@angular/core';

import { SupabaseService } from '../supabase/supabase.service';

export interface DashboardStats {
  total_orders: number;
  total_sales: number;
  total_customers: number;
  pending_orders: number;
  series: { d: string; orders: number; sales: number }[];
}

const EMPTY: DashboardStats = {
  total_orders: 0,
  total_sales: 0,
  total_customers: 0,
  pending_orders: 0,
  series: [],
};

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly supabase = inject(SupabaseService);

  /** Admin dashboard stats. Degrades gracefully to zeros on error. */
  async getStats(): Promise<DashboardStats> {
    const { data, error } = await this.supabase.db.rpc('admin_dashboard_stats', {});
    if (error || !data) return EMPTY;
    return data as unknown as DashboardStats;
  }
}
