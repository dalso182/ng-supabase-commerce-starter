import { Routes } from '@angular/router';

import { About } from './about/about';
import { Home } from './home/home';
import { NotFound } from './not-found/not-found';

export const PUBLIC_ROUTES: Routes = [
  { path: '', component: Home, title: 'Inicio' },
  { path: 'about', component: About, title: 'Acerca de' },
  // Lazy so supabase-js (pulled in via AuthService) stays out of the home chunk.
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
  { path: '**', component: NotFound, title: 'Página no encontrada' },
];
