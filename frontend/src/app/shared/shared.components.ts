import { Component, computed, inject, input } from '@angular/core';
import { AbstractControl, FormGroup } from '@angular/forms';
import { label } from '../core/models';
import { ConfirmService, NotificationService } from '../core/services/ui.services';

/** Coloured badge for any policy / claim / document status or boolean flag. */
@Component({
  selector: 'app-status-badge',
  template: `<span class="badge rounded-pill" [class]="cssClass()">{{ text() }}</span>`,
})
export class StatusBadgeComponent {
  readonly status = input.required<string>();

  readonly text = computed(() => label(this.status()));

  readonly cssClass = computed(() => {
    switch (this.status()) {
      case 'ACTIVE': case 'APPROVED': case 'VERIFIED': case 'SETTLED':
        return 'text-bg-success';
      case 'PENDING_DOCUMENTS': case 'PENDING': case 'UNDER_REVIEW':
        return 'text-bg-warning';
      case 'REGISTERED': case 'RENEWED':
        return 'text-bg-info';
      case 'REJECTED': case 'CANCELLED':
        return 'text-bg-danger';
      default:
        return 'text-bg-secondary';
    }
  });
}

/** Modal confirmation dialog driven by ConfirmService. */
@Component({
  selector: 'app-confirm-dialog',
  template: `
    @if (confirm.request(); as req) {
      <div class="modal-backdrop fade show"></div>
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title">{{ req.title }}</h5>
              <button type="button" class="btn-close" aria-label="Close" (click)="confirm.close(false)"></button>
            </div>
            <div class="modal-body"><p class="mb-0">{{ req.message }}</p></div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline-secondary" (click)="confirm.close(false)">Cancel</button>
              <button type="button" class="btn" [class.btn-danger]="req.danger" [class.btn-primary]="!req.danger"
                      (click)="confirm.close(true)">{{ req.confirmText }}</button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmDialogComponent {
  protected readonly confirm = inject(ConfirmService);
}

/** Stack of toast notifications. */
@Component({
  selector: 'app-toast-container',
  template: `
    <div class="toast-container position-fixed top-0 end-0 p-3">
      @for (t of notifications.toasts(); track t.id) {
        <div class="toast show align-items-center border-0" [class]="'text-bg-' + t.type" role="alert">
          <div class="d-flex">
            <div class="toast-body">{{ t.message }}</div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" aria-label="Close"
                    (click)="notifications.dismiss(t.id)"></button>
          </div>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  protected readonly notifications = inject(NotificationService);
}

/** Centered spinner used while data is loading. */
@Component({
  selector: 'app-loading',
  template: `<div class="text-center py-5 text-muted"><div class="spinner-border spinner-border-sm me-2"></div>Loading...</div>`,
})
export class LoadingComponent {}

const MESSAGES: Record<string, (e: any) => string> = {
  required: () => 'This field is required',
  email: () => 'Enter a valid email address',
  minlength: (e) => `Minimum ${e.requiredLength} characters`,
  maxlength: (e) => `Maximum ${e.requiredLength} characters`,
  min: (e) => `Must be at least ${e.min}`,
  max: (e) => `Must be at most ${e.max}`,
  pattern: () => 'Invalid format',
};

/**
 * Returns the first validation message for a form control once it has been touched,
 * or '' when the control is valid. Custom validators return { key: 'message' }.
 */
export function fieldError(form: FormGroup, name: string): string {
  const control: AbstractControl | null = form.get(name);
  if (!control || !control.errors || !(control.touched || control.dirty)) {
    return '';
  }
  const [key, value] = Object.entries(control.errors)[0];
  if (MESSAGES[key]) {
    return MESSAGES[key](value);
  }
  return typeof value === 'string' ? value : 'Invalid value';
}
