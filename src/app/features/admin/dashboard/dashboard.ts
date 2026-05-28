import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';

import { MediaPickerDialog, type MediaPickerResult } from '../media/media-picker-dialog';

@Component({
  selector: 'app-admin-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule],
  template: `
    <h1>Panel</h1>
    <p>
      <button mat-flat-button type="button" (click)="pickMedia()">Seleccionar imagen</button>
    </p>
    @if (picked(); as p) {
      <p>
        Seleccionado: <code>{{ p.path }}</code>
      </p>
    }
  `,
})
export class Dashboard {
  private readonly dialog = inject(MatDialog);

  protected readonly picked = signal<{ url: string; path: string; name: string } | null>(null);

  protected pickMedia(): void {
    const ref = this.dialog.open<MediaPickerDialog, undefined, MediaPickerResult>(
      MediaPickerDialog,
      { width: '720px', maxWidth: '95vw' },
    );
    ref.afterClosed().subscribe((result) => {
      if (result) this.picked.set(result);
    });
  }
}
