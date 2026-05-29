import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  PLATFORM_ID,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../../core/auth/auth.service';
import { formatMoney } from '../../../core/format/money';
import { OrdersService, type OrderWithItems } from '../../../core/orders/orders.service';
import { SeoService } from '../../../core/seo/seo.service';
import { Alert } from '../../../shared/ui/alert/alert';
import { Button } from '../../../shared/ui/button/button';
import { Card } from '../../../shared/ui/card/card';
import { FormField } from '../../../shared/ui/form-field/form-field';
import { Spinner } from '../../../shared/ui/spinner/spinner';

/**
 * Order confirmation. The just-placed total arrives via router history.state;
 * signed-in buyers also get line items (getMyOrder), and guests can look the
 * order up by email (getGuestOrder).
 */
@Component({
  selector: 'app-order-confirmation',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, Alert, Button, Card, FormField, Spinner],
  templateUrl: './order-confirmation.html',
  styleUrl: './order-confirmation.scss',
})
export class OrderConfirmation {
  private readonly orders = inject(OrdersService);
  private readonly auth = inject(AuthService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly id = input.required<string>();

  protected readonly isSignedIn = this.auth.isSignedIn;
  protected readonly order = signal<OrderWithItems | null>(null);
  protected readonly placedTotal = signal<number | null>(null);
  protected readonly loading = signal(false);
  protected readonly lookupError = signal<string | null>(null);
  protected guestEmail = '';

  constructor() {
    inject(SeoService).set({ title: 'Tu pedido' });
    if (this.isBrowser) {
      const total = (history.state as { total?: number } | null)?.total;
      if (typeof total === 'number') this.placedTotal.set(total);
    }
    effect(() => {
      const id = this.id();
      if (this.auth.isSignedIn()) void this.loadMine(id);
    });
  }

  protected money(amount: number): string {
    return formatMoney(amount);
  }

  protected async lookupGuest(): Promise<void> {
    const email = this.guestEmail.trim();
    if (!email) return;
    this.loading.set(true);
    this.lookupError.set(null);
    try {
      const found = await this.orders.getGuestOrder(this.id(), email);
      if (found) this.order.set(found);
      else this.lookupError.set('No encontramos un pedido con ese correo.');
    } catch {
      this.lookupError.set('No se pudo consultar el pedido.');
    } finally {
      this.loading.set(false);
    }
  }

  private async loadMine(id: string): Promise<void> {
    this.loading.set(true);
    try {
      this.order.set(await this.orders.getMyOrder(id));
    } catch {
      // Non-fatal — the confirmation still shows the id + total.
    } finally {
      this.loading.set(false);
    }
  }
}
