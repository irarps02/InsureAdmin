import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { todayIso } from '../core/models';

/** Date (yyyy-MM-dd) must not be after today. */
export function notFutureDate(message = 'Date cannot be in the future'): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null =>
    control.value && control.value > todayIso() ? { notFuture: message } : null;
}

/** Date must be strictly before today. */
export function pastDate(message = 'Date must be in the past'): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null =>
    control.value && control.value >= todayIso() ? { past: message } : null;
}

/** Group validator: `laterField` must be after (or on/after) `earlierField`. */
export function dateOrder(earlierField: string, laterField: string, message: string, allowEqual = false): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const earlier = group.get(earlierField)?.value;
    const later = group.get(laterField)?.value;
    if (!earlier || !later) {
      return null;
    }
    const bad = allowEqual ? later < earlier : later <= earlier;
    return bad ? { dateOrder: message } : null;
  };
}
