import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Customer } from '../../core/models';
import { CustomerService } from '../../core/services/api.services';
import { ConfirmService, NotificationService, errorMessage } from '../../core/services/ui.services';
import { LoadingComponent } from '../../shared/shared.components';

@Component({
  selector: 'app-customer-list',
  imports: [RouterLink, DatePipe, LoadingComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>Customers</h1>
        <div class="subtitle">Policy holders master data</div>
      </div>
      <a class="btn btn-primary" routerLink="/customers/new"><i class="bi bi-plus-lg me-1"></i>New customer</a>
    </div>

    <div class="card">
      <div class="card-body border-bottom">
        <div class="input-group" style="max-width: 420px">
          <span class="input-group-text"><i class="bi bi-search"></i></span>
          <input class="form-control" placeholder="Search by code, name, email or phone"
                 [value]="search()" (input)="onSearch($any($event.target).value)" />
        </div>
      </div>
      @if (loading()) {
        <app-loading />
      } @else {
        <div class="table-responsive">
          <table class="table table-hover mb-0">
            <thead>
              <tr><th>Code</th><th>Full name</th><th>Email</th><th>Phone</th><th>Date of birth</th><th></th></tr>
            </thead>
            <tbody>
              @for (c of customers(); track c.customerId) {
                <tr>
                  <td class="fw-semibold">{{ c.customerCode }}</td>
                  <td><a [routerLink]="['/customers', c.customerId]">{{ c.fullName }}</a></td>
                  <td>{{ c.email }}</td>
                  <td>{{ c.phone }}</td>
                  <td>{{ c.dateOfBirth | date: 'dd MMM yyyy' }}</td>
                  <td class="table-actions">
                    <a class="btn btn-sm btn-outline-secondary me-1" [routerLink]="['/customers', c.customerId]" title="View"><i class="bi bi-eye"></i></a>
                    <a class="btn btn-sm btn-outline-primary me-1" [routerLink]="['/customers', c.customerId, 'edit']" title="Edit"><i class="bi bi-pencil"></i></a>
                    <button class="btn btn-sm btn-outline-danger" (click)="remove(c)" title="Delete"><i class="bi bi-trash"></i></button>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="text-center text-muted py-4">No customers found.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class CustomerListPage implements OnInit {
  private readonly api = inject(CustomerService);
  private readonly notify = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);

  protected readonly customers = signal<Customer[]>([]);
  protected readonly loading = signal(true);
  protected readonly search = signal('');
  private timer?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.load();
  }

  onSearch(value: string): void {
    this.search.set(value);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.load(), 300);
  }

  load(): void {
    this.loading.set(true);
    this.api.list({ search: this.search() }).subscribe({
      next: (list) => {
        this.customers.set(list);
        this.loading.set(false);
      },
      error: (e) => {
        this.notify.error(errorMessage(e));
        this.loading.set(false);
      },
    });
  }

  async remove(c: Customer): Promise<void> {
    const ok = await this.confirm.ask('Delete customer', `Delete customer ${c.customerCode} - ${c.fullName}? This cannot be undone.`, 'Delete');
    if (!ok) {
      return;
    }
    this.api.delete(c.customerId).subscribe({
      next: () => {
        this.notify.success(`Customer ${c.customerCode} deleted`);
        this.load();
      },
      error: (e) => this.notify.error(errorMessage(e)),
    });
  }
}
