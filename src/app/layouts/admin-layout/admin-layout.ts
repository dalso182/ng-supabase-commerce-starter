import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';

interface AdminNavItem {
  readonly label: string;
  readonly link: string;
  readonly exact: boolean;
}

/**
 * Back-office shell built with Angular Material (sidenav drawer + toolbar).
 * Material is confined to this surface (see _material.scss); the public site
 * never uses it.
 */
@Component({
  selector: 'app-admin-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatButtonModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.scss',
})
export class AdminLayout {
  private readonly breakpoints = inject(BreakpointObserver);

  protected readonly isHandset = toSignal(
    this.breakpoints.observe(Breakpoints.Handset).pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  protected readonly navItems: readonly AdminNavItem[] = [
    { label: 'Panel', link: '/admin', exact: true },
    { label: 'Productos', link: '/admin/products', exact: false },
    { label: 'Categorías', link: '/admin/categories', exact: false },
    { label: 'Cupones', link: '/admin/coupons', exact: false },
    { label: 'Pedidos', link: '/admin/orders', exact: false },
    { label: 'Recompensas', link: '/admin/loyalty', exact: false },
    { label: 'Configuración', link: '/admin/settings', exact: false },
  ];
}
