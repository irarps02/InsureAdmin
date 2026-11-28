import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CLAIM_STATUSES, DashboardSummary, POLICY_STATUSES, label } from '../../core/models';
import { DashboardService } from '../../core/services/api.services';
import { errorMessage } from '../../core/services/ui.services';
import { LoadingComponent, StatusBadgeComponent } from '../../shared/shared.components';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DatePipe, CurrencyPipe, StatusBadgeComponent, LoadingComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>Operations Dashboard</h1>
        <div class="subtitle">Active policies, claims by status and outstanding documents</div>
      </div>
      <button class="btn btn-outline-primary btn-sm" (click)="load()"><i class="bi bi-arrow-clockwise me-1"></i>Refresh</button>
    </div>

    @if (loading()) {
      <app-loading />
    } @else if (error()) {
      <div class="alert alert-danger">{{ error() }}</div>
    } @else if (data(); as d) {
      <div class="row g-3 mb-4">
        @for (k of kpis(); track k.label) {
          <div class="col-6 col-md-4 col-xl-2">
            <a class="card kpi-card h-100" [routerLink]="k.link" [queryParams]="k.query">
              <div class="card-body d-flex justify-content-between align-items-start">
                <div>
                  <div class="kpi-value" [class]="k.color">{{ k.value }}</div>
                  <div class="kpi-label mt-1">{{ k.label }}</div>
                </div>
                <i class="bi kpi-icon" [class]="k.icon"></i>
              </div>
            </a>
          </div>
        }
      </div>

      <div class="row g-3 mb-4">
        <div class="col-lg-7">
          <div class="card h-100">
            <div class="card-header d-flex justify-content-between">
              <span><i class="bi bi-bar-chart me-1"></i>Claims by status</span>
              <span class="text-muted small">Total {{ d.totalClaims }}</span>
            </div>
            <div class="card-body">
              @for (s of claimStatuses; track s) {
                <a class="d-flex align-items-center mb-2 text-decoration-none text-body" routerLink="/claims" [queryParams]="{ status: s }">
                  <div style="width: 150px"><app-status-badge [status]="s" /></div>
                  <div class="flex-grow-1 mx-2">
                    <div class="progress status-bar">
                      <div class="progress-bar" [style.width.%]="percent(d.claimsByStatus[s], d.totalClaims)"></div>
                    </div>
                  </div>
                  <div class="fw-semibold" style="width: 32px; text-align: right">{{ d.claimsByStatus[s] }}</div>
                </a>
              }
              <hr />
              <div class="d-flex justify-content-between small">
                <span>Total claimed: <strong>{{ d.totalClaimedAmount | currency: 'INR' : 'symbol' : '1.0-0' }}</strong></span>
                <span>Total approved: <strong>{{ d.totalApprovedAmount | currency: 'INR' : 'symbol' : '1.0-0' }}</strong></span>
              </div>
            </div>
          </div>
        </div>
        <div class="col-lg-5">
          <div class="card h-100">
            <div class="card-header"><i class="bi bi-pie-chart me-1"></i>Policies by status</div>
            <div class="card-body">
              <table class="table table-sm mb-0">
                <tbody>
                  @for (s of policyStatuses; track s) {
                    <tr>
                      <td><a routerLink="/policies" [queryParams]="{ status: s }"><app-status-badge [status]="s" /></a></td>
                      <td class="text-end fw-semibold">{{ d.policiesByStatus[s] }}</td>
                    </tr>
                  }
                  <tr class="table-light"><td>Total</td><td class="text-end fw-bold">{{ d.totalPolicies }}</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <div class="row g-3">
        <div class="col-lg-6">
          <div class="card h-100">
            <div class="card-header"><i class="bi bi-hourglass-split me-1"></i>Active policies expiring in 30 days</div>
            <div class="card-body p-0 table-responsive">
              @if (d.policiesExpiringSoon.length === 0) {
                <p class="text-muted p-3 mb-0">No policies expiring soon.</p>
              } @else {
                <table class="table table-hover mb-0">
                  <thead><tr><th>Policy</th><th>Customer</th><th>Ends</th></tr></thead>
                  <tbody>
                    @for (p of d.policiesExpiringSoon; track p.policyId) {
                      <tr>
                        <td><a [routerLink]="['/policies', p.policyId]">{{ p.policyNumber }}</a></td>
                        <td>{{ p.customerName }}</td>
                        <td>{{ p.endDate | date: 'dd MMM yyyy' }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              }
            </div>
          </div>
        </div>
        <div class="col-lg-6">
          <div class="card h-100">
            <div class="card-header"><i class="bi bi-clock-history me-1"></i>Recent claims</div>
            <div class="card-body p-0 table-responsive">
              @if (d.recentClaims.length === 0) {
                <p class="text-muted p-3 mb-0">No claims yet.</p>
              } @else {
                <table class="table table-hover mb-0">
                  <thead><tr><th>Claim</th><th>Customer</th><th class="text-end">Amount</th><th>Status</th></tr></thead>
                  <tbody>
                    @for (c of d.recentClaims; track c.claimId) {
                      <tr>
                        <td><a [routerLink]="['/claims', c.claimId]">{{ c.claimNumber }}</a></td>
                        <td>{{ c.customerName }}</td>
                        <td class="text-end">{{ c.claimedAmount | currency: 'INR' : 'symbol' : '1.0-0' }}</td>
                        <td><app-status-badge [status]="c.claimStatus" /></td>
                      </tr>
                    }
                  </tbody>
                </table>
              }
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class DashboardPage implements OnInit {
  private readonly api = inject(DashboardService);

  protected readonly data = signal<DashboardSummary | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly claimStatuses = CLAIM_STATUSES;
  protected readonly policyStatuses = POLICY_STATUSES;
  protected readonly label = label;

  protected readonly kpis = computed(() => {
    const d = this.data();
    if (!d) {
      return [];
    }
    return [
      { label: 'Customers', value: d.totalCustomers, icon: 'bi-people', color: '', link: '/customers', query: {} },
      { label: 'Active products', value: d.activeProducts, icon: 'bi-box-seam', color: '', link: '/products', query: {} },
      { label: 'Active policies', value: d.activePolicies, icon: 'bi-file-earmark-check', color: 'text-success', link: '/policies', query: { status: 'ACTIVE' } },
      { label: 'Total claims', value: d.totalClaims, icon: 'bi-clipboard2-pulse', color: '', link: '/claims', query: {} },
      { label: 'Open claims', value: d.openClaims, icon: 'bi-hourglass', color: 'text-primary', link: '/claims', query: {} },
      { label: 'Pending documents', value: d.pendingDocuments, icon: 'bi-folder-x', color: 'text-warning', link: '/documents', query: { status: 'PENDING' } },
    ];
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.summary().subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(errorMessage(e));
        this.loading.set(false);
      },
    });
  }

  percent(value: number, total: number): number {
    return total ? Math.round((value / total) * 100) : 0;
  }
}
