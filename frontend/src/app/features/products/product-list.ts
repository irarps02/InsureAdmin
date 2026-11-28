import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { InsuranceProduct, label } from '../../core/models';
import { ProductService } from '../../core/services/api.services';
import { ConfirmService, NotificationService, errorMessage } from '../../core/services/ui.services';
import { LoadingComponent, StatusBadgeComponent } from '../../shared/shared.components';

@Component({
  selector: 'app-product-list',
  imports: [RouterLink, CurrencyPipe, FormsModule, LoadingComponent, StatusBadgeComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>Insurance products</h1>
        <div class="subtitle">Products that policies can be issued for</div>
      </div>
      <a class="btn btn-primary" routerLink="/products/new"><i class="bi bi-plus-lg me-1"></i>New product</a>
    </div>

    <div class="card">
      <div class="card-body border-bottom d-flex flex-wrap gap-2">
        <div class="input-group" style="max-width: 380px">
          <span class="input-group-text"><i class="bi bi-search"></i></span>
          <input class="form-control" placeholder="Search by code, name or type"
                 [value]="search()" (input)="onSearch($any($event.target).value)" />
        </div>
        <select class="form-select" style="max-width: 180px" [ngModel]="activeFilter()" (ngModelChange)="activeFilter.set($event); load()">
          <option value="">All products</option>
          <option value="true">Active only</option>
          <option value="false">Inactive only</option>
        </select>
      </div>
      @if (loading()) {
        <app-loading />
      } @else {
        <div class="table-responsive">
          <table class="table table-hover mb-0">
            <thead>
              <tr><th>Code</th><th>Product name</th><th>Type</th><th class="text-end">Base premium</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              @for (p of products(); track p.productId) {
                <tr>
                  <td class="fw-semibold">{{ p.productCode }}</td>
                  <td>
                    {{ p.productName }}
                    @if (p.description) { <div class="small text-muted">{{ p.description }}</div> }
                  </td>
                  <td>{{ label(p.insuranceType) }}</td>
                  <td class="text-end">{{ p.basePremium | currency: 'INR' : 'symbol' : '1.0-2' }}</td>
                  <td><app-status-badge [status]="p.active ? 'ACTIVE' : 'INACTIVE'" /></td>
                  <td class="table-actions">
                    <a class="btn btn-sm btn-outline-primary me-1" [routerLink]="['/products', p.productId, 'edit']" title="Edit"><i class="bi bi-pencil"></i></a>
                    <button class="btn btn-sm me-1" [class.btn-outline-warning]="p.active" [class.btn-outline-success]="!p.active"
                            (click)="toggle(p)" [title]="p.active ? 'Deactivate' : 'Activate'">
                      <i class="bi" [class.bi-pause-circle]="p.active" [class.bi-play-circle]="!p.active"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" (click)="remove(p)" title="Delete"><i class="bi bi-trash"></i></button>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="text-center text-muted py-4">No products found.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class ProductListPage implements OnInit {
  private readonly api = inject(ProductService);
  private readonly notify = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);

  protected readonly products = signal<InsuranceProduct[]>([]);
  protected readonly loading = signal(true);
  protected readonly search = signal('');
  protected readonly activeFilter = signal('');
  protected readonly label = label;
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
    this.api.list({ search: this.search(), active: this.activeFilter() }).subscribe({
      next: (list) => {
        this.products.set(list);
        this.loading.set(false);
      },
      error: (e) => {
        this.notify.error(errorMessage(e));
        this.loading.set(false);
      },
    });
  }

  async toggle(p: InsuranceProduct): Promise<void> {
    const action = p.active ? 'Deactivate' : 'Activate';
    const ok = await this.confirm.ask(`${action} product`,
      p.active ? `Deactivate ${p.productCode}? It will no longer be available for new policies or renewals.`
               : `Activate ${p.productCode} so it can be used for new policies?`,
      action, p.active);
    if (!ok) {
      return;
    }
    this.api.updateStatus(p.productId, !p.active).subscribe({
      next: () => {
        this.notify.success(`Product ${p.productCode} ${p.active ? 'deactivated' : 'activated'}`);
        this.load();
      },
      error: (e) => this.notify.error(errorMessage(e)),
    });
  }

  async remove(p: InsuranceProduct): Promise<void> {
    const ok = await this.confirm.ask('Delete product', `Delete product ${p.productCode} - ${p.productName}?`, 'Delete');
    if (!ok) {
      return;
    }
    this.api.delete(p.productId).subscribe({
      next: () => {
        this.notify.success(`Product ${p.productCode} deleted`);
        this.load();
      },
      error: (e) => this.notify.error(errorMessage(e)),
    });
  }
}
