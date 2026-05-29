import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTableModule } from '@angular/material/table';

import type { Product } from '../../../core/catalog/commerce.types';
import { CatalogService } from '../../../core/catalog/products.service';
import { formatMoney } from '../../../core/format/money';
import { ToastService } from '../../../core/overlay/toast.service';
import { ProductEditorDialog } from './product-editor-dialog';

/** Admin product list (MatTable) + create/edit via the ProductEditorDialog. */
@Component({
  selector: 'app-admin-products',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatProgressBarModule, MatSlideToggleModule, MatTableModule],
  templateUrl: './admin-products.html',
  styleUrl: './admin-products.scss',
})
export class AdminProducts {
  private readonly catalog = inject(CatalogService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);

  protected readonly products = signal<Product[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly columns: string[] = [
    'name',
    'price',
    'stock',
    'active',
    'featured',
    'actions',
  ];

  constructor() {
    void this.load();
  }

  protected money(amount: number): string {
    return formatMoney(amount);
  }

  protected create(): void {
    this.openEditor(null);
  }

  protected edit(product: Product): void {
    this.openEditor(product);
  }

  protected async toggleActive(product: Product, active: boolean): Promise<void> {
    try {
      await this.catalog.setActive(product.id, active);
      this.patch(product.id, { active });
    } catch {
      this.toast.error('No se pudo actualizar el producto.');
    }
  }

  protected async toggleFeatured(product: Product, featured: boolean): Promise<void> {
    try {
      await this.catalog.setFeatured(product.id, featured);
      this.patch(product.id, { featured });
    } catch {
      this.toast.error('No se pudo actualizar el producto.');
    }
  }

  private openEditor(product: Product | null): void {
    const ref = this.dialog.open<ProductEditorDialog, Product | null, Product>(
      ProductEditorDialog,
      {
        data: product,
        width: '640px',
        maxWidth: '95vw',
      },
    );
    ref.afterClosed().subscribe((saved) => {
      if (saved) void this.load();
    });
  }

  private patch(id: string, changes: Partial<Product>): void {
    this.products.update((list) => list.map((p) => (p.id === id ? { ...p, ...changes } : p)));
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      this.products.set(await this.catalog.listAdmin());
    } catch {
      this.error.set('No se pudieron cargar los productos.');
    } finally {
      this.loading.set(false);
    }
  }
}
