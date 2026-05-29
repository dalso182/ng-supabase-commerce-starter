import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

import { CategoriesService } from '../../../core/catalog/categories.service';
import type { Category, Product, ProductInsert } from '../../../core/catalog/commerce.types';
import { CatalogService } from '../../../core/catalog/products.service';
import { firstErrorMessage } from '../../../shared/validators/error-messages';
import { slug as slugValidator, trimmedRequired } from '../../../shared/validators/validators';
import { MediaPickerDialog, type MediaPickerResult } from '../media/media-picker-dialog';

/** Create / edit a product. Opened from the admin product list as a MatDialog;
 *  closes with the saved Product so the list can refresh. */
@Component({
  selector: 'app-product-editor-dialog',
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
  templateUrl: './product-editor-dialog.html',
  styleUrl: './product-editor-dialog.scss',
})
export class ProductEditorDialog {
  private readonly catalog = inject(CatalogService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly dialog = inject(MatDialog);
  private readonly dialogRef = inject<MatDialogRef<ProductEditorDialog, Product>>(MatDialogRef);
  private readonly data = inject<Product | null>(MAT_DIALOG_DATA);

  protected readonly categories = signal<Category[]>([]);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly isEdit = this.data !== null;

  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [trimmedRequired] }),
    slug: new FormControl('', { nonNullable: true, validators: [trimmedRequired, slugValidator] }),
    price: new FormControl(0, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0)],
    }),
    sale_price: new FormControl<number | null>(null),
    stock: new FormControl(0, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0)],
    }),
    description: new FormControl('', { nonNullable: true }),
    category_id: new FormControl<string | null>(null),
    image_url: new FormControl<string | null>(null),
    active: new FormControl(true, { nonNullable: true }),
    featured: new FormControl(false, { nonNullable: true }),
  });

  constructor() {
    void this.loadCategories();
    if (this.data) {
      const p = this.data;
      this.form.patchValue({
        name: p.name,
        slug: p.slug,
        price: p.price,
        sale_price: p.sale_price,
        stock: p.stock,
        description: p.description ?? '',
        category_id: p.category_id,
        image_url: p.image_url,
        active: p.active,
        featured: p.featured,
      });
    }
  }

  protected fieldError(name: string): string | null {
    const control = this.form.get(name);
    return control && control.touched ? firstErrorMessage(control.errors) : null;
  }

  protected pickImage(): void {
    const ref = this.dialog.open<MediaPickerDialog, undefined, MediaPickerResult>(
      MediaPickerDialog,
      { width: '720px', maxWidth: '95vw' },
    );
    ref.afterClosed().subscribe((result) => {
      if (result) this.form.controls.image_url.setValue(result.url);
    });
  }

  protected clearImage(): void {
    this.form.controls.image_url.setValue(null);
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    const v = this.form.getRawValue();
    try {
      if (await this.catalog.slugInUse(v.slug.trim(), this.data?.id)) {
        this.error.set('Ese slug ya está en uso.');
        return;
      }
      const payload: ProductInsert = {
        name: v.name.trim(),
        slug: v.slug.trim(),
        price: v.price,
        sale_price: v.sale_price,
        stock: v.stock,
        description: v.description.trim() || null,
        category_id: v.category_id,
        image_url: v.image_url,
        active: v.active,
        featured: v.featured,
      };
      const saved = this.data
        ? await this.catalog.update(this.data.id, payload)
        : await this.catalog.create(payload);
      this.dialogRef.close(saved);
    } catch {
      this.error.set('No se pudo guardar el producto.');
    } finally {
      this.saving.set(false);
    }
  }

  protected cancel(): void {
    this.dialogRef.close();
  }

  private async loadCategories(): Promise<void> {
    try {
      this.categories.set(await this.categoriesService.list());
    } catch {
      // Categories are an optional field — ignore load failures.
    }
  }
}
