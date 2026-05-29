import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { CartService } from '../../../core/cart/cart.service';
import type { Product } from '../../../core/catalog/commerce.types';
import { CatalogService } from '../../../core/catalog/products.service';
import { formatMoney } from '../../../core/format/money';
import { ToastService } from '../../../core/overlay/toast.service';
import { SeoService } from '../../../core/seo/seo.service';
import { Alert } from '../../../shared/ui/alert/alert';
import { Button } from '../../../shared/ui/button/button';
import { Card } from '../../../shared/ui/card/card';
import { Spinner } from '../../../shared/ui/spinner/spinner';

/** Product detail by slug. The `slug` route param binds via withComponentInputBinding. */
@Component({
  selector: 'app-product-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, Alert, Button, Card, Spinner],
  templateUrl: './product-detail.html',
  styleUrl: './product-detail.scss',
})
export class ProductDetail {
  private readonly catalog = inject(CatalogService);
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);
  private readonly seo = inject(SeoService);

  readonly slug = input.required<string>();

  protected readonly product = signal<Product | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected quantity = 1;

  constructor() {
    effect(() => {
      void this.load(this.slug());
    });
  }

  protected money(amount: number): string {
    return formatMoney(amount);
  }

  protected addToCart(): void {
    const p = this.product();
    if (!p) return;
    const qty = Math.max(1, Math.floor(this.quantity || 1));
    this.cart.add(
      {
        id: p.id,
        name: p.name,
        price: p.sale_price ?? p.price,
        imageUrl: p.image_url ?? undefined,
      },
      qty,
    );
    this.toast.success(`${p.name} agregado al carrito.`);
  }

  private async load(slug: string): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    this.quantity = 1;
    try {
      const product = await this.catalog.getBySlug(slug);
      this.product.set(product);
      if (product) {
        this.seo.set({ title: product.name, description: product.description ?? undefined });
      }
    } catch {
      this.error.set('No se pudo cargar el producto.');
    } finally {
      this.loading.set(false);
    }
  }
}
