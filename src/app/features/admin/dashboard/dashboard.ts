import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';

import { formatMoney } from '../../../core/format/money';
import { DashboardService, type DashboardStats } from '../../../core/reports/dashboard.service';

/** Admin landing: headline commerce stats from admin_dashboard_stats. */
@Component({
  selector: 'app-admin-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatCardModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  private readonly dashboard = inject(DashboardService);

  protected readonly stats = signal<DashboardStats | null>(null);
  protected readonly loading = signal(true);

  constructor() {
    void this.load();
  }

  protected money(amount: number): string {
    return formatMoney(amount);
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.stats.set(await this.dashboard.getStats());
    } finally {
      this.loading.set(false);
    }
  }
}
