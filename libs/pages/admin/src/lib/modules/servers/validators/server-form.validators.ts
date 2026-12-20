import { AbstractControl, ValidationErrors, Validators } from '@angular/forms';

const MONGO_ID = /^[a-fA-F0-9]{24}$/;

export function mongoIdValidator(control: AbstractControl): ValidationErrors | null {
  if (!control.value) {
    return { mongoId: true };
  }

  return MONGO_ID.test(control.value) ? null : { mongoId: true };
}

export const requiredPortValidators = [Validators.required, Validators.min(1), Validators.max(65535)];

export function optionalPortValidator(control: AbstractControl): ValidationErrors | null {
  if (control.value === null || control.value === undefined || control.value === '') {
    return null;
  }

  const value = Number(control.value);

  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    return { port: true };
  }

  return null;
}

export function optionalClusterKeyValidator(control: AbstractControl): ValidationErrors | null {
  if (!control.value) {
    return null;
  }

  return String(control.value).includes(':') ? { clusterKey: true } : null;
}
