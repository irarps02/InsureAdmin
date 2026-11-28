import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CLAIM_STATUSES, Claim, label } from '../../core/models';
import { ClaimService } from '../../core/services/api.services';
import { ConfirmService, NotificationService, errorMessage } from '../../core/services/ui.services';
import { LoadingComponent, StatusBadgeComponent } from '../../shared/shared.components';

@Component({
  selector: 'app-claim-list',
  imports: [RouterLink, DatePipe, CurrencyPipe, FormsModule, LoadingComponent, StatusBadgeComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>Claims</h1>
        <div class="subtitle">Claims registered against policies</div>
      </div>
      <a class="btn btn-primary" routerLink="/claims/new"><i class="bi bi-plus-lg me-1"></i>Register claim</a>
    </div>

    <div class="card">
      <div class="card-body border-bottom d-flex flex-wrap gap-2">
        <div class="input-group" style="max-width: 400px">
          <span class="input-group-text"><i class="bi bi-search"></i></span>
          <input class="form-control" placeholder="Search claim number, policy or customer"
                 [value]="search()" (input)="onSearch($any($event.target).value)" />
        </div>
        <select class="form-select" style="max-width: 220px" [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event); load()">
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
              <tr><th>Claim number</th><th>Policy</th><th>Customer</th><th>Incident</th><th>Claim date</th>
                  <th class="text-end">Claimed</th><th class="text-end">Approved</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              @for (c of claims(); track c.claimId) {
                <tr>
                  <td class="fw-semibold"><a [routerLink]="['/claims', c.claimId]">{{ c.claimNumber }}</a></td>
                  <td><a [routerLink]="['/policies', c.policyId]">{{ c.policyNumber }}</a></td>
                  <td>{{ c.customerName }}</td>
                  <td>{{ c.incidentDate | date: 'dd MMM yyyy' }}</td>
                  <td>{{ c.claimDate | date: 'dd MMM yyyy' }}</td>
                  <td class="text-end">{{ c.claimedAmount | currency: 'INR' : 'symbol' : '1.0-0' }}</td>
                  <td class="text-end">{{ c.approvedAmount != null ? (c.approvedAmount | currency: 'INR' : 'symbol' : '1.0-0') : '-' }}</td>
                  <td><app-status-badge [status]="c.claimStatus" /></td>
                  <td class="table-actions">
                    <a class="btn btn-sm btn-outline-secondary me-1" [routerLink]="['/claims', c.claimId]" title="View"><i class="bi bi-eye"></i></a>
                    @if (c.claimStatus === 'REGISTERED' || c.claimStatus === 'UNDER_REVIEW' || c.claimStatus === 'PENDING_DOCUMENTS') {
                      <a class="btn btn-sm btn-outline-primary me-1" [routerLink]="['/claims', c.claimId, 'edit']" title="Edit"><i class="bi bi-pencil"></i></a>
                    }
                    @if (c.claimStatus === 'REGISTERED') {
                      <button class="btn btn-sm btn-outline-danger" (click)="remove(c)" title="Delete"><i class="bi bi-trash"></i></button>
                    }
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="9" class="text-center text-muted py-4">No claims found.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class ClaimListPage implements OnInit {
  readonly status = input<string>();

  private readonly api = inject(ClaimService);
  private readonly notify = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);

  protected readonly claims = signal<Claim[]>([]);
  protected readonly loading = signal(true);
  protected readonly search = signal('');
  protected readonly statusFilter = signal('');
  protected readonly statuses = CLAIM_STATUSES;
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
        this.claims.set(list);
        this.loading.set(false);
      },
      error: (e) => {
        this.notify.error(errorMessage(e));
        this.loading.set(false);
      },
    });
  }

  async remove(c: Claim): Promise<void> {
    const ok = await this.confirm.ask('Delete claim',
      `Delete claim ${c.claimNumber} and its document records? Only REGISTERED claims can be deleted.`, 'Delete');
    if (!ok) {
      return;
    }
    this.api.delete(c.claimId).subscribe({
      next: () => {
        this.notify.success(`Claim ${c.claimNumber} deleted`);
        this.load();
      },
      error: (e) => this.notify.error(errorMessage(e)),
    });
  }
}
