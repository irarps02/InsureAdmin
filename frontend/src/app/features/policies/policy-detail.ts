import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Claim, Policy, PolicyStatus, label } from '../../core/models';
import { ClaimService, PolicyService } from '../../core/services/api.services';
import { ConfirmService, NotificationService, errorMessage } from '../../core/services/ui.services';
import { LoadingComponent, StatusBadgeComponent } from '../../shared/shared.components';

@Component({
  selector: 'app-policy-detail',
  imports: [RouterLink, DatePipe, CurrencyPipe, FormsModule, LoadingComponent, StatusBadgeComponent],
  template: `
    @if (policy(); as p) {
      <div class="page-header">
        <div>
          <h1>Policy {{ p.policyNumber }} <app-status-badge [status]="p.policyStatus" /></h1>
          <div class="subtitle">{{ p.customerName }} &middot; {{ p.productName }}</div>
        </div>
        <div class="d-flex flex-wrap gap-2">
          <a class="btn btn-outline-secondary" routerLink="/policies"><i class="bi bi-arrow-left me-1"></i>Back</a>
          @if (p.policyStatus === 'ACTIVE' || p.policyStatus === 'EXPIRED') {
            <a class="btn btn-outline-primary" [routerLink]="['/policies', p.policyId, 'edit']"><i class="bi bi-pencil me-1"></i>Edit</a>
            <button class="btn btn-outline-success" (click)="showRenew.set(!showRenew())"><i class="bi bi-arrow-repeat me-1"></i>Renew</button>
          }
          @if (p.policyStatus === 'ACTIVE') {
            <button class="btn btn-outline-warning" (click)="changeStatus('EXPIRED')"><i class="bi bi-calendar-x me-1"></i>Mark expired</button>
            <button class="btn btn-outline-danger" (click)="changeStatus('CANCELLED')"><i class="bi bi-x-circle me-1"></i>Cancel policy</button>
          }
          @if (p.policyStatus !== 'CANCELLED') {
            <a class="btn btn-primary" routerLink="/claims/new" [queryParams]="{ policyId: p.policyId }"><i class="bi bi-plus-lg me-1"></i>Register claim</a>
          }
        </div>
      </div>

      @if (showRenew()) {
        <div class="card mb-3 border-success">
          <div class="card-body d-flex flex-wrap align-items-end gap-3">
            <div>
              <label class="form-label" for="renewPremium">Renewal premium (INR)</label>
              <input id="renewPremium" type="number" min="0.01" step="0.01" class="form-control" [(ngModel)]="renewPremium" />
            </div>
            <div class="text-muted small mb-2">The new policy starts the day after {{ p.endDate | date: 'dd MMM yyyy' }} with the same term length.
              This policy will be marked <strong>Renewed</strong>.</div>
            <button class="btn btn-success" (click)="renew()" [disabled]="!renewPremium || renewPremium <= 0">Confirm renewal</button>
          </div>
        </div>
      }

      <div class="row g-3">
        <div class="col-lg-4">
          <div class="card">
            <div class="card-header">Policy details</div>
            <div class="card-body">
              <dl class="detail-list mb-0">
                <dt>Customer</dt><dd><a [routerLink]="['/customers', p.customerId]">{{ p.customerCode }} - {{ p.customerName }}</a></dd>
                <dt>Product</dt><dd>{{ p.productCode }} - {{ p.productName }} ({{ label(p.insuranceType) }})</dd>
                <dt>Policy period</dt><dd>{{ p.startDate | date: 'dd MMM yyyy' }} to {{ p.endDate | date: 'dd MMM yyyy' }}</dd>
                <dt>Premium</dt><dd>{{ p.premiumAmount | currency: 'INR' : 'symbol' : '1.0-2' }}</dd>
                <dt>Sum insured</dt><dd>{{ p.sumInsured | currency: 'INR' : 'symbol' : '1.0-2' }}</dd>
                <dt>Status</dt><dd><app-status-badge [status]="p.policyStatus" /></dd>
              </dl>
            </div>
            <div class="card-footer bg-white">
              <button class="btn btn-sm btn-outline-danger" (click)="remove(p)"><i class="bi bi-trash me-1"></i>Delete policy</button>
              <div class="form-text">Only policies without claims can be deleted.</div>
            </div>
          </div>
        </div>
        <div class="col-lg-8">
          <div class="card">
            <div class="card-header">Claims ({{ claims().length }})</div>
            <div class="table-responsive">
              <table class="table table-hover mb-0">
                <thead><tr><th>Claim</th><th>Incident</th><th>Claim date</th><th class="text-end">Claimed</th><th class="text-end">Approved</th><th>Status</th></tr></thead>
                <tbody>
                  @for (c of claims(); track c.claimId) {
                    <tr>
                      <td><a [routerLink]="['/claims', c.claimId]">{{ c.claimNumber }}</a></td>
                      <td>{{ c.incidentDate | date: 'dd MMM yyyy' }}</td>
                      <td>{{ c.claimDate | date: 'dd MMM yyyy' }}</td>
                      <td class="text-end">{{ c.claimedAmount | currency: 'INR' : 'symbol' : '1.0-0' }}</td>
                      <td class="text-end">{{ c.approvedAmount != null ? (c.approvedAmount | currency: 'INR' : 'symbol' : '1.0-0') : '-' }}</td>
                      <td><app-status-badge [status]="c.claimStatus" /></td>
                    </tr>
                  } @empty {
                    <tr><td colspan="6" class="text-center text-muted py-4">No claims registered against this policy.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    } @else {
      <app-loading />
    }
  `,
})
export class PolicyDetailPage implements OnInit {
  readonly id = input.required<string>();

  private readonly api = inject(PolicyService);
  private readonly claimApi = inject(ClaimService);
  private readonly notify = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);

  protected readonly policy = signal<Policy | null>(null);
  protected readonly claims = signal<Claim[]>([]);
  protected readonly showRenew = signal(false);
  protected renewPremium: number | null = null;
  protected readonly label = label;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const id = +this.id();
    this.api.get(id).subscribe({
      next: (p) => {
        this.policy.set(p);
        this.renewPremium = p.premiumAmount;
      },
      error: (e) => {
        this.notify.error(errorMessage(e));
        this.router.navigate(['/policies']);
      },
    });
    this.claimApi.list({ policyId: id }).subscribe({ next: (list) => this.claims.set(list) });
  }

  async changeStatus(status: PolicyStatus): Promise<void> {
    const p = this.policy()!;
    const ok = await this.confirm.ask(
      status === 'CANCELLED' ? 'Cancel policy' : 'Mark policy expired',
      `Change policy ${p.policyNumber} from ${label(p.policyStatus)} to ${label(status)}? This cannot be reversed.`,
      'Yes, change status',
    );
    if (!ok) {
      return;
    }
    this.api.updateStatus(p.policyId, status).subscribe({
      next: (updated) => {
        this.policy.set(updated);
        this.notify.success(`Policy ${updated.policyNumber} is now ${label(updated.policyStatus)}`);
      },
      error: (e) => this.notify.error(errorMessage(e)),
    });
  }

  renew(): void {
    const p = this.policy()!;
    this.api.renew(p.policyId, this.renewPremium).subscribe({
      next: (renewed) => {
        this.notify.success(`Policy renewed as ${renewed.policyNumber}`);
        this.showRenew.set(false);
        this.router.navigate(['/policies', renewed.policyId]).then(() => this.load());
      },
      error: (e) => this.notify.error(errorMessage(e)),
    });
  }

  async remove(p: Policy): Promise<void> {
    const ok = await this.confirm.ask('Delete policy', `Delete policy ${p.policyNumber}?`, 'Delete');
    if (!ok) {
      return;
    }
    this.api.delete(p.policyId).subscribe({
      next: () => {
        this.notify.success(`Policy ${p.policyNumber} deleted`);
        this.router.navigate(['/policies']);
      },
      error: (e) => this.notify.error(errorMessage(e)),
    });
  }
}
