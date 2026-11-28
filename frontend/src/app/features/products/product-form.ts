import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { INSURANCE_TYPES, InsuranceType, ProductRequest, label } from '../../core/models';
import { ProductService } from '../../core/services/api.services';
import { NotificationService, applyServerErrors, errorMessage } from '../../core/services/ui.services';
import { LoadingComponent, fieldError } from '../../shared/shared.components';

@Component({
  selector: 'app-product-form',
  imports: [ReactiveFormsModule, RouterLink, LoadingComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>{{ id() ? 'Edit product' : 'New product' }}</h1>
        <div class="subtitle">Fields marked * are mandatory</div>
      </div>
      <a class="btn btn-outline-secondary" routerLink="/products"><i class="bi bi-arrow-left me-1"></i>Back</a>
    </div>

    @if (loading()) {
      <app-loading />
    } @else {
      <form class="card" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="card-body row g-3">
          <div class="col-md-4">
            <label class="form-label required" for="productCode">Product code</label>
            <input id="productCode" class="form-control text-uppercase" formControlName="productCode" placeholder="HLT-002"
                   [class.is-invalid]="err('productCode')" />
            <div class="invalid-feedback">{{ err('productCode') }}</div>
          </div>
          <div class="col-md-8">
            <label class="form-label required" for="productName">Product name</label>
            <input id="productName" class="form-control" formControlName="productName" [class.is-invalid]="err('productName')" />
            <div class="invalid-feedback">{{ err('productName') }}</div>
          </div>
          <div class="col-md-4">
            <label class="form-label required" for="insuranceType">Insurance type</label>
            <select id="insuranceType" class="form-select" formControlName="insuranceType" [class.is-invalid]="err('insuranceType')">
              <option value="">Select...</option>
              @for (t of types; track t) { <option [value]="t">{{ label(t) }}</option> }
            </select>
            <div class="invalid-feedback">{{ err('insuranceType') }}</div>
          </div>
          <div class="col-md-4">
            <label class="form-label required" for="basePremium">Base premium (INR)</label>
            <input id="basePremium" type="number" step="0.01" min="0.01" class="form-control" formControlName="basePremium"
                   [class.is-invalid]="err('basePremium')" />
            <div class="invalid-feedback">{{ err('basePremium') }}</div>
          </div>
          <div class="col-md-4 d-flex align-items-end">
            <div class="form-check form-switch mb-2">
              <input id="active" class="form-check-input" type="checkbox" formControlName="active" />
              <label class="form-check-label" for="active">Active (available for new policies)</label>
            </div>
          </div>
          <div class="col-12">
            <label class="form-label" for="description">Description</label>
            <textarea id="description" rows="3" class="form-control" formControlName="description" [class.is-invalid]="err('description')"></textarea>
            <div class="invalid-feedback">{{ err('description') }}</div>
          </div>
        </div>
        <div class="card-footer bg-white d-flex justify-content-end gap-2">
          <a class="btn btn-outline-secondary" routerLink="/products">Cancel</a>
          <button type="submit" class="btn btn-primary" [disabled]="saving()">
            @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
            Save product
          </button>
        </div>
      </form>
    }
  `,
})
export class ProductFormPage implements OnInit {
  readonly id = input<string>();

  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ProductService);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly types = INSURANCE_TYPES;
  protected readonly label = label;

  protected readonly form = this.fb.nonNullable.group({
    productCode: ['', [Validators.required, Validators.maxLength(20), Validators.pattern(/^[A-Za-z0-9-]+$/)]],
    productName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    insuranceType: ['' as InsuranceType | '', Validators.required],
    description: ['', Validators.maxLength(500)],
    basePremium: [null as number | null, [Validators.required, Validators.min(0.01), Validators.max(9999999999.99)]],
    active: [true],
  });

  ngOnInit(): void {
    const id = this.id();
    if (id) {
      this.loading.set(true);
      this.api.get(+id).subscribe({
        next: (p) => {
          this.form.patchValue({ ...p, description: p.description ?? '' });
          this.loading.set(false);
        },
        error: (e) => {
          this.notify.error(errorMessage(e));
          this.router.navigate(['/products']);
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
    const v = this.form.getRawValue();
    const body: ProductRequest = {
      productCode: v.productCode,
      productName: v.productName,
      insuranceType: v.insuranceType as InsuranceType,
      description: v.description || null,
      basePremium: Number(v.basePremium),
      active: v.active,
    };
    const id = this.id();
    (id ? this.api.update(+id, body) : this.api.create(body)).subscribe({
      next: (saved) => {
        this.notify.success(`Product ${saved.productCode} saved`);
        this.router.navigate(['/products']);
      },
      error: (e) => {
        this.saving.set(false);
        applyServerErrors(this.form, e);
        this.notify.error(errorMessage(e));
      },
    });
  }
}
