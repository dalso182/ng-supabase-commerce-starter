import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { CartService } from '../../../core/cart/cart.service';
import { CategoriesService } from '../../../core/catalog/categories.service';
import type { Category, Product, ProductSearchParams } from '../../../core/catalog/commerce.types';
import { CatalogService } from '../../../core/catalog/products.service';
import { formatMoney } from '../../../core/format/money';
import { ToastService } from '../../../core/overlay/toast.service';
import { SeoService } from '../../../core/seo/seo.service';
import { Alert } from '../../../shared/ui/alert/alert';
import { Button } from '../../../shared/ui/button/button';
import { Card } from '../../../shared/ui/card/card';
import { Spinner } from '../../../shared/ui/spinner/spinner';

type SortOption = NonNullable<ProductSearchParams['sort']>;

/** Storefront catalog: filterable product grid backed by CatalogService.search. */
@Component({
  selector: 'app-products',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, Alert, Button, Card, Spinner],
  templateUrl: './products.html',
  styleUrl: './products.scss',
})
export class Products {
  private readonly catalog = inject(CatalogService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);

  protected readonly products = signal<Product[]>([]);
  protected readonly categories = signal<Category[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  // Filter state (template-driven).
  protected q = '';
  protected categoryId = '';
  protected onSaleOnly = false;
  protected sort: SortOption = 'relevance';

  constructor() {
    inject(SeoService).set({ title: 'Productos', description: 'Explora nuestro catálogo.' });
    void this.loadCategories();
    void this.search();
  }

  protected money(amount: number): string {
    return formatMoney(amount);
  }

  protected async search(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      this.products.set(
        await this.catalog.search({
          q: this.q.trim() || undefined,
          categoryId: this.categoryId || null,
          onSaleOnly: this.onSaleOnly,
          sort: this.sort,
        }),
      );
    } catch {
      this.error.set('No se pudieron cargar los productos.');
    } finally {
      this.loading.set(false);
    }
  }

  protected addToCart(product: Product): void {
    this.cart.add({
      id: product.id,
      name: product.name,
      price: product.sale_price ?? product.price,
      imageUrl: product.image_url ?? undefined,
    });
    this.toast.success(`${product.name} agregado al carrito.`);
  }

  private async loadCategories(): Promise<void> {
    try {
      this.categories.set(await this.categoriesService.list({ activeOnly: true }));
    } catch {
      // Categories are a non-critical filter — ignore load failures.
    }
  }
}
