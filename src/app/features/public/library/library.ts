import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { SeoService } from '../../../core/seo/seo.service';
import { Alert } from '../../../shared/ui/alert/alert';
import { Button } from '../../../shared/ui/button/button';
import { Card } from '../../../shared/ui/card/card';
import { FormField } from '../../../shared/ui/form-field/form-field';
import { Spinner } from '../../../shared/ui/spinner/spinner';

/**
 * Component gallery / design reference (not linked in nav; reach it at /library).
 * Renders every shared UI primitive in its states plus token swatches, the type
 * scale, and elevation samples. This is the canvas for applying a brand at
 * handoff and verifying it at a glance. Custom + CDK only — no Angular Material.
 */
@Component({
  selector: 'app-library',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, FormField, Alert, Card, Spinner],
  templateUrl: './library.html',
  styleUrl: './library.scss',
})
export class Library {
  protected readonly colors = [
    'color-bg',
    'color-surface',
    'color-elevated',
    'color-text',
    'color-text-muted',
    'color-border',
    'color-accent',
    'color-accent-contrast',
    'color-danger',
    'color-success',
    'color-warning',
  ];

  protected readonly typeScale = [
    { label: '3xl', token: 'var(--font-size-3xl)' },
    { label: '2xl', token: 'var(--font-size-2xl)' },
    { label: 'xl', token: 'var(--font-size-xl)' },
    { label: 'lg', token: 'var(--font-size-lg)' },
    { label: 'base', token: 'var(--font-size-base)' },
    { label: 'sm', token: 'var(--font-size-sm)' },
    { label: 'xs', token: 'var(--font-size-xs)' },
  ];

  protected readonly shadows = ['shadow-1', 'shadow-2', 'shadow-3'];
  protected readonly variants = ['primary', 'secondary', 'ghost'] as const;
  protected readonly tones = ['info', 'success', 'warning', 'error'] as const;

  constructor() {
    inject(SeoService).set({
      title: 'Librería de componentes',
      description: 'Referencia de diseño: componentes y tokens.',
    });
  }
}
