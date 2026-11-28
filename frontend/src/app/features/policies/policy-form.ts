import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Customer, InsuranceProduct, PolicyRequest, label, todayIso } from '../../core/models';
import { CustomerService, PolicyService, ProductService } from '../../core/services/api.services';
import { NotificationService, applyServerErrors, errorMessage } from '../../core/services/ui.services';
import { LoadingComponent, fieldError } from '../../shared/shared.components';
import { dateOrder } from '../../shared/validators';

@Component({
  selector: 'app-policy-form',
  imports: [ReactiveFormsModule, RouterLink, LoadingComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>{{ id() ? 'Edit policy ' + policyNumber() : 'Issue new policy' }}</h1>
        <div class="subtitle">Policy number is generated automatically</div>
      </div>
      <a class="btn btn-outline-secondary" [routerLink]="id() ? ['/policies', id()] : ['/policies']"><i class="bi bi-arrow-left me-1"></i>Back</a>
    </div>

    @if (loading()) {
      <app-loading />
    } @else {
      <form class="card" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="card-body row g-3">
          <div class="col-md-6">
            <label class="form-label required" for="customerId">Customer</label>
            <select id="customerId" class="form-select" formControlName="customerId" [class.is-invalid]="err('customerId')">
              <option [ngValue]="null">Select customer...</option>
              @for (c of customers(); track c.customerId) {
                <option [ngValue]="c.customerId">{{ c.customerCode }} - {{ c.fullName }}</option>
              }
            </select>
            <div class="invalid-feedback">{{ err('customerId') }}</div>
          </div>
          <div class="col-md-6">
            <label class="form-label required" for="productId">Insurance product</label>
            <select id="productId" class="form-select" formControlName="productId" [class.is-invalid]="err('productId')"
                    (change)="onProductChange()">
              <option [ngValue]="null">Select product...</option>
              @for (p of products(); track p.productId) {
                <option [ngValue]="p.productId" [disabled]="!p.active">
                  {{ p.productCode }} - {{ p.productName }} ({{ label(p.insuranceType) }}){{ p.active ? '' : ' - inactive' }}
                </option>
              }
            </select>
            <div class="invalid-feedback">{{ err('productId') }}</div>
          </div>
          <div class="col-md-3">
            <label class="form-label required" for="startDate">Start date</label>
            <input id="startDate" type="date" class="form-control" formControlName="startDate" [class.is-invalid]="err('startDate')" />
            <div class="invalid-feedback">{{ err('startDate') }}</div>
          </div>
          <div class="col-md-3">
            <label class="form-label required" for="endDate">End date</label>
            <input id="endDate" type="date" class="form-control" formControlName="endDate"
                   [class.is-invalid]="err('endDate') || periodError()" />
            <div class="invalid-feedback">{{ err('endDate') || periodError() }}</div>
          </div>
          <div class="col-md-3">
            <label class="form-label required" for="premiumAmount">Premium (INR)</label>
            <input id="premiumAmount" type="number" step="0.01" min="0.01" class="form-control" formControlName="premiumAmount"
                   [class.is-invalid]="err('premiumAmount')" />
            <div class="invalid-feedback">{{ err('premiumAmount') }}</div>
            <div class="form-text">Defaults to the product's base premium.</div>
          </div>
          <div class="col-md-3">
            <label class="form-label required" for="sumInsured">Sum insured (INR)</label>
            <input id="sumInsured" type="number" step="0.01" min="1" class="form-control" formControlName="sumInsured"
                   [class.is-invalid]="err('sumInsured')" />
            <div class="invalid-feedback">{{ err('sumInsured') }}</div>
          </div>
        </div>
        <div class="card-footer bg-white d-flex justify-content-end gap-2">
          <a class="btn btn-outline-secondary" [routerLink]="id() ? ['/policies', id()] : ['/policies']">Cancel</a>
          <button type="submit" class="btn btn-primary" [disabled]="saving()">
            @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
            {{ id() ? 'Save changes' : 'Issue policy' }}
          </button>
        </div>
      </form>
    }
  `,
})
export class PolicyFormPage implements OnInit {
  readonly id = input<string>();
  /** Optional ?customerId= query parameter to preselect the customer. */
  readonly customerId = input<string>();

  private readonly fb = inject(FormBuilder);
  private readonly api = inject(PolicyService);
  private readonly customerApi = inject(CustomerService);
  private readonly productApi = inject(ProductService);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly customers = signal<Customer[]>([]);
  protected readonly products = signal<InsuranceProduct[]>([]);
  protected readonly policyNumber = signal('');
  protected readonly label = label;

  protected readonly form = this.fb.group(
    {
      customerId: [null as number | null, Validators.required],
      productId: [null as number | null, Validators.required],
      startDate: [todayIso(), Validators.required],
      endDate: [oneYearFrom(todayIso()), Validators.required],
      premiumAmount: [null as number | null, [Validators.required, Validators.min(0.01)]],
      sumInsured: [null as number | null, [Validators.required, Validators.min(1)]],
    },
    { validators: dateOrder('startDate', 'endDate', 'End date must be after start date') },
  );

  ngOnInit(): void {
    forkJoin({ customers: this.customerApi.list(), products: this.productApi.list() }).subscribe({
      next: ({ customers, products }) => {
        this.customers.set(customers);
        this.products.set(products);
        const id = this.id();
        if (id) {
          this.api.get(+id).subscribe({
            next: (p) => {
              this.policyNumber.set(p.policyNumber);
              this.form.patchValue(p);
              this.loading.set(false);
            },
            error: (e) => {
              this.notify.error(errorMessage(e));
              this.router.navigate(['/policies']);
            },
          });
        } else {
          if (this.customerId()) {
            this.form.patchValue({ customerId: +this.customerId()! });
          }
          this.loading.set(false);
        }
      },
      error: (e) => {
        this.notify.error(errorMessage(e));
        this.loading.set(false);
      },
    });
  }

  err(name: string): string {
    return fieldError(this.form, name);
  }

  periodError(): string {
    const touched = this.form.get('endDate')?.touched || this.form.get('startDate')?.touched;
    return touched && this.form.errors?.['dateOrder'] ? this.form.errors['dateOrder'] : '';
  }

  onProductChange(): void {
    const product = this.products().find((p) => p.productId === this.form.value.productId);
    if (product && !this.form.value.premiumAmount) {
      this.form.patchValue({ premiumAmount: product.basePremium });
    }
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const v = this.form.getRawValue();
    const body: PolicyRequest = {
      customerId: v.customerId!,
      productId: v.productId!,
      startDate: v.startDate!,
      endDate: v.endDate!,
      premiumAmount: Number(v.premiumAmount),
      sumInsured: Number(v.sumInsured),
    };
    const id = this.id();
    (id ? this.api.update(+id, body) : this.api.create(body)).subscribe({
      next: (saved) => {
        this.notify.success(`Policy ${saved.policyNumber} saved`);
        this.router.navigate(['/policies', saved.policyId]);
      },
      error: (e) => {
        this.saving.set(false);
        applyServerErrors(this.form, e);
        this.notify.error(errorMessage(e));
      },
    });
  }
}

/** Default policy term: one year minus one day (e.g. 2026-01-01 -> 2026-12-31). */
function oneYearFrom(iso: string): string {
  const d = new Date(iso + 'T00:00:00');
  d.setFullYear(d.getFullYear() + 1);
  d.setDate(d.getDate() - 1);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
