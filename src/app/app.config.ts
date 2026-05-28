import {
  ApplicationConfig,
  ErrorHandler,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';

import { ConfigService } from './core/config/config.service';
import { GlobalErrorHandler } from './core/errors/global-error-handler';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
    ),
    provideClientHydration(withEventReplay()),
    // Animations are needed by Angular Material (admin). Loaded lazily and
    // SSR-safe via the async provider.
    provideAnimationsAsync(),
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    // Boot hook. Keep it synchronous (or browser-only + non-blocking) so it
    // never delays prerender. Add remote config / feature-flag loading here.
    provideAppInitializer(() => {
      inject(ConfigService);
    }),
  ],
};
