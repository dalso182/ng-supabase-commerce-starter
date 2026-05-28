import { toSignal } from '@angular/core/rxjs-interop';
import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { debounceTime } from 'rxjs';

import { MediaBrowserService, type MediaListing } from '../../../core/media/media-browser.service';

/** Max upload size accepted client-side (the PHP endpoint enforces the same). */
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

export type MediaPickerResult = { url: string; path: string; name: string } | null;

interface Crumb {
  readonly label: string;
  readonly path: string;
}

/**
 * Admin media picker: browse / upload / create-folder against the PHP endpoints
 * (see core/media/media-browser.service.ts + server/). Material dialog —
 * admin-only. Open it with `MatDialog.open(MediaPickerDialog)`; it closes with a
 * {@link MediaPickerResult}.
 */
@Component({
  selector: 'app-media-picker-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatTooltipModule,
  ],
  templateUrl: './media-picker-dialog.html',
  styleUrl: './media-picker-dialog.scss',
})
export class MediaPickerDialog {
  private readonly browser = inject(MediaBrowserService);
  private readonly dialogRef =
    inject<MatDialogRef<MediaPickerDialog, MediaPickerResult>>(MatDialogRef);

  protected readonly listing = signal<MediaListing | null>(null);
  protected readonly loading = signal(false);
  protected readonly uploading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly creatingFolder = signal(false);
  protected readonly recentlyUploaded = signal<string | null>(null);

  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly folderNameControl = new FormControl('', { nonNullable: true });
  private readonly searchValue = toSignal(this.searchControl.valueChanges.pipe(debounceTime(150)), {
    initialValue: '',
  });

  protected readonly crumbs = computed<Crumb[]>(() => {
    const path = this.listing()?.path ?? '';
    const crumbs: Crumb[] = [{ label: 'Raíz', path: '' }];
    if (!path) return crumbs;
    let acc = '';
    for (const part of path.split('/')) {
      acc = acc ? `${acc}/${part}` : part;
      crumbs.push({ label: part, path: acc });
    }
    return crumbs;
  });

  protected readonly visibleDirs = computed(() => {
    const list = this.listing();
    if (!list) return [];
    const q = this.searchValue().trim().toLowerCase();
    return q ? list.dirs.filter((d) => d.name.toLowerCase().includes(q)) : list.dirs;
  });

  protected readonly visibleFiles = computed(() => {
    const list = this.listing();
    if (!list) return [];
    const q = this.searchValue().trim().toLowerCase();
    return q ? list.files.filter((f) => f.name.toLowerCase().includes(q)) : list.files;
  });

  constructor() {
    this.navigate('');
  }

  protected async navigate(path: string): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.recentlyUploaded.set(null);
    try {
      const result = await this.browser.list(path);
      this.listing.set(result);
      this.searchControl.setValue('', { emitEvent: false });
    } catch (err) {
      this.errorMessage.set(this.toMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  protected goUp(): void {
    const parent = this.listing()?.parent;
    if (parent === null || parent === undefined) return;
    this.navigate(parent);
  }

  protected pick(file: { name: string; path: string; url: string }): void {
    this.dialogRef.close({ url: file.url, path: file.path, name: file.name });
  }

  protected async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      this.errorMessage.set('Solo se permiten imágenes.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      this.errorMessage.set('El archivo supera el límite de 8 MB.');
      return;
    }

    const folder = this.listing()?.path ?? '';
    this.uploading.set(true);
    this.errorMessage.set(null);
    try {
      const uploaded = await this.browser.upload(folder, file);
      await this.navigate(folder);
      this.recentlyUploaded.set(uploaded.path);
    } catch (err) {
      this.errorMessage.set(this.toMessage(err));
    } finally {
      this.uploading.set(false);
    }
  }

  protected async confirmNewFolder(): Promise<void> {
    const name = this.folderNameControl.value.trim();
    if (!name) return;
    const parent = this.listing()?.path ?? '';
    this.loading.set(true);
    this.errorMessage.set(null);
    try {
      await this.browser.createFolder(parent, name);
      this.folderNameControl.setValue('');
      this.creatingFolder.set(false);
      await this.navigate(parent);
    } catch (err) {
      this.errorMessage.set(this.toMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  protected cancelNewFolder(): void {
    this.folderNameControl.setValue('');
    this.creatingFolder.set(false);
  }

  protected onCancel(): void {
    this.dialogRef.close(null);
  }

  protected formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }

  private toMessage(err: unknown): string {
    if (err && typeof err === 'object' && 'message' in err) {
      return String((err as { message: unknown }).message);
    }
    return 'Error desconocido';
  }
}
