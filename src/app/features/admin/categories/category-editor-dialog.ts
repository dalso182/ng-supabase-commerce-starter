import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

import type { Category, CategoryInsert } from '../../../core/catalog/commerce.types';
import { CategoriesService } from '../../../core/catalog/categories.service';
import { ToastService } from '../../../core/overlay/toast.service';

@Component({
  selector: 'app-category-editor-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSlideToggleModule,
  ],
  templateUrl: './category-editor-dialog.html',
  styleUrl: './category-editor-dialog.scss',
})
export class CategoryEditorDialog {
  private readonly categories = inject(CategoriesService);
  private readonly toast = inject(ToastService);
  private readonly dialogRef = inject<MatDialogRef<CategoryEditorDialog, Category>>(MatDialogRef);
  protected readonly data = inject<Category | null>(MAT_DIALOG_DATA);

  protected readonly saving = signal(false);
  protected readonly form = new FormGroup({
    slug: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^[a-z0-9-]+$/)],
    }),
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    sort_order: new FormControl(0, { nonNullable: true, validators: [Validators.required, Validators.min(0)] }),
    active: new FormControl(true, { nonNullable: true }),
  });

  constructor() {
    if (this.data) {
      const c = this.data;
      this.form.patchValue({
        slug: c.slug,
        name: c.name,
        sort_order: c.sort_order,
        active: c.active,
      });
      // Slugs are referenced by products and storefront URLs — lock once created.
      this.form.controls.slug.disable();
    }
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const v = this.form.getRawValue();
    const payload: CategoryInsert = {
      slug: v.slug.trim(),
      name: v.name.trim(),
      sort_order: v.sort_order,
      active: v.active,
    };
    try {
      if (this.data) {
        // slug is immutable on edit; omit it from the patch.
        await this.categories.update(this.data.id, {
          name: payload.name,
          sort_order: payload.sort_order,
          active: payload.active,
        });
      } else {
        await this.categories.create(payload);
      }
      this.dialogRef.close({ ...(this.data ?? {}), ...payload } as Category);
      this.toast.success('Categoría guardada.');
    } catch {
      this.toast.error('No se pudo guardar la categoría.');
      this.saving.set(false);
    }
  }

  protected cancel(): void {
    this.dialogRef.close();
  }
}
