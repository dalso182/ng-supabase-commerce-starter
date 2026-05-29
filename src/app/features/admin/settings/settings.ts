import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

import { ToastService } from '../../../core/overlay/toast.service';
import { AppSettingsService } from '../../../core/settings/app-settings.service';

/** Admin store settings: identity, maintenance mode, and loyalty config. */
@Component({
  selector: 'app-admin-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSlideToggleModule,
  ],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class Settings {
  private readonly settings = inject(AppSettingsService);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);

  protected readonly form = new FormGroup({
    store_name: new FormControl('', { nonNullable: true }),
    contact_email: new FormControl('', { nonNullable: true }),
    order_notification_recipients: new FormControl('', { nonNullable: true }),
    maintenance_mode: new FormControl(false, { nonNullable: true }),
    maintenance_message: new FormControl('', { nonNullable: true }),
    loyalty_enabled: new FormControl(false, { nonNullable: true }),
    loyalty_units_per_point: new FormControl(100, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
  });

  constructor() {
    void this.load();
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const v = this.form.getRawValue();
    try {
      await this.settings.update({
        store_name: v.store_name.trim() || null,
        contact_email: v.contact_email.trim() || null,
        order_notification_recipients: v.order_notification_recipients.trim() || null,
        maintenance_mode: v.maintenance_mode,
        maintenance_message: v.maintenance_message.trim() || null,
        loyalty_enabled: v.loyalty_enabled,
        loyalty_units_per_point: v.loyalty_units_per_point,
      });
      this.toast.success('Configuración guardada.');
    } catch {
      this.toast.error('No se pudo guardar la configuración.');
    } finally {
      this.saving.set(false);
    }
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      const s = await this.settings.get();
      if (s) {
        this.form.patchValue({
          store_name: s.store_name ?? '',
          contact_email: s.contact_email ?? '',
          order_notification_recipients: s.order_notification_recipients ?? '',
          maintenance_mode: s.maintenance_mode,
          maintenance_message: s.maintenance_message ?? '',
          loyalty_enabled: s.loyalty_enabled,
          loyalty_units_per_point: s.loyalty_units_per_point,
        });
      }
    } catch {
      this.toast.error('No se pudo cargar la configuración.');
    } finally {
      this.loading.set(false);
    }
  }
}
