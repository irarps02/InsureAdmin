import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { ApiError } from '../models';

export interface Toast {
  id: number;
  type: 'success' | 'danger' | 'warning' | 'info';
  message: string;
}

/** Shows short success / error messages in the top-right corner. */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  readonly toasts = signal<Toast[]>([]);
  private nextId = 1;

  success(message: string): void {
    this.push('success', message);
  }

  error(message: string): void {
    this.push('danger', message, 7000);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private push(type: Toast['type'], message: string, timeout = 4000): void {
    const id = this.nextId++;
    this.toasts.update((list) => [...list, { id, type, message }]);
    setTimeout(() => this.dismiss(id), timeout);
  }
}

export interface ConfirmRequest {
  title: string;
  message: string;
  confirmText: string;
  danger: boolean;
  resolve: (ok: boolean) => void;
}

/** Promise-based confirmation dialog rendered by <app-confirm-dialog>. */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly request = signal<ConfirmRequest | null>(null);

  ask(title: string, message: string, confirmText = 'Confirm', danger = true): Promise<boolean> {
    return new Promise((resolve) => {
      this.request.set({ title, message, confirmText, danger, resolve });
    });
  }

  close(ok: boolean): void {
    const req = this.request();
    this.request.set(null);
    req?.resolve(ok);
  }
}

/** Extracts a readable message from an HTTP error returned by the API. */
export function errorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'Cannot reach the server. Check that the Spring Boot API is running.';
    }
    const body = err.error as Partial<ApiError> | null;
    if (body?.fieldErrors && Object.keys(body.fieldErrors).length) {
      return `${body.message ?? 'Validation failed'}: ${Object.values(body.fieldErrors).join('; ')}`;
    }
    return body?.message ?? `${err.status} ${err.statusText}`;
  }
  return 'Unexpected error';
}

/** Copies server-side field errors onto matching form controls so they show next to the field. */
export function applyServerErrors(form: FormGroup, err: unknown): void {
  if (err instanceof HttpErrorResponse) {
    const fieldErrors = (err.error as Partial<ApiError> | null)?.fieldErrors ?? {};
    for (const [field, message] of Object.entries(fieldErrors)) {
      const control = form.get(field);
      if (control) {
        control.setErrors({ server: message });
        control.markAsTouched();
      }
    }
  }
}
