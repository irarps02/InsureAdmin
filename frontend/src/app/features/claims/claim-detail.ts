import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  CLAIM_TRANSITIONS, Claim, ClaimDocument, ClaimStatus, DOCUMENT_TYPES, DocumentRequest, DocumentType,
  EDITABLE_CLAIM_STATUSES, REQUIRED_DOCUMENTS, VERIFICATION_STATUSES, VerificationStatus, label, todayIso,
} from '../../core/models';
import { ClaimService, DocumentService } from '../../core/services/api.services';
import { ConfirmService, NotificationService, applyServerErrors, errorMessage } from '../../core/services/ui.services';
import { LoadingComponent, StatusBadgeComponent, fieldError } from '../../shared/shared.components';
import { notFutureDate } from '../../shared/validators';

@Component({
  selector: 'app-claim-detail',
  imports: [RouterLink, DatePipe, CurrencyPipe, ReactiveFormsModule, LoadingComponent, StatusBadgeComponent],
  template: `
    @if (claim(); as c) {
      <div class="page-header">
        <div>
          <h1>Claim {{ c.claimNumber }} <app-status-badge [status]="c.claimStatus" /></h1>
          <div class="subtitle">{{ c.customerName }} &middot; Policy {{ c.policyNumber }} &middot; {{ c.productName }}</div>
        </div>
        <div class="d-flex flex-wrap gap-2">
          <a class="btn btn-outline-secondary" routerLink="/claims"><i class="bi bi-arrow-left me-1"></i>Back</a>
          @if (editable()) {
            <a class="btn btn-outline-primary" [routerLink]="['/claims', c.claimId, 'edit']"><i class="bi bi-pencil me-1"></i>Edit</a>
          }
          @if (c.claimStatus === 'REGISTERED') {
            <button class="btn btn-outline-danger" (click)="removeClaim(c)"><i class="bi bi-trash me-1"></i>Delete</button>
          }
        </div>
      </div>

      <div class="row g-3">
        <!-- Left column: details + status update -->
        <div class="col-lg-4">
          <div class="card mb-3">
            <div class="card-header">Claim details</div>
            <div class="card-body">
              <dl class="detail-list mb-0">
                <dt>Policy</dt>
                <dd><a [routerLink]="['/policies', c.policyId]">{{ c.policyNumber }}</a>&nbsp;<app-status-badge [status]="c.policyStatus" /></dd>
                <dt>Policy period</dt><dd>{{ c.policyStartDate | date: 'dd MMM yyyy' }} to {{ c.policyEndDate | date: 'dd MMM yyyy' }}</dd>
                <dt>Customer</dt><dd><a [routerLink]="['/customers', c.customerId]">{{ c.customerName }}</a></dd>
                <dt>Incident date</dt><dd>{{ c.incidentDate | date: 'dd MMM yyyy' }}</dd>
                <dt>Claim date</dt><dd>{{ c.claimDate | date: 'dd MMM yyyy' }}</dd>
                <dt>Sum insured</dt><dd>{{ c.sumInsured | currency: 'INR' : 'symbol' : '1.0-2' }}</dd>
                <dt>Claimed amount</dt><dd class="fw-semibold">{{ c.claimedAmount | currency: 'INR' : 'symbol' : '1.0-2' }}</dd>
                <dt>Approved amount</dt>
                <dd class="fw-semibold text-success">{{ c.approvedAmount != null ? (c.approvedAmount | currency: 'INR' : 'symbol' : '1.0-2') : '-' }}</dd>
                <dt>Remarks</dt><dd>{{ c.remarks || '-' }}</dd>
              </dl>
            </div>
          </div>

          <div class="card">
            <div class="card-header"><i class="bi bi-arrow-left-right me-1"></i>Update claim status</div>
            <div class="card-body">
              @if (nextStatuses().length === 0) {
                <p class="text-muted mb-0">This claim is {{ label(c.claimStatus) }}; no further status changes are possible.</p>
              } @else {
                <form [formGroup]="statusForm" (ngSubmit)="updateStatus()" novalidate>
                  <div class="mb-2">
                    <label class="form-label required" for="claimStatus">New status</label>
                    <select id="claimStatus" class="form-select" formControlName="claimStatus">
                      <option value="">Select...</option>
                      @for (s of nextStatuses(); track s) { <option [value]="s">{{ label(s) }}</option> }
                    </select>
                  </div>
                  @if (statusForm.value.claimStatus === 'APPROVED') {
                    <div class="mb-2">
                      <label class="form-label required" for="approvedAmount">Approved amount (INR)</label>
                      <input id="approvedAmount" type="number" min="0.01" step="0.01" class="form-control" formControlName="approvedAmount" />
                      <div class="form-text">Max {{ c.claimedAmount | currency: 'INR' : 'symbol' : '1.0-2' }}. All documents must be verified.</div>
                    </div>
                  }
                  <div class="mb-3">
                    <label class="form-label" for="statusRemarks">Remarks</label>
                    <textarea id="statusRemarks" rows="2" class="form-control" formControlName="remarks"></textarea>
                  </div>
                  <button type="submit" class="btn btn-primary w-100" [disabled]="!statusForm.value.claimStatus">Update status</button>
                </form>
              }
            </div>
          </div>
        </div>

        <!-- Right column: documents -->
        <div class="col-lg-8">
          <div class="card mb-3">
            <div class="card-header d-flex justify-content-between">
              <span><i class="bi bi-list-check me-1"></i>Document checklist ({{ label(c.insuranceType) }})</span>
              <span class="small text-muted">{{ verifiedCount() }} / {{ checklist().length }} verified</span>
            </div>
            <div class="card-body d-flex flex-wrap gap-2">
              @for (item of checklist(); track item.type) {
                <span class="badge border fs-6 fw-normal"
                      [class.text-bg-success]="item.state === 'VERIFIED'"
                      [class.text-bg-warning]="item.state === 'PENDING'"
                      [class.text-bg-danger]="item.state === 'REJECTED'"
                      [class.text-bg-light]="item.state === 'MISSING'">
                  <i class="bi me-1"
                     [class.bi-check-circle]="item.state === 'VERIFIED'"
                     [class.bi-hourglass-split]="item.state === 'PENDING'"
                     [class.bi-x-circle]="item.state === 'REJECTED'"
                     [class.bi-circle]="item.state === 'MISSING'"></i>{{ label(item.type) }}
                </span>
              }
            </div>
          </div>

          <div class="card">
            <div class="card-header d-flex justify-content-between align-items-center">
              <span><i class="bi bi-folder2-open me-1"></i>Documents ({{ documents().length }})</span>
              @if (editable() && !showDocForm()) {
                <button class="btn btn-sm btn-primary" (click)="openDocForm(null)"><i class="bi bi-plus-lg me-1"></i>Add document</button>
              }
            </div>

            @if (showDocForm()) {
              <form class="card-body border-bottom bg-light" [formGroup]="docForm" (ngSubmit)="saveDocument()" novalidate>
                <h6 class="mb-3">{{ editingDocId() ? 'Edit document' : 'Add document metadata' }}</h6>
                <div class="row g-2">
                  <div class="col-md-4">
                    <label class="form-label required" for="documentType">Document type</label>
                    <select id="documentType" class="form-select" formControlName="documentType" [class.is-invalid]="docErr('documentType')">
                      <option value="">Select...</option>
                      @for (t of documentTypes; track t) { <option [value]="t">{{ label(t) }}</option> }
                    </select>
                    <div class="invalid-feedback">{{ docErr('documentType') }}</div>
                  </div>
                  <div class="col-md-4">
                    <label class="form-label required" for="documentReference">Reference number</label>
                    <input id="documentReference" class="form-control" formControlName="documentReference" placeholder="e.g. HB-2026-0012"
                           [class.is-invalid]="docErr('documentReference')" />
                    <div class="invalid-feedback">{{ docErr('documentReference') }}</div>
                  </div>
                  <div class="col-md-4">
                    <label class="form-label" for="receivedDate">Received date</label>
                    <input id="receivedDate" type="date" class="form-control" formControlName="receivedDate" [max]="today"
                           [class.is-invalid]="docErr('receivedDate')" />
                    <div class="invalid-feedback">{{ docErr('receivedDate') }}</div>
                  </div>
                  <div class="col-md-4">
                    <label class="form-label required" for="verificationStatus">Verification status</label>
                    <select id="verificationStatus" class="form-select" formControlName="verificationStatus">
                      @for (s of verificationStatuses; track s) { <option [value]="s">{{ label(s) }}</option> }
                    </select>
                    <div class="form-text">Verified / Rejected need a received date.</div>
                  </div>
                  <div class="col-md-8">
                    <label class="form-label" for="docRemarks">Remarks</label>
                    <input id="docRemarks" class="form-control" formControlName="remarks" />
                  </div>
                </div>
                <div class="d-flex justify-content-end gap-2 mt-3">
                  <button type="button" class="btn btn-outline-secondary" (click)="showDocForm.set(false)">Cancel</button>
                  <button type="submit" class="btn btn-primary">Save document</button>
                </div>
              </form>
            }

            <div class="table-responsive">
              <table class="table table-hover mb-0">
                <thead><tr><th>Type</th><th>Reference</th><th>Received</th><th>Status</th><th>Remarks</th><th></th></tr></thead>
                <tbody>
                  @for (d of documents(); track d.documentId) {
                    <tr>
                      <td>{{ label(d.documentType) }}</td>
                      <td class="fw-semibold">{{ d.documentReference }}</td>
                      <td>{{ d.receivedDate ? (d.receivedDate | date: 'dd MMM yyyy') : 'Not received' }}</td>
                      <td><app-status-badge [status]="d.verificationStatus" /></td>
                      <td class="small">{{ d.remarks || '' }}</td>
                      <td class="table-actions">
                        @if (editable()) {
                          @if (d.verificationStatus !== 'VERIFIED') {
                            <button class="btn btn-sm btn-outline-success me-1" title="Mark verified" (click)="setVerification(d, 'VERIFIED')"><i class="bi bi-check-lg"></i></button>
                          }
                          @if (d.verificationStatus !== 'REJECTED') {
                            <button class="btn btn-sm btn-outline-warning me-1" title="Mark rejected" (click)="setVerification(d, 'REJECTED')"><i class="bi bi-x-lg"></i></button>
                          }
                          <button class="btn btn-sm btn-outline-primary me-1" title="Edit" (click)="openDocForm(d)"><i class="bi bi-pencil"></i></button>
                          <button class="btn btn-sm btn-outline-danger" title="Delete" (click)="removeDocument(d)"><i class="bi bi-trash"></i></button>
                        }
                      </td>
                    </tr>
                  } @empty {
                    <tr><td colspan="6" class="text-center text-muted py-4">No documents recorded for this claim.</td></tr>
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
export class ClaimDetailPage implements OnInit {
  readonly id = input.required<string>();

  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ClaimService);
  private readonly docApi = inject(DocumentService);
  private readonly notify = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);

  protected readonly claim = signal<Claim | null>(null);
  protected readonly documents = signal<ClaimDocument[]>([]);
  protected readonly showDocForm = signal(false);
  protected readonly editingDocId = signal<number | null>(null);
  protected readonly documentTypes = DOCUMENT_TYPES;
  protected readonly verificationStatuses = VERIFICATION_STATUSES;
  protected readonly today = todayIso();
  protected readonly label = label;

  protected readonly editable = computed(() => {
    const c = this.claim();
    return !!c && EDITABLE_CLAIM_STATUSES.includes(c.claimStatus);
  });

  protected readonly nextStatuses = computed<ClaimStatus[]>(() => {
    const c = this.claim();
    return c ? CLAIM_TRANSITIONS[c.claimStatus] : [];
  });

  /** Required document types for this line of business with their current state. */
  protected readonly checklist = computed(() => {
    const c = this.claim();
    if (!c) {
      return [];
    }
    return REQUIRED_DOCUMENTS[c.insuranceType].map((type) => {
      const docs = this.documents().filter((d) => d.documentType === type);
      let state: VerificationStatus | 'MISSING' = 'MISSING';
      if (docs.some((d) => d.verificationStatus === 'VERIFIED')) state = 'VERIFIED';
      else if (docs.some((d) => d.verificationStatus === 'PENDING')) state = 'PENDING';
      else if (docs.length) state = 'REJECTED';
      return { type, state };
    });
  });

  protected readonly verifiedCount = computed(() => this.checklist().filter((i) => i.state === 'VERIFIED').length);

  protected readonly statusForm = this.fb.group({
    claimStatus: ['' as ClaimStatus | ''],
    approvedAmount: [null as number | null],
    remarks: [''],
  });

  protected readonly docForm = this.fb.group({
    documentType: ['' as DocumentType | '', Validators.required],
    documentReference: ['', [Validators.required, Validators.maxLength(100)]],
    receivedDate: ['', notFutureDate()],
    verificationStatus: ['PENDING' as VerificationStatus, Validators.required],
    remarks: ['', Validators.maxLength(500)],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const id = +this.id();
    this.api.get(id).subscribe({
      next: (c) => {
        this.claim.set(c);
        this.statusForm.reset({ claimStatus: '', approvedAmount: c.claimedAmount, remarks: '' });
      },
      error: (e) => {
        this.notify.error(errorMessage(e));
        this.router.navigate(['/claims']);
      },
    });
    this.loadDocuments();
  }

  loadDocuments(): void {
    this.docApi.list({ claimId: +this.id() }).subscribe({ next: (list) => this.documents.set(list) });
  }

  docErr(name: string): string {
    return fieldError(this.docForm, name);
  }

  updateStatus(): void {
    const v = this.statusForm.getRawValue();
    if (!v.claimStatus) {
      return;
    }
    this.api.updateStatus(+this.id(), {
      claimStatus: v.claimStatus,
      approvedAmount: v.claimStatus === 'APPROVED' ? Number(v.approvedAmount) : null,
      remarks: v.remarks || null,
    }).subscribe({
      next: (c) => {
        this.notify.success(`Claim ${c.claimNumber} is now ${label(c.claimStatus)}`);
        this.load();
      },
      error: (e) => this.notify.error(errorMessage(e)),
    });
  }

  openDocForm(doc: ClaimDocument | null): void {
    this.editingDocId.set(doc?.documentId ?? null);
    this.docForm.reset({
      documentType: doc?.documentType ?? '',
      documentReference: doc?.documentReference ?? '',
      receivedDate: doc?.receivedDate ?? '',
      verificationStatus: doc?.verificationStatus ?? 'PENDING',
      remarks: doc?.remarks ?? '',
    });
    this.showDocForm.set(true);
  }

  saveDocument(): void {
    if (this.docForm.invalid) {
      this.docForm.markAllAsTouched();
      return;
    }
    const v = this.docForm.getRawValue();
    const body: DocumentRequest = {
      claimId: +this.id(),
      documentType: v.documentType as DocumentType,
      documentReference: v.documentReference!,
      receivedDate: v.receivedDate || null,
      verificationStatus: v.verificationStatus!,
      remarks: v.remarks || null,
    };
    const docId = this.editingDocId();
    (docId ? this.docApi.update(docId, body) : this.docApi.create(body)).subscribe({
      next: () => {
        this.notify.success('Document saved');
        this.showDocForm.set(false);
        this.loadDocuments();
      },
      error: (e) => {
        applyServerErrors(this.docForm, e);
        this.notify.error(errorMessage(e));
      },
    });
  }

  setVerification(d: ClaimDocument, status: VerificationStatus): void {
    // A document must have a received date before it is verified/rejected; default to today.
    const received = d.receivedDate ?? todayIso();
    this.docApi.updateVerification(d.documentId, status, received, null).subscribe({
      next: () => {
        this.notify.success(`${label(d.documentType)} marked ${label(status)}`);
        this.loadDocuments();
      },
      error: (e) => this.notify.error(errorMessage(e)),
    });
  }

  async removeDocument(d: ClaimDocument): Promise<void> {
    const ok = await this.confirm.ask('Delete document', `Delete document record ${d.documentReference}?`, 'Delete');
    if (!ok) {
      return;
    }
    this.docApi.delete(d.documentId).subscribe({
      next: () => {
        this.notify.success('Document deleted');
        this.loadDocuments();
      },
      error: (e) => this.notify.error(errorMessage(e)),
    });
  }

  async removeClaim(c: Claim): Promise<void> {
    const ok = await this.confirm.ask('Delete claim', `Delete claim ${c.claimNumber} and its document records?`, 'Delete');
    if (!ok) {
      return;
    }
    this.api.delete(c.claimId).subscribe({
      next: () => {
        this.notify.success(`Claim ${c.claimNumber} deleted`);
        this.router.navigate(['/claims']);
      },
      error: (e) => this.notify.error(errorMessage(e)),
    });
  }
}
