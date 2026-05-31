import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTableModule } from '@angular/material/table';

import type { Coupon } from '../../../core/catalog/commerce.types';
import { CouponsService } from '../../../core/catalog/coupons.service';
import { formatMoney } from '../../../core/format/money';
import { ToastService } from '../../../core/overlay/toast.service';
import { CouponEditorDialog } from './coupon-editor-dialog';

@Component({
  selector: 'app-admin-coupons',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatSlideToggleModule,
    MatTableModule,
  ],
  templateUrl: './admin-coupons.html',
  styleUrl: './admin-coupons.scss',
})
export class AdminCoupons {
  private readonly coupons = inject(CouponsService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);

  protected readonly items = signal<Coupon[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly includeDeleted = signal(false);
  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly columns: string[] = [
    'code',
    'type',
    'discount_value',
    'min_purchase_amount',
    'expires_at',
    'max_uses_per_user',
    'is_active',
    'actions',
  ];

  constructor() {
    void this.load();
  }

  protected create(): void {
    this.openEditor(null);
  }

  protected edit(coupon: Coupon): void {
    this.openEditor(coupon);
  }

  protected search(): void {
    void this.load();
  }

  protected toggleIncludeDeleted(value: boolean): void {
    this.includeDeleted.set(value);
    void this.load();
  }

  protected typeLabel(type: Coupon['type']): string {
    return type === 'percentage' ? 'Porcentaje' : 'Monto fijo';
  }

  protected money(amount: number): string {
    return formatMoney(amount);
  }

  protected discountLabel(coupon: Coupon): string {
    return coupon.type === 'percentage' ? `${coupon.discount_value}%` : formatMoney(coupon.discount_value);
  }

  protected expiresLabel(coupon: Coupon): string {
    return coupon.expires_at ? new Date(coupon.expires_at).toLocaleDateString() : 'Sin vencimiento';
  }

  protected async toggleActive(coupon: Coupon, active: boolean): Promise<void> {
    try {
      await this.coupons.setActive(coupon.id, active);
      this.patch(coupon.id, { is_active: active });
    } catch {
      this.toast.error('No se pudo actualizar el cupón.');
    }
  }

  protected async remove(coupon: Coupon): Promise<void> {
    try {
      await this.coupons.softDelete(coupon.id);
      if (this.includeDeleted()) {
        this.patch(coupon.id, { deleted_at: new Date().toISOString() });
      } else {
        this.items.update((list) => list.filter((c) => c.id !== coupon.id));
      }
    } catch {
      this.toast.error('No se pudo eliminar el cupón.');
    }
  }

  protected async restore(coupon: Coupon): Promise<void> {
    try {
      await this.coupons.restore(coupon.id);
      this.patch(coupon.id, { deleted_at: null });
    } catch {
      this.toast.error('No se pudo restaurar el cupón.');
    }
  }

  private openEditor(coupon: Coupon | null): void {
    const ref = this.dialog.open<CouponEditorDialog, Coupon | null, Coupon>(
      CouponEditorDialog,
      { data: coupon, width: '560px', maxWidth: '95vw', autoFocus: false },
    );
    ref.afterClosed().subscribe((saved) => {
      if (saved) void this.load();
    });
  }

  private patch(id: string, changes: Partial<Coupon>): void {
    this.items.update((list) => list.map((c) => (c.id === id ? { ...c, ...changes } : c)));
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const search = this.searchControl.value.trim();
      this.items.set(
        await this.coupons.list({
          includeDeleted: this.includeDeleted(),
          search: search || undefined,
        }),
      );
    } catch {
      this.error.set('No se pudieron cargar los cupones.');
    } finally {
      this.loading.set(false);
    }
  }
}
