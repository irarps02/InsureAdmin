import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { POLICY_STATUSES, Policy, label } from '../../core/models';
import { PolicyService } from '../../core/services/api.services';
import { ConfirmService, NotificationService, errorMessage } from '../../core/services/ui.services';
import { LoadingComponent, StatusBadgeComponent } from '../../shared/shared.components';

@Component({
  selector: 'app-policy-list',
  imports: [RouterLink, DatePipe, CurrencyPipe, FormsModule, LoadingComponent, StatusBadgeComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>Policies</h1>
        <div class="subtitle">Issue, renew and track policy status</div>
      </div>
      <a class="btn btn-primary" routerLink="/policies/new"><i class="bi bi-plus-lg me-1"></i>Issue policy</a>
    </div>

    <div class="card">
      <div class="card-body border-bottom d-flex flex-wrap gap-2">
        <div class="input-group" style="max-width: 400px">
          <span class="input-group-text"><i class="bi bi-search"></i></span>
          <input class="form-control" placeholder="Search policy number, customer or product"
                 [value]="search()" (input)="onSearch($any($event.target).value)" />
        </div>
        <select class="form-select" style="max-width: 200px" [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event); load()">
          <option value="">All statuses</option>
          @for (s of statuses; track s) { <option [value]="s">{{ label(s) }}</option> }
        </select>
      </div>
      @if (loading()) {
        <app-loading />
      } @else {
        <div class="table-responsive">
          <table class="table table-hover mb-0">
            <thead>
              <tr><th>Policy number</th><th>Customer</th><th>Product</th><th>Start</th><th>End</th>
                  <th class="text-end">Premium</th><th class="text-end">Sum insured</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              @for (p of policies(); track p.policyId) {
                <tr>
                  <td class="fw-semibold"><a [routerLink]="['/policies', p.policyId]">{{ p.policyNumber }}</a></td>
                  <td>{{ p.customerName }} <div class="small text-muted">{{ p.customerCode }}</div></td>
                  <td>{{ p.productName }} <div class="small text-muted">{{ label(p.insuranceType) }}</div></td>
                  <td>{{ p.startDate | date: 'dd MMM yyyy' }}</td>
                  <td>{{ p.endDate | date: 'dd MMM yyyy' }}</td>
                  <td class="text-end">{{ p.premiumAmount | currency: 'INR' : 'symbol' : '1.0-0' }}</td>
                  <td class="text-end">{{ p.sumInsured | currency: 'INR' : 'symbol' : '1.0-0' }}</td>
                  <td><app-status-badge [status]="p.policyStatus" /></td>
                  <td class="table-actions">
                    <a class="btn btn-sm btn-outline-secondary me-1" [routerLink]="['/policies', p.policyId]" title="View"><i class="bi bi-eye"></i></a>
                    @if (p.policyStatus === 'ACTIVE' || p.policyStatus === 'EXPIRED') {
                      <a class="btn btn-sm btn-outline-primary me-1" [routerLink]="['/policies', p.policyId, 'edit']" title="Edit"><i class="bi bi-pencil"></i></a>
                    }
                    <button class="btn btn-sm btn-outline-danger" (click)="remove(p)" title="Delete"><i class="bi bi-trash"></i></button>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="9" class="text-center text-muted py-4">No policies found.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class PolicyListPage implements OnInit {
  /** Optional ?status= query parameter (e.g. from dashboard links). */
  readonly status = input<string>();

  private readonly api = inject(PolicyService);
  private readonly notify = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);

  protected readonly policies = signal<Policy[]>([]);
  protected readonly loading = signal(true);
  protected readonly search = signal('');
  protected readonly statusFilter = signal('');
  protected readonly statuses = POLICY_STATUSES;
  protected readonly label = label;
  private timer?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.statusFilter.set(this.status() ?? '');
    this.load();
  }

  onSearch(value: string): void {
    this.search.set(value);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.load(), 300);
  }

  load(): void {
    this.loading.set(true);
    this.api.list({ search: this.search(), status: this.statusFilter() }).subscribe({
      next: (list) => {
        this.policies.set(list);
        this.loading.set(false);
      },
      error: (e) => {
        this.notify.error(errorMessage(e));
        this.loading.set(false);
      },
    });
  }

  async remove(p: Policy): Promise<void> {
    const ok = await this.confirm.ask('Delete policy',
      `Delete policy ${p.policyNumber}? Policies with claims cannot be deleted - cancel them instead.`, 'Delete');
    if (!ok) {
      return;
    }
    this.api.delete(p.policyId).subscribe({
      next: () => {
        this.notify.success(`Policy ${p.policyNumber} deleted`);
        this.load();
      },
      error: (e) => this.notify.error(errorMessage(e)),
    });
  }
}
