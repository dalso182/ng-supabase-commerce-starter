import { Injectable } from '@angular/core';
import { type SupabaseClient, createClient } from '@supabase/supabase-js';

import { environment } from '../../../environments/environment';
import type { Database } from './database.types';

/**
 * Single, app-wide Supabase client. Inject this service anywhere a query, auth
 * call, or storage operation is needed — never call `createClient` elsewhere.
 *
 * The client is created LAZILY on first access. This matters for SSR/prerender:
 * supabase-js initializes a Realtime (WebSocket) client in its constructor, which
 * throws under Node without native WebSocket. As long as nothing touches `.client`
 * during prerender (AuthService is browser-guarded), the build stays clean.
 */
@Injectable({ providedIn: 'root' })
export class SupabaseService {
  private _client?: SupabaseClient<Database>;

  get client(): SupabaseClient<Database> {
    return (this._client ??= createClient<Database>(
      environment.supabaseUrl,
      environment.supabaseAnonKey,
    ));
  }

  /**
   * Untyped client for the COMMERCE tables/RPCs that aren't in database.types.ts
   * yet. After you run `npm run db:types`, the generated Database covers them and
   * you can switch the commerce services from `db` back to `client` for full typing.
   */
  get db(): SupabaseClient {
    return this.client as unknown as SupabaseClient;
  }
}
