import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { couponErrorMessage } from '../../../core/catalog/coupon-errors';
import { CartService } from '../../../core/cart/cart.service';
import { formatMoney } from '../../../core/format/money';
import { SeoService } from '../../../core/seo/seo.service';
import { Alert } from '../../../shared/ui/alert/alert';
import { Button } from '../../../shared/ui/button/button';
import { Card } from '../../../shared/ui/card/card';
import { FormField } from '../../../shared/ui/form-field/form-field';

/**
 * Cart page. Reads/mutates {@link CartService} (dual-backend) and applies a
 * coupon via the validate_coupon RPC. "Finalizar compra" routes to /checkout.
 */
@Component({
  selector: 'app-cart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, Alert, Button, Card, FormField],
  templateUrl: './cart.html',
  styleUrl: './cart.scss',
})
export class Cart {
  protected readonly cart = inject(CartService);
  private readonly router = inject(Router);

  protected couponCode = '';
  protected readonly couponError = signal<string | null>(null);
  protected readonly applying = signal(false);

  constructor() {
    inject(SeoService).set({ title: 'Carrito', description: 'Tu carrito de compras.' });
  }

  protected money(amount: number): string {
    return formatMoney(amount);
  }

  protected async applyCoupon(): Promise<void> {
    const code = this.couponCode.trim();
    if (!code) return;
    this.applying.set(true);
    this.couponError.set(null);
    try {
      const res = await this.cart.applyCoupon(code);
      if (res.error) {
        this.couponError.set(couponErrorMessage(res.error, res.gap));
      } else {
        this.couponCode = '';
      }
    } finally {
      this.applying.set(false);
    }
  }

  protected removeCoupon(): void {
    this.cart.removeCoupon();
    this.couponError.set(null);
  }

  protected checkout(): void {
    void this.router.navigateByUrl('/checkout');
  }
}
