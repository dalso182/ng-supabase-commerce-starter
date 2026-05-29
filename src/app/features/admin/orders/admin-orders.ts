import { DatePipe, isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, PLATFORM_ID, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';

import type { Order, OrderStatus } from '../../../core/catalog/commerce.types';
import { formatMoney } from '../../../core/format/money';
import { OrdersService } from '../../../core/orders/orders.service';
import { ToastService } from '../../../core/overlay/toast.service';

const STATUSES: OrderStatus[] = ['pending', 'paid', 'shipped', 'completed', 'cancelled'];

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pendiente',
  paid: 'Pagado',
  shipped: 'Enviado',
  completed: 'Completado',
  cancelled: 'Cancelado',
};

/** Admin order queue: filter by status, change status, cancel (restocks). */
@Component({
  selector: 'app-admin-orders',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    MatButtonModule,
    MatButtonToggleModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTableModule,
  ],
  templateUrl: './admin-orders.html',
  styleUrl: './admin-orders.scss',
})
export class AdminOrders {
  private readonly orders = inject(OrdersService);
  private readonly toast = inject(ToastService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  protected readonly statuses = STATUSES;
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly rows = signal<Order[]>([]);
  protected readonly counts = signal<Partial<Record<OrderStatus, number>>>({});
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly filter = signal<OrderStatus | 'all'>('all');
  protected readonly columns: string[] = ['created_at', 'customer', 'total', 'status', 'actions'];

  constructor() {
    void this.load();
  }

  protected money(amount: number): string {
    return formatMoney(amount);
  }

  protected setFilter(value: OrderStatus | 'all'): void {
    this.filter.set(value);
    void this.load();
  }

  protected async changeStatus(order: Order, status: OrderStatus): Promise<void> {
    try {
      await this.orders.updateStatus(order.id, status);
      this.patch(order.id, { status });
      void this.refreshCounts();
    } catch {
      this.toast.error('No se pudo actualizar el estado.');
    }
  }

  protected async cancel(order: Order): Promise<void> {
    if (this.isBrowser && !window.confirm('¿Cancelar este pedido y reponer el stock?')) return;
    const res = await this.orders.cancelOrder(order.id);
    if (!res.ok) {
      this.toast.error('No se pudo cancelar el pedido.');
      return;
    }
    this.patch(order.id, { status: 'cancelled' });
    void this.refreshCounts();
  }

  private patch(id: string, changes: Partial<Order>): void {
    this.rows.update((list) => list.map((o) => (o.id === id ? { ...o, ...changes } : o)));
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    const status = this.filter();
    try {
      this.rows.set(await this.orders.getAdminOrders(status === 'all' ? {} : { status }));
      await this.refreshCounts();
    } catch {
      this.error.set('No se pudieron cargar los pedidos.');
    } finally {
      this.loading.set(false);
    }
  }

  private async refreshCounts(): Promise<void> {
    try {
      this.counts.set(await this.orders.getStatusCounts());
    } catch {
      // Counts are a non-critical decoration — ignore failures.
    }
  }
}
