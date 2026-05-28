import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';

import { ToastContainer } from './toast-container';

export type ToastTone = 'info' | 'success' | 'error';

export interface Toast {
  readonly id: number;
  readonly message: string;
  readonly tone: ToastTone;
}

/**
 * Lightweight toast/notification service built on the CDK overlay (no Angular
 * Material — safe on the public site). One overlay hosts a {@link ToastContainer}
 * that renders the `toasts` signal. Styling is minimal/neutral — theme at handoff.
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly overlay = inject(Overlay);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private overlayRef: OverlayRef | null = null;
  private nextId = 0;

  readonly toasts = signal<readonly Toast[]>([]);

  show(message: string, tone: ToastTone = 'info', durationMs = 4000): void {
    // No overlay on the server (prerender) — just log there.
    if (!this.isBrowser) {
      console.info(`[toast:${tone}] ${message}`);
      return;
    }
    this.ensureOverlay();
    const id = this.nextId++;
    this.toasts.update((list) => [...list, { id, message, tone }]);
    if (durationMs > 0) {
      setTimeout(() => this.dismiss(id), durationMs);
    }
  }

  info(message: string): void {
    this.show(message, 'info');
  }
  success(message: string): void {
    this.show(message, 'success');
  }
  error(message: string): void {
    this.show(message, 'error');
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private ensureOverlay(): void {
    if (this.overlayRef) return;
    this.overlayRef = this.overlay.create({
      positionStrategy: this.overlay.position().global().bottom('1rem').right('1rem'),
      hasBackdrop: false,
    });
    this.overlayRef.attach(new ComponentPortal(ToastContainer));
  }
}
