import { isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID, inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AppSettingsService } from '../settings/app-settings.service';
import { AuthService } from './auth.service';

/**
 * Storefront maintenance gate. Browser-only: returns true during prerender/SSR
 * so the static build never touches Supabase. Admins always pass; otherwise, if
 * maintenance mode is on, redirect to the standalone /maintenance page.
 *
 * Material-free on purpose: it's referenced from the root routes (public bundle).
 */
export const maintenanceGuard: CanActivateFn = async () => {
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return true;

  const auth = inject(AuthService);
  const settings = inject(AppSettingsService);
  const router = inject(Router);

  await auth.ready;
  if (auth.isAdmin()) return true;

  const { on } = await settings.getMaintenance();
  return on ? router.createUrlTree(['/maintenance']) : true;
};
