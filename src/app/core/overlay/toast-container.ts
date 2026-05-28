import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ToastService } from './toast.service';

/** Renders the active toasts. Attached to a CDK overlay by {@link ToastService}. */
@Component({
  selector: 'app-toast-container',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (t of toasts(); track t.id) {
      <div class="toast" [class]="'toast--' + t.tone" role="status">
        <span class="toast__message">{{ t.message }}</span>
        <button class="toast__close" type="button" aria-label="Cerrar" (click)="dismiss(t.id)">
          &times;
        </button>
      </div>
    }
  `,
  styleUrl: './toast-container.scss',
})
export class ToastContainer {
  private readonly svc = inject(ToastService);
  protected readonly toasts = this.svc.toasts;

  protected dismiss(id: number): void {
    this.svc.dismiss(id);
  }
}
