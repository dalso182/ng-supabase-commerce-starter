import { Injectable, inject } from '@angular/core';

import type { AdminCustomer } from '../catalog/commerce.types';
import { SupabaseService } from '../supabase/supabase.service';

export type { AdminCustomer };

@Injectable({ providedIn: 'root' })
export class CustomersService {
  private readonly supabase = inject(SupabaseService);

  async list(
    params: { search?: string; limit?: number; offset?: number } = {},
  ): Promise<AdminCustomer[]> {
    const { data, error } = await this.supabase.db.rpc('admin_customers', {
      p_search: params.search ?? '',
      p_limit: params.limit ?? 50,
      p_offset: params.offset ?? 0,
    });
    if (error) throw error;
    return data ?? [];
  }
}
