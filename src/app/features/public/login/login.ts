import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { AuthService } from '../../../core/auth/auth.service';
import { ToastService } from '../../../core/overlay/toast.service';
import { Alert } from '../../../shared/ui/alert/alert';
import { Button } from '../../../shared/ui/button/button';
import { Card } from '../../../shared/ui/card/card';
import { FormField } from '../../../shared/ui/form-field/form-field';
import { Spinner } from '../../../shared/ui/spinner/spinner';

type Mode = 'signin' | 'signup' | 'magic' | 'reset';

/**
 * Custom (no Material) auth page. Drives {@link AuthService} for email/password
 * sign-in + sign-up, passwordless magic-link, password reset, and Google OAuth.
 * Lazy-loaded so supabase-js stays out of the public initial bundle.
 */
@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, Card, FormField, Button, Alert, Spinner],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly mode = signal<Mode>('signin');
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);

  // Form fields (collected on submit; not reactive in the view).
  protected email = '';
  protected password = '';
  protected displayName = '';

  protected readonly title = computed(() => {
    switch (this.mode()) {
      case 'signup':
        return 'Crear cuenta';
      case 'magic':
        return 'Enlace de acceso';
      case 'reset':
        return 'Restablecer contraseña';
      default:
        return 'Iniciar sesión';
    }
  });

  protected readonly submitLabel = computed(() => {
    switch (this.mode()) {
      case 'signup':
        return 'Crear cuenta';
      case 'magic':
        return 'Enviar enlace';
      case 'reset':
        return 'Enviar correo';
      default:
        return 'Entrar';
    }
  });

  protected setMode(mode: Mode): void {
    this.mode.set(mode);
    this.error.set(null);
    this.notice.set(null);
  }

  protected async submit(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    this.notice.set(null);
    try {
      const mode = this.mode();
      let result;
      switch (mode) {
        case 'signin':
          result = await this.auth.signInWithPassword(this.email, this.password);
          break;
        case 'signup':
          result = await this.auth.signUpWithPassword(this.email, this.password, this.displayName);
          break;
        case 'magic':
          result = await this.auth.signInWithMagicLink(this.email);
          break;
        case 'reset':
          result = await this.auth.resetPassword(this.email);
          break;
      }

      if (result.error) {
        this.error.set(result.error);
        this.toast.error(result.error);
        return;
      }

      switch (mode) {
        case 'signin':
          await this.router.navigateByUrl('/');
          break;
        case 'signup':
          this.setNotice('Cuenta creada. Si se requiere confirmación, revisa tu correo.');
          break;
        case 'magic':
          this.setNotice('Te enviamos un enlace de acceso. Revisa tu correo.');
          break;
        case 'reset':
          this.setNotice('Te enviamos un correo para restablecer tu contraseña.');
          break;
      }
    } finally {
      this.loading.set(false);
    }
  }

  protected async google(): Promise<void> {
    this.error.set(null);
    const { error } = await this.auth.signInWithGoogle();
    if (error) {
      this.error.set(error);
      this.toast.error(error);
    }
  }

  private setNotice(message: string): void {
    this.notice.set(message);
    this.toast.success(message);
  }
}
