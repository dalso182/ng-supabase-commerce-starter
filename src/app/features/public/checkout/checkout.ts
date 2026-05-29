import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { AuthService } from '../../../core/auth/auth.service';
import { CartService } from '../../../core/cart/cart.service';
import type { ShippingMethod } from '../../../core/catalog/commerce.types';
import { ShippingMethodsService } from '../../../core/catalog/shipping-methods.service';
import { formatMoney } from '../../../core/format/money';
import { OrdersService } from '../../../core/orders/orders.service';
import { ToastService } from '../../../core/overlay/toast.service';
import { SeoService } from '../../../core/seo/seo.service';
import { Alert } from '../../../shared/ui/alert/alert';
import { Button } from '../../../shared/ui/button/button';
import { Card } from '../../../shared/ui/card/card';
import { FormField } from '../../../shared/ui/form-field/form-field';
import { Spinner } from '../../../shared/ui/spinner/spinner';

/** Checkout form → place_order. The DB recomputes totals; this UI is display-only. */
@Component({
  selector: 'app-checkout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, Alert, Button, Card, FormField, Spinner],
  templateUrl: './checkout.html',
  styleUrl: './checkout.scss',
})
export class Checkout {
  protected readonly cart = inject(CartService);
  private readonly shipping = inject(ShippingMethodsService);
  private readonly orders = inject(OrdersService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly shippingMethods = signal<ShippingMethod[]>([]);
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);

  // Buyer form (template-driven).
  protected email = '';
  protected name = '';
  protected phone = '';
  protected address = '';
  protected shippingMethodId = '';
  protected notes = '';

  constructor() {
    inject(SeoService).set({ title: 'Finalizar compra' });
    if (this.cart.isEmpty()) {
      void this.router.navigateByUrl('/cart');
      return;
    }
    this.email = this.auth.currentUser()?.email ?? '';
    void this.loadShipping();
  }

  protected money(amount: number): string {
    return formatMoney(amount);
  }

  protected get selectedShipping(): ShippingMethod | undefined {
    return this.shippingMethods().find((m) => m.id === this.shippingMethodId);
  }

  protected get grandTotal(): number {
    return this.cart.total() + (this.selectedShipping?.price ?? 0);
  }

  protected async submit(): Promise<void> {
    const email = this.email.trim();
    if (!email) {
      this.error.set('El correo es obligatorio.');
      return;
    }
    this.submitting.set(true);
    this.error.set(null);
    const res = await this.orders.placeOrder({
      buyer: {
        email,
        name: this.name.trim() || undefined,
        phone: this.phone.trim() || undefined,
        address: this.address.trim() || undefined,
      },
      items: this.cart.items().map((i) => ({ product_id: i.id, quantity: i.quantity })),
      shipping_method_id: this.shippingMethodId || null,
      coupon_code: this.cart.appliedCoupon()?.code ?? null,
      payment_method: null,
      notes: this.notes.trim() || null,
    });
    this.submitting.set(false);
    if (!res.ok) {
      const message = this.orderErrorMessage(res.error);
      this.error.set(message);
      this.toast.error(message);
      return;
    }
    this.cart.clear();
    await this.router.navigate(['/order', res.order_id], { state: { total: res.total } });
  }

  private orderErrorMessage(code: string): string {
    switch (code) {
      case 'OUT_OF_STOCK':
        return 'Uno de los productos no tiene stock suficiente.';
      case 'PRODUCT_UNAVAILABLE':
        return 'Uno de los productos ya no está disponible.';
      case 'EMPTY_CART':
        return 'Tu carrito está vacío.';
      case 'EMAIL_REQUIRED':
        return 'El correo es obligatorio.';
      case 'BAD_SHIPPING':
        return 'El método de envío no es válido.';
      default:
        return 'No se pudo completar el pedido. Inténtalo de nuevo.';
    }
  }

  private async loadShipping(): Promise<void> {
    try {
      this.shippingMethods.set(await this.shipping.listActive());
    } catch {
      // Shipping methods are optional — ignore load failures.
    }
  }
}
