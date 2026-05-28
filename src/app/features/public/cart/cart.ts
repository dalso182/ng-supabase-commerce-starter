import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { CartService } from '../../../core/cart/cart.service';
import { formatMoney } from '../../../core/format/money';
import { SeoService } from '../../../core/seo/seo.service';
import { Button } from '../../../shared/ui/button/button';
import { Card } from '../../../shared/ui/card/card';

/**
 * Cart page. Reads/mutates the client-side {@link CartService}. The "demo"
 * button adds a sample line so the cart is testable before a real catalog
 * exists — remove it once products feed the cart (see the `stores` skill).
 */
@Component({
  selector: 'app-cart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, Card],
  templateUrl: './cart.html',
  styleUrl: './cart.scss',
})
export class Cart {
  protected readonly cart = inject(CartService);

  constructor() {
    inject(SeoService).set({ title: 'Carrito', description: 'Tu carrito de compras.' });
  }

  protected money(amount: number): string {
    return formatMoney(amount);
  }

  protected addSample(): void {
    const n = this.cart.items().length + 1;
    this.cart.add({ id: `demo-${Date.now()}`, name: `Artículo de ejemplo ${n}`, price: 9.99 });
  }
}
