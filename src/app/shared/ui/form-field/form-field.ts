import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Labelled form-field wrapper. Project a native control (`input`/`select`/
 * `textarea`) inside; the field renders the label plus an optional hint/error
 * and styles the projected control. No Angular Material.
 *
 * Usage:
 *   <app-form-field label="Correo" [error]="emailError()">
 *     <input type="email" [(ngModel)]="email" />
 *   </app-form-field>
 */
@Component({
  selector: 'app-form-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- The control is projected via <ng-content>, implicitly associated by nesting. -->
    <!-- eslint-disable-next-line @angular-eslint/template/label-has-associated-control -->
    <label class="field">
      @if (label()) {
        <span class="field__label">{{ label() }}</span>
      }
      <ng-content />
      @if (error()) {
        <span class="field__error">{{ error() }}</span>
      } @else if (hint()) {
        <span class="field__hint">{{ hint() }}</span>
      }
    </label>
  `,
  styleUrl: './form-field.scss',
})
export class FormField {
  readonly label = input<string>();
  readonly hint = input<string>();
  readonly error = input<string | null>(null);
}
