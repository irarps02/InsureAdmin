// Typed models matching the Spring Boot DTOs.

export type InsuranceType = 'HEALTH' | 'LIFE' | 'MOTOR' | 'HOME' | 'TRAVEL';
export type PolicyStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'RENEWED';
export type ClaimStatus =
  | 'REGISTERED' | 'UNDER_REVIEW' | 'PENDING_DOCUMENTS'
  | 'APPROVED' | 'REJECTED' | 'SETTLED' | 'CLOSED';
export type DocumentType =
  | 'CLAIM_FORM' | 'ID_PROOF' | 'POLICY_COPY' | 'MEDICAL_REPORT' | 'HOSPITAL_BILL'
  | 'POLICE_REPORT' | 'REPAIR_ESTIMATE' | 'PHOTOS' | 'DEATH_CERTIFICATE' | 'OTHER';
export type VerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export const INSURANCE_TYPES: InsuranceType[] = ['HEALTH', 'LIFE', 'MOTOR', 'HOME', 'TRAVEL'];
export const POLICY_STATUSES: PolicyStatus[] = ['ACTIVE', 'EXPIRED', 'CANCELLED', 'RENEWED'];
export const CLAIM_STATUSES: ClaimStatus[] = [
  'REGISTERED', 'UNDER_REVIEW', 'PENDING_DOCUMENTS', 'APPROVED', 'REJECTED', 'SETTLED', 'CLOSED',
];
export const DOCUMENT_TYPES: DocumentType[] = [
  'CLAIM_FORM', 'ID_PROOF', 'POLICY_COPY', 'MEDICAL_REPORT', 'HOSPITAL_BILL',
  'POLICE_REPORT', 'REPAIR_ESTIMATE', 'PHOTOS', 'DEATH_CERTIFICATE', 'OTHER',
];
export const VERIFICATION_STATUSES: VerificationStatus[] = ['PENDING', 'VERIFIED', 'REJECTED'];

/** Mirrors ClaimStatus.allowedNext() on the server so the UI only offers valid moves. */
export const CLAIM_TRANSITIONS: Record<ClaimStatus, ClaimStatus[]> = {
  REGISTERED: ['UNDER_REVIEW', 'PENDING_DOCUMENTS', 'REJECTED', 'CLOSED'],
  UNDER_REVIEW: ['PENDING_DOCUMENTS', 'APPROVED', 'REJECTED'],
  PENDING_DOCUMENTS: ['UNDER_REVIEW', 'REJECTED', 'CLOSED'],
  APPROVED: ['SETTLED'],
  REJECTED: ['CLOSED'],
  SETTLED: ['CLOSED'],
  CLOSED: [],
};

/** Advisory document checklist per line of business (shown on the claim page). */
export const REQUIRED_DOCUMENTS: Record<InsuranceType, DocumentType[]> = {
  HEALTH: ['CLAIM_FORM', 'ID_PROOF', 'HOSPITAL_BILL', 'MEDICAL_REPORT'],
  MOTOR: ['CLAIM_FORM', 'ID_PROOF', 'REPAIR_ESTIMATE', 'PHOTOS'],
  HOME: ['CLAIM_FORM', 'ID_PROOF', 'PHOTOS', 'REPAIR_ESTIMATE'],
  LIFE: ['CLAIM_FORM', 'ID_PROOF', 'POLICY_COPY', 'DEATH_CERTIFICATE'],
  TRAVEL: ['CLAIM_FORM', 'ID_PROOF', 'MEDICAL_REPORT', 'HOSPITAL_BILL'],
};

export const EDITABLE_CLAIM_STATUSES: ClaimStatus[] = ['REGISTERED', 'UNDER_REVIEW', 'PENDING_DOCUMENTS'];

export interface Customer {
  customerId: number;
  customerCode: string;
  fullName: string;
  dateOfBirth: string;
  phone: string;
  email: string;
  address: string | null;
}
export type CustomerRequest = Omit<Customer, 'customerId'>;

export interface InsuranceProduct {
  productId: number;
  productCode: string;
  productName: string;
  insuranceType: InsuranceType;
  description: string | null;
  basePremium: number;
  active: boolean;
}
export type ProductRequest = Omit<InsuranceProduct, 'productId'>;

export interface Policy {
  policyId: number;
  policyNumber: string;
  customerId: number;
  customerCode: string;
  customerName: string;
  productId: number;
  productCode: string;
  productName: string;
  insuranceType: InsuranceType;
  startDate: string;
  endDate: string;
  premiumAmount: number;
  sumInsured: number;
  policyStatus: PolicyStatus;
}
export interface PolicyRequest {
  customerId: number;
  productId: number;
  startDate: string;
  endDate: string;
  premiumAmount: number;
  sumInsured: number;
}

export interface Claim {
  claimId: number;
  claimNumber: string;
  policyId: number;
  policyNumber: string;
  policyStatus: PolicyStatus;
  policyStartDate: string;
  policyEndDate: string;
  sumInsured: number;
  customerId: number;
  customerName: string;
  productName: string;
  insuranceType: InsuranceType;
  incidentDate: string;
  claimDate: string;
  claimedAmount: number;
  approvedAmount: number | null;
  claimStatus: ClaimStatus;
  remarks: string | null;
}
export interface ClaimRequest {
  policyId: number;
  incidentDate: string;
  claimDate: string;
  claimedAmount: number;
  remarks: string | null;
}
export interface ClaimStatusRequest {
  claimStatus: ClaimStatus;
  approvedAmount: number | null;
  remarks: string | null;
}

export interface ClaimDocument {
  documentId: number;
  claimId: number;
  claimNumber: string;
  claimStatus: ClaimStatus;
  customerName: string;
  documentType: DocumentType;
  documentReference: string;
  receivedDate: string | null;
  verificationStatus: VerificationStatus;
  remarks: string | null;
}
export interface DocumentRequest {
  claimId: number;
  documentType: DocumentType;
  documentReference: string;
  receivedDate: string | null;
  verificationStatus: VerificationStatus;
  remarks: string | null;
}

export interface DashboardSummary {
  totalCustomers: number;
  activeProducts: number;
  totalPolicies: number;
  activePolicies: number;
  totalClaims: number;
  openClaims: number;
  pendingDocuments: number;
  totalClaimedAmount: number;
  totalApprovedAmount: number;
  policiesByStatus: Record<PolicyStatus, number>;
  claimsByStatus: Record<ClaimStatus, number>;
  policiesExpiringSoon: Policy[];
  recentClaims: Claim[];
}

export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  fieldErrors: Record<string, string> | null;
}

/** Today's date as yyyy-MM-dd in the browser's local time zone. */
export function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Converts an enum value like PENDING_DOCUMENTS into "Pending Documents". */
export function label(value: string | null | undefined): string {
  if (!value) {
    return '';
  }
  return value
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
