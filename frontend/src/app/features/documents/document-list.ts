import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ClaimDocument, VERIFICATION_STATUSES, label } from '../../core/models';
import { DocumentService } from '../../core/services/api.services';
import { NotificationService, errorMessage } from '../../core/services/ui.services';
import { LoadingComponent, StatusBadgeComponent } from '../../shared/shared.components';

/** Pending-document view: all claim documents, filtered to PENDING by default. */
@Component({
  selector: 'app-document-list',
  imports: [RouterLink, DatePipe, FormsModule, LoadingComponent, StatusBadgeComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>Claim documents</h1>
        <div class="subtitle">Track outstanding and verified document metadata across all claims</div>
      </div>
    </div>

    <div class="card">
      <div class="card-body border-bottom d-flex flex-wrap gap-2 align-items-center">
        <div class="input-group" style="max-width: 380px">
          <span class="input-group-text"><i class="bi bi-search"></i></span>
          <input class="form-control" placeholder="Search reference, type or claim number"
                 [value]="search()" (input)="onSearch($any($event.target).value)" />
        </div>
        <div class="btn-group" role="group" aria-label="Verification filter">
          <button class="btn btn-sm" [class.btn-primary]="statusFilter() === ''" [class.btn-outline-primary]="statusFilter() !== ''"
                  (click)="setFilter('')">All</button>
          @for (s of statuses; track s) {
            <button class="btn btn-sm" [class.btn-primary]="statusFilter() === s" [class.btn-outline-primary]="statusFilter() !== s"
                    (click)="setFilter(s)">{{ label(s) }}</button>
          }
        </div>
      </div>
      @if (loading()) {
        <app-loading />
      } @else {
        <div class="table-responsive">
          <table class="table table-hover mb-0">
            <thead>
              <tr><th>Claim</th><th>Customer</th><th>Claim status</th><th>Document type</th><th>Reference</th><th>Received</th><th>Verification</th></tr>
            </thead>
            <tbody>
              @for (d of documents(); track d.documentId) {
                <tr>
                  <td class="fw-semibold"><a [routerLink]="['/claims', d.claimId]">{{ d.claimNumber }}</a></td>
                  <td>{{ d.customerName }}</td>
                  <td><app-status-badge [status]="d.claimStatus" /></td>
                  <td>{{ label(d.documentType) }}</td>
                  <td>{{ d.documentReference }}</td>
                  <td>{{ d.receivedDate ? (d.receivedDate | date: 'dd MMM yyyy') : 'Not received' }}</td>
                  <td><app-status-badge [status]="d.verificationStatus" /></td>
                </tr>
              } @empty {
                <tr><td colspan="7" class="text-center text-muted py-4">No documents match this filter.</td></tr>
              }
            </tbody>
          </table>
        </div>
        <div class="card-footer bg-white small text-muted">Open a claim to add, verify or reject its documents.</div>
      }
    </div>
  `,
})
export class DocumentListPage implements OnInit {
  readonly status = input<string>();

  private readonly api = inject(DocumentService);
  private readonly notify = inject(NotificationService);

  protected readonly documents = signal<ClaimDocument[]>([]);
  protected readonly loading = signal(true);
  protected readonly search = signal('');
  protected readonly statusFilter = signal('PENDING');
  protected readonly statuses = VERIFICATION_STATUSES;
  protected readonly label = label;
  private timer?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    if (this.status() !== undefined) {
      this.statusFilter.set(this.status()!);
    }
    this.load();
  }

  setFilter(s: string): void {
    this.statusFilter.set(s);
    this.load();
  }

  onSearch(value: string): void {
    this.search.set(value);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.load(), 300);
  }

  load(): void {
    this.loading.set(true);
    this.api.list({ status: this.statusFilter(), search: this.search() }).subscribe({
      next: (list) => {
        this.documents.set(list);
        this.loading.set(false);
      },
      error: (e) => {
        this.notify.error(errorMessage(e));
        this.loading.set(false);
      },
    });
  }
}
