# REST API endpoint summary

Base URL: `http://localhost:8080/api` (local) or `https://<your-render-service>.onrender.com/api` (cloud).
All requests and responses are JSON. Dates use `yyyy-MM-dd`.

## Status codes

| Code | Meaning in this API |
|------|---------------------|
| 200 OK | Read / update succeeded |
| 201 Created | Record created (also returned by policy renewal) |
| 204 No Content | Record deleted |
| 400 Bad Request | Validation failed (missing / malformed / out-of-range fields) - see `fieldErrors` |
| 404 Not Found | ID does not exist |
| 409 Conflict | Duplicate business identifier, or delete blocked because the record is in use |
| 422 Unprocessable Entity | Business rule violated (e.g. claim outside policy period) |

Error body (every error):

```json
{
  "timestamp": "2026-11-28T17:30:12.123",
  "status": 422,
  "error": "Unprocessable Entity",
  "message": "Incident date 2026-02-01 is outside the policy period 2026-06-01 to 2027-05-31",
  "path": "/api/claims",
  "fieldErrors": null
}
```

## Customers - `/api/customers`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/customers?search=` | List (search code / name / email / phone) |
| GET | `/api/customers/{id}` | Get by ID |
| POST | `/api/customers` | Create |
| PUT | `/api/customers/{id}` | Update |
| DELETE | `/api/customers/{id}` | Delete (409 if the customer holds policies) |

```json
{ "customerCode": "CUST-006", "fullName": "Neha Gupta", "dateOfBirth": "1990-05-05",
  "phone": "9123456789", "email": "neha@example.com", "address": "Pune" }
```
Rules: unique code and email; age 18-100; phone 10-14 digits.

## Insurance products - `/api/insurance-products`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/insurance-products?search=&active=true` | List |
| GET | `/api/insurance-products/{id}` | Get by ID |
| POST | `/api/insurance-products` | Create |
| PUT | `/api/insurance-products/{id}` | Update |
| PATCH | `/api/insurance-products/{id}/status` | Activate / deactivate `{ "active": false }` |
| DELETE | `/api/insurance-products/{id}` | Delete (409 if used by policies - deactivate instead) |

```json
{ "productCode": "HLT-002", "productName": "Senior Health", "insuranceType": "HEALTH",
  "description": "Cover for 60+", "basePremium": 18000.00, "active": true }
```
`insuranceType`: HEALTH, LIFE, MOTOR, HOME, TRAVEL.

## Policies - `/api/policies`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/policies?search=&status=&customerId=` | List |
| GET | `/api/policies/{id}` | Get by ID |
| POST | `/api/policies` | Issue a policy (number auto-generated, status ACTIVE) |
| PUT | `/api/policies/{id}` | Update (not allowed for CANCELLED / RENEWED) |
| PATCH | `/api/policies/{id}/status` | `{ "policyStatus": "CANCELLED" }` or `EXPIRED` (only from ACTIVE) |
| POST | `/api/policies/{id}/renew` | Renew; optional `{ "premiumAmount": 12500 }`; returns the new policy |
| DELETE | `/api/policies/{id}` | Delete (409 if the policy has claims - cancel instead) |

```json
{ "customerId": 1, "productId": 1, "startDate": "2026-11-28", "endDate": "2027-11-27",
  "premiumAmount": 12000.00, "sumInsured": 500000.00 }
```
Rules: customer and product must exist; product must be active; end after start; term at most 30 years;
cannot cancel while the policy has open claims; edits cannot exclude existing claims.

## Claims - `/api/claims`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/claims?search=&status=&policyId=` | List |
| GET | `/api/claims/{id}` | Get by ID |
| POST | `/api/claims` | Register (number auto-generated, status REGISTERED) |
| PUT | `/api/claims/{id}` | Update (only REGISTERED / UNDER_REVIEW / PENDING_DOCUMENTS) |
| PATCH | `/api/claims/{id}/status` | `{ "claimStatus": "APPROVED", "approvedAmount": 40000, "remarks": "..." }` |
| DELETE | `/api/claims/{id}` | Delete (only REGISTERED; otherwise use REJECTED / CLOSED) |

```json
{ "policyId": 1, "incidentDate": "2026-11-20", "claimDate": "2026-11-22",
  "claimedAmount": 25000.00, "remarks": "Hospitalisation" }
```
Rules: policy must exist and not be CANCELLED; **incident date must be within the policy period**;
claim date on/after incident date; no future dates; claimed amount at most the sum insured.

Allowed status transitions:

| From | To |
|------|----|
| REGISTERED | UNDER_REVIEW, PENDING_DOCUMENTS, REJECTED, CLOSED |
| UNDER_REVIEW | PENDING_DOCUMENTS, APPROVED, REJECTED |
| PENDING_DOCUMENTS | UNDER_REVIEW, REJECTED, CLOSED |
| APPROVED | SETTLED |
| REJECTED / SETTLED | CLOSED |
| CLOSED | (none) |

APPROVED needs `approvedAmount` (> 0 and at most the claimed amount) and all documents VERIFIED.

## Claim documents (metadata) - `/api/claim-documents`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/claim-documents?claimId=&status=&search=` | List (status = PENDING gives the pending-document view) |
| GET | `/api/claim-documents/{id}` | Get by ID |
| POST | `/api/claim-documents` | Add metadata |
| PUT | `/api/claim-documents/{id}` | Update metadata |
| PATCH | `/api/claim-documents/{id}/verification` | `{ "verificationStatus": "VERIFIED", "receivedDate": "2026-11-28" }` |
| DELETE | `/api/claim-documents/{id}` | Delete |

```json
{ "claimId": 1, "documentType": "HOSPITAL_BILL", "documentReference": "HB-2026-0012",
  "receivedDate": null, "verificationStatus": "PENDING", "remarks": null }
```
Rules: claim must be editable (REGISTERED / UNDER_REVIEW / PENDING_DOCUMENTS); VERIFIED / REJECTED need a received date.

## Dashboard and health

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/dashboard/summary` | Counts, policies by status, claims by status, pending documents, expiring policies, recent claims |
| GET | `/api/health` | `{ "status": "UP" }` |
