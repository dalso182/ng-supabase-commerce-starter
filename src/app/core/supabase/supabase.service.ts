import { Injectable } from '@angular/core';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { environment } from '../../../environments/environment';
import type { Database } from './database.types';

/**
 * Single, app-wide Supabase client. Inject this service anywhere a query,
 * auth call, or storage operation is needed — do not call `createClient`
 * elsewhere.
 */
@Injectable({ providedIn: 'root' })
export class SupabaseService {
  readonly client: SupabaseClient<Database> = createClient<Database>(
    environment.supabaseUrl,
    environment.supabaseAnonKey,
  );
}
