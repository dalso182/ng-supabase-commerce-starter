import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Basic button. Wraps a native `<button>` so type/disabled/submit behaviour is
 * preserved. Neutral styling driven by design tokens — no Angular Material.
 *
 * Usage: `<app-button variant="primary" type="submit" [block]="true">Texto</app-button>`
 */
@Component({
  selector: 'app-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.is-block]': 'block()' },
  template: `
    <button
      class="btn"
      [class]="'btn--' + variant()"
      [class.btn--block]="block()"
      [type]="type()"
      [disabled]="disabled()"
    >
      <ng-content />
    </button>
  `,
  styleUrl: './button.scss',
})
export class Button {
  readonly variant = input<'primary' | 'secondary' | 'ghost'>('primary');
  readonly type = input<'button' | 'submit'>('button');
  readonly disabled = input(false);
  readonly block = input(false);
}
