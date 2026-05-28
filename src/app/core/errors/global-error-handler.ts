import { ErrorHandler, Injectable, inject } from '@angular/core';

import { ToastService } from '../overlay/toast.service';

/**
 * App-wide error handler: logs the error and surfaces a generic toast. Provided
 * in `app.config.ts`. Keep the user-facing message generic — specific errors
 * should be handled and messaged where they occur (e.g. auth in the login page).
 */
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly toast = inject(ToastService);

  handleError(error: unknown): void {
    console.error(error);
    this.toast.error('Ocurrió un error inesperado.');
  }
}
