import { Dialog, DialogConfig, DialogRef } from '@angular/cdk/dialog';
import { ComponentType } from '@angular/cdk/portal';
import { Injectable, inject } from '@angular/core';

/**
 * Thin wrapper over the CDK `Dialog` (NOT Angular Material) so modals are
 * available on the public site too. The dialog container is styled minimally in
 * `styles/_overlay.scss` — theme at handoff. Pass any standalone component.
 *
 * Usage: `const ref = dialog.open(MyDialog, { data }); ref.closed.subscribe(...)`.
 */
@Injectable({ providedIn: 'root' })
export class DialogService {
  private readonly dialog = inject(Dialog);

  open<R = unknown, C = unknown>(
    component: ComponentType<C>,
    config?: DialogConfig<unknown, DialogRef<R, C>>,
  ): DialogRef<R, C> {
    return this.dialog.open<R, unknown, C>(component, config);
  }
}
