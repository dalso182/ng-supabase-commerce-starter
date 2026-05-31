import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTableModule } from '@angular/material/table';

import type { Category } from '../../../core/catalog/commerce.types';
import { CategoriesService } from '../../../core/catalog/categories.service';
import { ToastService } from '../../../core/overlay/toast.service';
import { CategoryEditorDialog } from './category-editor-dialog';

@Component({
  selector: 'app-admin-categories',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatProgressBarModule, MatSlideToggleModule, MatTableModule],
  templateUrl: './admin-categories.html',
  styleUrl: './admin-categories.scss',
})
export class AdminCategories {
  private readonly categories = inject(CategoriesService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);

  protected readonly items = signal<Category[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly columns: string[] = ['slug', 'name', 'sort_order', 'active', 'actions'];

  constructor() {
    void this.load();
  }

  protected create(): void {
    this.openEditor(null);
  }

  protected edit(category: Category): void {
    this.openEditor(category);
  }

  protected async toggleActive(category: Category, active: boolean): Promise<void> {
    try {
      await this.categories.setActive(category.id, active);
      this.patch(category.id, { active });
    } catch {
      this.toast.error('No se pudo actualizar la categoría.');
    }
  }

  private openEditor(category: Category | null): void {
    const ref = this.dialog.open<CategoryEditorDialog, Category | null, Category>(
      CategoryEditorDialog,
      { data: category, width: '480px', maxWidth: '95vw', autoFocus: false },
    );
    ref.afterClosed().subscribe((saved) => {
      if (saved) void this.load();
    });
  }

  private patch(id: string, changes: Partial<Category>): void {
    this.items.update((list) => list.map((c) => (c.id === id ? { ...c, ...changes } : c)));
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      this.items.set(await this.categories.list());
    } catch {
      this.error.set('No se pudieron cargar las categorías.');
    } finally {
      this.loading.set(false);
    }
  }
}
