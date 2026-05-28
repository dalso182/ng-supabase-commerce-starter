import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from './auth.service';

/**
 * Gate for `/admin` and its children. Awaits initial session hydration (so a
 * hard refresh doesn't bounce a logged-in admin), then:
 *  - signed out → redirect home
 *  - signed in but not admin → redirect home
 *  - admin → allow
 *
 * Material-free on purpose: this guard is referenced from the root routes, so
 * pulling Material in here would leak it into the public bundle. Wire a real
 * login route/redirect per project.
 */
export const adminGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  await auth.ready;

  if (!auth.isSignedIn()) return router.createUrlTree(['/login']);
  if (!auth.isAdmin()) return router.createUrlTree(['/']);
  return true;
};
