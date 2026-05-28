import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Simple surface container. Project any content inside.
 * Usage: `<app-card>…</app-card>`
 */
@Component({
  selector: 'app-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="card"><ng-content /></div>`,
  styleUrl: './card.scss',
})
export class Card {}
