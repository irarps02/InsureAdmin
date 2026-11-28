import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Customer, Policy } from '../../core/models';
import { CustomerService, PolicyService } from '../../core/services/api.services';
import { NotificationService, errorMessage } from '../../core/services/ui.services';
import { LoadingComponent, StatusBadgeComponent } from '../../shared/shared.components';

@Component({
  selector: 'app-customer-detail',
  imports: [RouterLink, DatePipe, CurrencyPipe, LoadingComponent, StatusBadgeComponent],
  template: `
    @if (customer(); as c) {
      <div class="page-header">
        <div>
          <h1>{{ c.fullName }}</h1>
          <div class="subtitle">Customer {{ c.customerCode }}</div>
        </div>
        <div class="d-flex gap-2">
          <a class="btn btn-outline-secondary" routerLink="/customers"><i class="bi bi-arrow-left me-1"></i>Back</a>
          <a class="btn btn-outline-primary" [routerLink]="['/customers', c.customerId, 'edit']"><i class="bi bi-pencil me-1"></i>Edit</a>
          <a class="btn btn-primary" routerLink="/policies/new" [queryParams]="{ customerId: c.customerId }"><i class="bi bi-plus-lg me-1"></i>Issue policy</a>
        </div>
      </div>

      <div class="row g-3">
        <div class="col-lg-4">
          <div class="card">
            <div class="card-header">Customer details</div>
            <div class="card-body">
              <dl class="detail-list mb-0">
                <dt>Customer code</dt><dd>{{ c.customerCode }}</dd>
                <dt>Date of birth</dt><dd>{{ c.dateOfBirth | date: 'dd MMM yyyy' }}</dd>
                <dt>Phone</dt><dd>{{ c.phone }}</dd>
                <dt>Email</dt><dd>{{ c.email }}</dd>
                <dt>Address</dt><dd>{{ c.address || '-' }}</dd>
              </dl>
            </div>
          </div>
        </div>
        <div class="col-lg-8">
          <div class="card">
            <div class="card-header">Policies ({{ policies().length }})</div>
            <div class="table-responsive">
              <table class="table table-hover mb-0">
                <thead><tr><th>Policy</th><th>Product</th><th>Period</th><th class="text-end">Sum insured</th><th>Status</th></tr></thead>
                <tbody>
                  @for (p of policies(); track p.policyId) {
                    <tr>
                      <td><a [routerLink]="['/policies', p.policyId]">{{ p.policyNumber }}</a></td>
                      <td>{{ p.productName }}</td>
                      <td class="small">{{ p.startDate | date: 'dd MMM yy' }} - {{ p.endDate | date: 'dd MMM yy' }}</td>
                      <td class="text-end">{{ p.sumInsured | currency: 'INR' : 'symbol' : '1.0-0' }}</td>
                      <td><app-status-badge [status]="p.policyStatus" /></td>
                    </tr>
                  } @empty {
                    <tr><td colspan="5" class="text-center text-muted py-4">No policies for this customer.</td></tr>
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
export class CustomerDetailPage implements OnInit {
  readonly id = input.required<string>();

  private readonly customers = inject(CustomerService);
  private readonly policyApi = inject(PolicyService);
  private readonly notify = inject(NotificationService);
  private readonly router = inject(Router);

  protected readonly customer = signal<Customer | null>(null);
  protected readonly policies = signal<Policy[]>([]);

  ngOnInit(): void {
    const id = +this.id();
    this.customers.get(id).subscribe({
      next: (c) => this.customer.set(c),
      error: (e) => {
        this.notify.error(errorMessage(e));
        this.router.navigate(['/customers']);
      },
    });
    this.policyApi.list({ customerId: id }).subscribe({ next: (list) => this.policies.set(list) });
  }
}
