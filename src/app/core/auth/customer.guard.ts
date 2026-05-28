import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from './auth.service';

/**
 * Gate for signed-in-only routes (e.g. a future `/account`). Lighter than
 * {@link adminGuard} — no role check. Awaits session hydration so a hard
 * refresh doesn't bounce a logged-in user; redirects home when signed out.
 */
export const customerGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  await auth.ready;

  return auth.isSignedIn() ? true : router.createUrlTree(['/login']);
};
