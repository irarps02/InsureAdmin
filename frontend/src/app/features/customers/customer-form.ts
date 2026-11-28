import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CustomerRequest } from '../../core/models';
import { CustomerService } from '../../core/services/api.services';
import { NotificationService, applyServerErrors, errorMessage } from '../../core/services/ui.services';
import { LoadingComponent, fieldError } from '../../shared/shared.components';
import { pastDate } from '../../shared/validators';

@Component({
  selector: 'app-customer-form',
  imports: [ReactiveFormsModule, RouterLink, LoadingComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>{{ id() ? 'Edit customer' : 'New customer' }}</h1>
        <div class="subtitle">Fields marked * are mandatory</div>
      </div>
      <a class="btn btn-outline-secondary" routerLink="/customers"><i class="bi bi-arrow-left me-1"></i>Back</a>
    </div>

    @if (loading()) {
      <app-loading />
    } @else {
      <form class="card" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="card-body row g-3">
          <div class="col-md-4">
            <label class="form-label required" for="customerCode">Customer code</label>
            <input id="customerCode" class="form-control text-uppercase" formControlName="customerCode" placeholder="CUST-006"
                   [class.is-invalid]="err('customerCode')" />
            <div class="invalid-feedback">{{ err('customerCode') }}</div>
          </div>
          <div class="col-md-8">
            <label class="form-label required" for="fullName">Full name</label>
            <input id="fullName" class="form-control" formControlName="fullName" [class.is-invalid]="err('fullName')" />
            <div class="invalid-feedback">{{ err('fullName') }}</div>
          </div>
          <div class="col-md-4">
            <label class="form-label required" for="dateOfBirth">Date of birth</label>
            <input id="dateOfBirth" type="date" class="form-control" formControlName="dateOfBirth" [class.is-invalid]="err('dateOfBirth')" />
            <div class="invalid-feedback">{{ err('dateOfBirth') }}</div>
            <div class="form-text">Customer must be 18-100 years old.</div>
          </div>
          <div class="col-md-4">
            <label class="form-label required" for="phone">Phone</label>
            <input id="phone" class="form-control" formControlName="phone" placeholder="9876543210" [class.is-invalid]="err('phone')" />
            <div class="invalid-feedback">{{ err('phone') }}</div>
          </div>
          <div class="col-md-4">
            <label class="form-label required" for="email">Email</label>
            <input id="email" type="email" class="form-control" formControlName="email" [class.is-invalid]="err('email')" />
            <div class="invalid-feedback">{{ err('email') }}</div>
          </div>
          <div class="col-12">
            <label class="form-label" for="address">Address</label>
            <textarea id="address" rows="2" class="form-control" formControlName="address" [class.is-invalid]="err('address')"></textarea>
            <div class="invalid-feedback">{{ err('address') }}</div>
          </div>
        </div>
        <div class="card-footer bg-white d-flex justify-content-end gap-2">
          <a class="btn btn-outline-secondary" routerLink="/customers">Cancel</a>
          <button type="submit" class="btn btn-primary" [disabled]="saving()">
            @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
            Save customer
          </button>
        </div>
      </form>
    }
  `,
})
export class CustomerFormPage implements OnInit {
  /** Route parameter (bound automatically by the router). */
  readonly id = input<string>();

  private readonly fb = inject(FormBuilder);
  private readonly api = inject(CustomerService);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    customerCode: ['', [Validators.required, Validators.maxLength(20), Validators.pattern(/^[A-Za-z0-9-]+$/)]],
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    dateOfBirth: ['', [Validators.required, pastDate()]],
    phone: ['', [Validators.required, Validators.pattern(/^\+?[0-9]{10,14}$/)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
    address: ['', [Validators.maxLength(255)]],
  });

  ngOnInit(): void {
    const id = this.id();
    if (id) {
      this.loading.set(true);
      this.api.get(+id).subscribe({
        next: (c) => {
          this.form.patchValue({ ...c, address: c.address ?? '' });
          this.loading.set(false);
        },
        error: (e) => {
          this.notify.error(errorMessage(e));
          this.router.navigate(['/customers']);
        },
      });
    }
  }

  err(name: string): string {
    return fieldError(this.form, name);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const body: CustomerRequest = { ...this.form.getRawValue(), address: this.form.value.address || null };
    const id = this.id();
    const request$ = id ? this.api.update(+id, body) : this.api.create(body);
    request$.subscribe({
      next: (saved) => {
        this.notify.success(`Customer ${saved.customerCode} saved`);
        this.router.navigate(['/customers', saved.customerId]);
      },
      error: (e) => {
        this.saving.set(false);
        applyServerErrors(this.form, e);
        this.notify.error(errorMessage(e));
      },
    });
  }
}
