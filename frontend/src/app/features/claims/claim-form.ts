import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ClaimRequest, Policy, todayIso } from '../../core/models';
import { ClaimService, PolicyService } from '../../core/services/api.services';
import { NotificationService, applyServerErrors, errorMessage } from '../../core/services/ui.services';
import { LoadingComponent, StatusBadgeComponent, fieldError } from '../../shared/shared.components';
import { dateOrder, notFutureDate } from '../../shared/validators';

@Component({
  selector: 'app-claim-form',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, CurrencyPipe, LoadingComponent, StatusBadgeComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>{{ id() ? 'Edit claim ' + claimNumber() : 'Register claim' }}</h1>
        <div class="subtitle">The incident date must fall within the policy period</div>
      </div>
      <a class="btn btn-outline-secondary" [routerLink]="id() ? ['/claims', id()] : ['/claims']"><i class="bi bi-arrow-left me-1"></i>Back</a>
    </div>

    @if (loading()) {
      <app-loading />
    } @else {
      <form class="card" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="card-body row g-3">
          <div class="col-md-6">
            <label class="form-label required" for="policyId">Policy</label>
            <select id="policyId" class="form-select" formControlName="policyId" [class.is-invalid]="err('policyId')">
              <option [ngValue]="null">Select policy...</option>
              @for (p of policies(); track p.policyId) {
                <option [ngValue]="p.policyId">{{ p.policyNumber }} - {{ p.customerName }} ({{ p.productName }})</option>
              }
            </select>
            <div class="invalid-feedback">{{ err('policyId') }}</div>
          </div>
          <div class="col-md-6">
            @if (selectedPolicy(); as sp) {
              <div class="alert alert-light border mb-0 py-2 small">
                <div><strong>Policy period:</strong> {{ sp.startDate | date: 'dd MMM yyyy' }} to {{ sp.endDate | date: 'dd MMM yyyy' }}
                  <app-status-badge [status]="sp.policyStatus" /></div>
                <div><strong>Sum insured:</strong> {{ sp.sumInsured | currency: 'INR' : 'symbol' : '1.0-0' }}</div>
              </div>
            }
          </div>
          <div class="col-md-3">
            <label class="form-label required" for="incidentDate">Incident date</label>
            <input id="incidentDate" type="date" class="form-control" formControlName="incidentDate" [max]="today"
                   [class.is-invalid]="err('incidentDate')" />
            <div class="invalid-feedback">{{ err('incidentDate') }}</div>
          </div>
          <div class="col-md-3">
            <label class="form-label required" for="claimDate">Claim date</label>
            <input id="claimDate" type="date" class="form-control" formControlName="claimDate" [max]="today"
                   [class.is-invalid]="err('claimDate') || orderError()" />
            <div class="invalid-feedback">{{ err('claimDate') || orderError() }}</div>
          </div>
          <div class="col-md-3">
            <label class="form-label required" for="claimedAmount">Claimed amount (INR)</label>
            <input id="claimedAmount" type="number" min="0.01" step="0.01" class="form-control" formControlName="claimedAmount"
                   [class.is-invalid]="err('claimedAmount')" />
            <div class="invalid-feedback">{{ err('claimedAmount') }}</div>
          </div>
          <div class="col-12">
            @if (policyWarning(); as w) {
              <div class="alert alert-warning py-2 small mb-0"><i class="bi bi-exclamation-triangle me-1"></i>{{ w }}
                The server will reject this claim.</div>
            }
          </div>
          <div class="col-12">
            <label class="form-label" for="remarks">Remarks</label>
            <textarea id="remarks" rows="2" class="form-control" formControlName="remarks" placeholder="Brief description of the incident"
                      [class.is-invalid]="err('remarks')"></textarea>
            <div class="invalid-feedback">{{ err('remarks') }}</div>
          </div>
        </div>
        <div class="card-footer bg-white d-flex justify-content-end gap-2">
          <a class="btn btn-outline-secondary" [routerLink]="id() ? ['/claims', id()] : ['/claims']">Cancel</a>
          <button type="submit" class="btn btn-primary" [disabled]="saving()">
            @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
            {{ id() ? 'Save changes' : 'Register claim' }}
          </button>
        </div>
      </form>
    }
  `,
})
export class ClaimFormPage implements OnInit {
  readonly id = input<string>();
  /** Optional ?policyId= query parameter to preselect the policy. */
  readonly policyId = input<string>();

  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ClaimService);
  private readonly policyApi = inject(PolicyService);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly policies = signal<Policy[]>([]);
  protected readonly claimNumber = signal('');
  protected readonly today = todayIso();

  protected readonly form = this.fb.group(
    {
      policyId: [null as number | null, Validators.required],
      incidentDate: ['', [Validators.required, notFutureDate()]],
      claimDate: [todayIso(), [Validators.required, notFutureDate()]],
      claimedAmount: [null as number | null, [Validators.required, Validators.min(0.01)]],
      remarks: ['', Validators.maxLength(500)],
    },
    { validators: dateOrder('incidentDate', 'claimDate', 'Claim date cannot be before the incident date', true) },
  );

  ngOnInit(): void {
    this.policyApi.list().subscribe({
      next: (list) => {
        this.policies.set(list.filter((p) => p.policyStatus !== 'CANCELLED'));
        const id = this.id();
        if (id) {
          this.api.get(+id).subscribe({
            next: (c) => {
              this.claimNumber.set(c.claimNumber);
              this.form.patchValue({ ...c, remarks: c.remarks ?? '' });
              this.loading.set(false);
            },
            error: (e) => {
              this.notify.error(errorMessage(e));
              this.router.navigate(['/claims']);
            },
          });
        } else {
          if (this.policyId()) {
            this.form.patchValue({ policyId: +this.policyId()! });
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

  selectedPolicy(): Policy | undefined {
    return this.policies().find((p) => p.policyId === this.form.value.policyId);
  }

  /** Client-side preview of the server rule (the server always validates again). */
  policyWarning(): string {
    const p = this.selectedPolicy();
    const v = this.form.value;
    if (!p) {
      return '';
    }
    if (v.incidentDate && (v.incidentDate < p.startDate || v.incidentDate > p.endDate)) {
      return `Incident date is outside the policy period (${p.startDate} to ${p.endDate}).`;
    }
    if (v.claimedAmount && Number(v.claimedAmount) > p.sumInsured) {
      return 'Claimed amount exceeds the sum insured.';
    }
    return '';
  }

  err(name: string): string {
    return fieldError(this.form, name);
  }

  orderError(): string {
    return this.form.get('claimDate')?.touched && this.form.errors?.['dateOrder'] ? this.form.errors['dateOrder'] : '';
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const v = this.form.getRawValue();
    const body: ClaimRequest = {
      policyId: v.policyId!,
      incidentDate: v.incidentDate!,
      claimDate: v.claimDate!,
      claimedAmount: Number(v.claimedAmount),
      remarks: v.remarks || null,
    };
    const id = this.id();
    (id ? this.api.update(+id, body) : this.api.create(body)).subscribe({
      next: (saved) => {
        this.notify.success(`Claim ${saved.claimNumber} saved`);
        this.router.navigate(['/claims', saved.claimId]);
      },
      error: (e) => {
        this.saving.set(false);
        applyServerErrors(this.form, e);
        this.notify.error(errorMessage(e));
      },
    });
  }
}
