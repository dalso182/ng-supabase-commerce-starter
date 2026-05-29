import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Static pages — prerendered at build time.
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'about', renderMode: RenderMode.Prerender },

  // Storefront — client-rendered (fetch products/orders from Supabase at runtime;
  // :slug / :id params have no build-time list, so they can't be prerendered).
  { path: 'products', renderMode: RenderMode.Client },
  { path: 'products/:slug', renderMode: RenderMode.Client },
  { path: 'checkout', renderMode: RenderMode.Client },
  { path: 'order/:id', renderMode: RenderMode.Client },

  // Maintenance splash — client-rendered (reads live settings).
  { path: 'maintenance', renderMode: RenderMode.Client },

  // Back-office — client-rendered (CSR), behind auth.
  { path: 'admin', renderMode: RenderMode.Client },
  { path: 'admin/**', renderMode: RenderMode.Client },

  // Everything else (incl. 404) — client-rendered via the SPA fallback.
  { path: '**', renderMode: RenderMode.Client },
];
