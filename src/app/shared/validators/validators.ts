import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Required, but treats whitespace-only strings as empty. */
export function trimmedRequired(control: AbstractControl): ValidationErrors | null {
  const value = typeof control.value === 'string' ? control.value.trim() : control.value;
  return value ? null : { required: true };
}

/** Lowercase kebab-case slug (e.g. `my-page-1`). */
export function slug(control: AbstractControl): ValidationErrors | null {
  const value = control.value as string | null;
  if (!value) return null;
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) ? null : { slug: true };
}

/** Cross-field: this control must equal the sibling control's value. */
export function matchControl(otherControlName: string): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const other = control.parent?.get(otherControlName);
    if (!other) return null;
    return control.value === other.value ? null : { mismatch: true };
  };
}
