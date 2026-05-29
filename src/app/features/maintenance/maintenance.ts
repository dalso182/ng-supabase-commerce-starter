import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, PLATFORM_ID, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import { SeoService } from '../../core/seo/seo.service';
import { AppSettingsService } from '../../core/settings/app-settings.service';

/**
 * Standalone maintenance splash (no public layout). Reached only via the
 * maintenanceGuard redirect. If maintenance is actually off — or the visitor is
 * an admin — it bounces back home so a stale link never strands anyone.
 */
@Component({
  selector: 'app-maintenance',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './maintenance.html',
  styleUrl: './maintenance.scss',
})
export class Maintenance {
  private readonly settings = inject(AppSettingsService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  protected readonly message = signal<string | null>(null);

  constructor() {
    inject(SeoService).set({ title: 'En mantenimiento' });
    if (this.isBrowser) void this.check();
  }

  private async check(): Promise<void> {
    await this.auth.ready;
    const { on, message } = await this.settings.getMaintenance();
    if (!on || this.auth.isAdmin()) {
      void this.router.navigateByUrl('/');
      return;
    }
    this.message.set(message);
  }
}
