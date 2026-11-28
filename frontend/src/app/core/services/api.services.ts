import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Claim, ClaimDocument, ClaimRequest, ClaimStatusRequest, Customer, CustomerRequest,
  DashboardSummary, DocumentRequest, InsuranceProduct, Policy, PolicyRequest, PolicyStatus,
  ProductRequest, VerificationStatus,
} from '../models';
import { CrudService } from './crud.service';

@Injectable({ providedIn: 'root' })
export class CustomerService extends CrudService<Customer, CustomerRequest> {
  constructor() {
    super('customers');
  }
}

@Injectable({ providedIn: 'root' })
export class ProductService extends CrudService<InsuranceProduct, ProductRequest> {
  constructor() {
    super('insurance-products');
  }

  updateStatus(id: number, active: boolean): Observable<InsuranceProduct> {
    return this.http.patch<InsuranceProduct>(`${this.baseUrl}/${id}/status`, { active });
  }
}

@Injectable({ providedIn: 'root' })
export class PolicyService extends CrudService<Policy, PolicyRequest> {
  constructor() {
    super('policies');
  }

  updateStatus(id: number, policyStatus: PolicyStatus): Observable<Policy> {
    return this.http.patch<Policy>(`${this.baseUrl}/${id}/status`, { policyStatus });
  }

  renew(id: number, premiumAmount: number | null): Observable<Policy> {
    return this.http.post<Policy>(`${this.baseUrl}/${id}/renew`, { premiumAmount });
  }
}

@Injectable({ providedIn: 'root' })
export class ClaimService extends CrudService<Claim, ClaimRequest> {
  constructor() {
    super('claims');
  }

  updateStatus(id: number, body: ClaimStatusRequest): Observable<Claim> {
    return this.http.patch<Claim>(`${this.baseUrl}/${id}/status`, body);
  }
}

@Injectable({ providedIn: 'root' })
export class DocumentService extends CrudService<ClaimDocument, DocumentRequest> {
  constructor() {
    super('claim-documents');
  }

  updateVerification(
    id: number,
    verificationStatus: VerificationStatus,
    receivedDate: string | null,
    remarks: string | null,
  ): Observable<ClaimDocument> {
    return this.http.patch<ClaimDocument>(`${this.baseUrl}/${id}/verification`, {
      verificationStatus, receivedDate, remarks,
    });
  }
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);

  summary(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(`${environment.apiUrl}/dashboard/summary`);
  }
}
