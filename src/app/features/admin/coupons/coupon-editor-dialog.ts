import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

import type { Coupon, CouponInsert, CouponType } from '../../../core/catalog/commerce.types';
import { CouponsService } from '../../../core/catalog/coupons.service';
import { ToastService } from '../../../core/overlay/toast.service';

/** Default expiry suggested for new coupons: now + `days`, as a YYYY-MM-DD string. */
function defaultExpiry(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

@Component({
  selector: 'app-coupon-editor-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
  ],
  templateUrl: './coupon-editor-dialog.html',
  styleUrl: './coupon-editor-dialog.scss',
})
export class CouponEditorDialog {
  private readonly coupons = inject(CouponsService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject<MatDialogRef<CouponEditorDialog, Coupon>>(MatDialogRef);
  protected readonly data = inject<Coupon | null>(MAT_DIALOG_DATA);

  protected readonly saving = signal(false);
  protected readonly codeError = signal<string | null>(null);

  protected readonly form = new FormGroup({
    code: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(3), Validators.pattern(/^[A-Z0-9-]+$/)],
    }),
    type: new FormControl<CouponType>('percentage', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    discount_value: new FormControl(0, { nonNullable: true }),
    min_purchase_amount: new FormControl(0, { nonNullable: true }),
    expires_at: new FormControl<string>('', { nonNullable: true }),
    max_uses_per_user: new FormControl(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
    is_active: new FormControl(true, { nonNullable: true }),
  });

  constructor() {
    if (this.data) {
      const c = this.data;
      this.form.patchValue({
        code: c.code,
        type: c.type,
        discount_value: c.discount_value,
        min_purchase_amount: c.min_purchase_amount,
        expires_at: c.expires_at ? c.expires_at.slice(0, 10) : '',
        max_uses_per_user: c.max_uses_per_user,
        is_active: c.is_active,
      });
    } else {
      this.form.controls.expires_at.setValue(defaultExpiry(30));
    }

    this.applyTypeValidators(this.form.controls.type.value);
    this.form.controls.type.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((type) => this.applyTypeValidators(type));
  }

  protected onCodeBlur(): void {
    const ctrl = this.form.controls.code;
    ctrl.setValue((ctrl.value ?? '').toUpperCase(), { emitEvent: false });
  }

  protected async save(): Promise<void> {
    this.codeError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const v = this.form.getRawValue();
    const code = v.code.trim().toUpperCase();

    try {
      if (await this.coupons.existsByCode(code, this.data?.id)) {
        this.codeError.set('Ya existe un cupón con ese código.');
        this.saving.set(false);
        return;
      }

      const payload: CouponInsert = {
        code,
        type: v.type,
        discount_value: Number(v.discount_value),
        min_purchase_amount: Number(v.min_purchase_amount),
        expires_at: v.expires_at ? new Date(`${v.expires_at}T00:00:00`).toISOString() : null,
        max_uses_per_user: Number(v.max_uses_per_user),
        is_active: v.is_active,
      };

      if (this.data) {
        await this.coupons.update(this.data.id, payload);
      } else {
        await this.coupons.create(payload);
      }
      this.dialogRef.close({ ...(this.data ?? {}), ...payload } as Coupon);
      this.toast.success('Cupón guardado.');
    } catch {
      this.toast.error('No se pudo guardar el cupón.');
      this.saving.set(false);
    }
  }

  protected cancel(): void {
    this.dialogRef.close();
  }

  /** Percentage caps the value at 100; fixed-on-threshold requires a minimum purchase. */
  private applyTypeValidators(type: CouponType): void {
    const discount = this.form.controls.discount_value;
    const minPurchase = this.form.controls.min_purchase_amount;

    if (type === 'percentage') {
      discount.setValidators([Validators.required, Validators.min(0.01), Validators.max(100)]);
      minPurchase.setValidators([Validators.min(0)]);
    } else {
      discount.setValidators([Validators.required, Validators.min(0.01)]);
      minPurchase.setValidators([Validators.required, Validators.min(0.01)]);
    }
    discount.updateValueAndValidity({ emitEvent: false });
    minPurchase.updateValueAndValidity({ emitEvent: false });
  }
}
