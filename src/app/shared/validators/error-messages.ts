import { ValidationErrors } from '@angular/forms';

/** Maps Angular validation error keys to user-facing Spanish messages. */
const MESSAGES: Record<string, (detail?: unknown) => string> = {
  required: () => 'Este campo es obligatorio.',
  email: () => 'Correo no válido.',
  minlength: (d) =>
    `Mínimo ${(d as { requiredLength?: number })?.requiredLength ?? ''} caracteres.`,
  maxlength: (d) =>
    `Máximo ${(d as { requiredLength?: number })?.requiredLength ?? ''} caracteres.`,
  slug: () => 'Usa minúsculas, números y guiones.',
  mismatch: () => 'Los valores no coinciden.',
};

/** First error of a control as a friendly message, or null if valid. */
export function firstErrorMessage(errors: ValidationErrors | null | undefined): string | null {
  if (!errors) return null;
  const key = Object.keys(errors)[0];
  if (!key) return null;
  const build = MESSAGES[key];
  return build ? build(errors[key]) : 'Valor no válido.';
}
