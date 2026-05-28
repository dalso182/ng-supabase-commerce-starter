import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Inline message box. Project the message inside; pick a tone for the accent.
 * Usage: `<app-alert tone="error">Algo salió mal</app-alert>`
 */
@Component({
  selector: 'app-alert',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="alert" [class]="'alert--' + tone()" role="status"><ng-content /></div>`,
  styleUrl: './alert.scss',
})
export class Alert {
  readonly tone = input<'info' | 'success' | 'warning' | 'error'>('info');
}
