import { Routes } from '@angular/router';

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

  // Storefront — wrapped in the public layout (navbar + footer), child routes
  // lazy-loaded.
  {
    path: '',
    component: PublicLayout,
    loadChildren: () => import('./features/public/public.routes').then((m) => m.PUBLIC_ROUTES),
  },
];
