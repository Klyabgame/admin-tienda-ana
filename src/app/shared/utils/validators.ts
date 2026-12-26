import { AbstractControl, FormArray, ValidationErrors, ValidatorFn } from '@angular/forms';

export const MAX_MONEY = 99_999_999.99;
const CENTS = 100;
const IMAGE_PATTERN = /^(?:\/(?!\/)\S*|https:\/\/\S+)$/;

export function moneyValidator(allowNegative: boolean): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value: unknown = control.value;
    if (value === null || value === '') return null;
    if (typeof value !== 'number' || !Number.isFinite(value)) return { money: true };
    if (!allowNegative && value < 0) return { min: true };
    if (Math.abs(value) > MAX_MONEY) return { max: true };
    return Math.round(value * CENTS) / CENTS === value ? null : { decimals: true };
  };
}

export function imagePathValidator(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value ?? '');
  return IMAGE_PATTERN.test(value) ? null : { imagePath: true };
}

export function uniqueLabelsValidator(control: AbstractControl): ValidationErrors | null {
  const labels = (control as FormArray).controls.map((group) =>
    String(group.get('label')?.value ?? '').trim(),
  );
  return new Set(labels).size === labels.length ? null : { duplicateLabels: true };
}
