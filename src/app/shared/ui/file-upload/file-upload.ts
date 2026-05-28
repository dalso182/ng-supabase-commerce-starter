import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';

import { Button } from '../button/button';

/**
 * Minimal file-picker control (behavior only — theme at handoff). Opens a native
 * file input and emits the chosen `File`. Pair with {@link SupabaseStorageService}
 * (or the admin media picker) to actually upload.
 */
@Component({
  selector: 'app-file-upload',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button],
  template: `
    <input #input type="file" hidden [accept]="accept()" (change)="onChange($event)" />
    <app-button variant="secondary" (click)="input.click()">{{ label() }}</app-button>
    @if (fileName()) {
      <span class="file-upload__name">{{ fileName() }}</span>
    }
  `,
  styleUrl: './file-upload.scss',
})
export class FileUpload {
  readonly accept = input('image/*');
  readonly label = input('Seleccionar archivo');
  readonly selected = output<File>();

  protected readonly fileName = signal<string | null>(null);

  protected onChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // allow re-picking the same file
    if (file) {
      this.fileName.set(file.name);
      this.selected.emit(file);
    }
  }
}
