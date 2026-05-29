import { Routes } from '@angular/router';

import { maintenanceGuard } from './core/auth/maintenance.guard';
import { PublicLayout } from './layouts/public-layout/public-layout';

export const routes: Routes = [
  // Back-office — lazy-loaded. Declared first so '/admin' is not swallowed by
  // the storefront wildcard. The adminGuard is applied inside ADMIN_ROUTES so
  // that AuthService + supabase-js stay in the lazy admin chunk, out of the
  // public bundle.
  {
    path: 'admin',
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },

  // Maintenance splash — top-level (outside the public layout + its guard) so
  // the storefront can redirect here when maintenance mode is on.
  {
    path: 'maintenance',
    loadComponent: () => import('./features/maintenance/maintenance').then((m) => m.Maintenance),
    title: 'En mantenimiento',
  },

  // Storefront — wrapped in the public layout (navbar + footer), child routes
  // lazy-loaded. The maintenance gate runs before the shell loads.
  {
    path: '',
    component: PublicLayout,
    canActivate: [maintenanceGuard],
    loadChildren: () => import('./features/public/public.routes').then((m) => m.PUBLIC_ROUTES),
  },
];
