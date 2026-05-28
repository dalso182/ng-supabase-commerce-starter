import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Minimal CSS loading spinner. Usage: `<app-spinner [size]="16" />`
 */
@Component({
  selector: 'app-spinner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span
    class="spinner"
    [style.width.px]="size()"
    [style.height.px]="size()"
    role="status"
    aria-label="Cargando"
  ></span>`,
  styleUrl: './spinner.scss',
})
export class Spinner {
  readonly size = input(20);
}
