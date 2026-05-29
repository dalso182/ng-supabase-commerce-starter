import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';

import type { AdminLoyaltyRow } from '../../../core/catalog/commerce.types';
import { LoyaltyReportService } from '../../../core/reports/loyalty-report.service';

/** Admin loyalty ledger report (read-only). Points are awarded by a DB trigger. */
@Component({
  selector: 'app-admin-loyalty',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatTableModule,
  ],
  templateUrl: './admin-loyalty.html',
  styleUrl: './admin-loyalty.scss',
})
export class AdminLoyalty {
  private readonly reports = inject(LoyaltyReportService);

  protected readonly rows = signal<AdminLoyaltyRow[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected search = '';
  protected readonly columns: string[] = [
    'created_at',
    'customer',
    'amount',
    'kind',
    'description',
  ];

  constructor() {
    void this.load();
  }

  protected kindLabel(kind: string): string {
    const labels: Record<string, string> = {
      earn: 'Ganados',
      reversal: 'Reversión',
      adjust: 'Ajuste',
    };
    return labels[kind] ?? kind;
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      this.rows.set(await this.reports.list({ search: this.search.trim() || undefined }));
    } catch {
      this.error.set('No se pudo cargar el reporte de recompensas.');
    } finally {
      this.loading.set(false);
    }
  }
}
