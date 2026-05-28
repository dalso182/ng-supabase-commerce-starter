import { Routes } from '@angular/router';

import { adminGuard } from '../../core/auth/admin.guard';
import { AdminLayout } from '../../layouts/admin-layout/admin-layout';
import { Dashboard } from './dashboard/dashboard';
import { Settings } from './settings/settings';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminLayout,
    canActivate: [adminGuard],
    children: [
      { path: '', component: Dashboard, title: 'Panel' },
      { path: 'settings', component: Settings, title: 'Configuración' },
    ],
  },
];
