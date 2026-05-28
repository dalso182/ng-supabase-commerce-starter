import { Injectable } from '@angular/core';

import { environment } from '../../../environments/environment';

/**
 * Typed access to app configuration. Reads `environment` synchronously (safe
 * during prerender). For runtime/remote config or feature flags, load them
 * lazily in the browser — see the app initializer in `app.config.ts` — and add
 * typed accessors here; never block bootstrap/prerender on a network call.
 */
@Injectable({ providedIn: 'root' })
export class ConfigService {
  readonly production = environment.production;
  readonly supabaseUrl = environment.supabaseUrl;
}
