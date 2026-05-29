import { Routes } from '@angular/router';

import { customerGuard } from '../../core/auth/customer.guard';
import { About } from './about/about';
import { Cart } from './cart/cart';
import { Home } from './home/home';
import { NotFound } from './not-found/not-found';

export const PUBLIC_ROUTES: Routes = [
  { path: '', component: Home, title: 'Inicio' },
  { path: 'about', component: About, title: 'Acerca de' },
  { path: 'cart', component: Cart, title: 'Carrito' },
  // Signed-in only (redirects to /login otherwise).
  {
    path: 'account',
    loadComponent: () => import('./account/account').then((m) => m.Account),
    canActivate: [customerGuard],
    title: 'Mi cuenta',
  },
  {
    path: 'login',
    loadComponent: () => import('./login/login').then((m) => m.Login),
    title: 'Iniciar sesión',
  },
  // Design reference / component gallery — not linked in nav. Lazy so it never
  // weighs on the storefront.
  {
    path: 'library',
    loadComponent: () => import('./library/library').then((m) => m.Library),
    title: 'Librería de componentes',
  },
  // Storefront — lazy so supabase-js stays out of the public initial bundle.
  {
    path: 'products',
    loadComponent: () => import('./products/products').then((m) => m.Products),
    title: 'Productos',
  },
  {
    path: 'products/:slug',
    loadComponent: () => import('./product-detail/product-detail').then((m) => m.ProductDetail),
    title: 'Producto',
  },
  {
    path: 'checkout',
    loadComponent: () => import('./checkout/checkout').then((m) => m.Checkout),
    title: 'Finalizar compra',
  },
  {
    path: 'order/:id',
    loadComponent: () =>
      import('./order-confirmation/order-confirmation').then((m) => m.OrderConfirmation),
    title: 'Tu pedido',
  },
  { path: '**', component: NotFound, title: 'Página no encontrada' },
];
