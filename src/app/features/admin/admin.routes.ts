import { Routes } from '@angular/router';

import { AdminLayout } from '../../layouts/admin-layout/admin-layout';
import { AdminCategories } from './categories/admin-categories';
import { AdminCoupons } from './coupons/admin-coupons';
import { Dashboard } from './dashboard/dashboard';
import { AdminLoyalty } from './loyalty/admin-loyalty';
import { AdminOrders } from './orders/admin-orders';
import { AdminProducts } from './products/admin-products';
import { Settings } from './settings/settings';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminLayout,
    // TODO(auth): admin access is UNGUARDED for development (per request). Before
    // shipping, re-add `import { adminGuard } from '../../core/auth/admin.guard'`
    // and `canActivate: [adminGuard]` here so only admins can reach /admin.
    children: [
      { path: '', component: Dashboard, title: 'Panel' },
      { path: 'products', component: AdminProducts, title: 'Productos' },
      { path: 'categories', component: AdminCategories, title: 'Categorías' },
      { path: 'coupons', component: AdminCoupons, title: 'Cupones' },
      { path: 'orders', component: AdminOrders, title: 'Pedidos' },
      { path: 'loyalty', component: AdminLoyalty, title: 'Recompensas' },
      { path: 'settings', component: Settings, title: 'Configuración' },
    ],
  },
];
