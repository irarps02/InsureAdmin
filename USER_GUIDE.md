# User Guide - Insurance Policy and Claims Administration System

This guide explains how policy administration executives, claims officers and operations supervisors use the
application day to day. For installation see [README.md](README.md).

**Open the app:** http://localhost:4200 (local) or your Vercel URL. The navigation bar at the top links to every
module: **Dashboard, Customers, Products, Policies, Claims, Documents**.

---

## 1. Typical workflow

```
Customer + Product  ->  Issue Policy  ->  Register Claim  ->  Record Documents  ->  Verify Documents
                                                   |                                       |
                                                   +-->  Under Review -> Approved -> Settled -> Closed
                                                                   \-> Rejected -> Closed
```

1. Create the **customer** (policy holder) and make sure the **product** exists and is active.
2. **Issue a policy** for the customer and product.
3. When an incident happens, **register a claim** against the policy (incident date must be inside the policy period).
4. Add **document metadata** for the documents the customer must provide; verify them when received.
5. Move the **claim status** forward; approve once all documents are verified, then settle and close.
6. Supervisors monitor everything on the **Dashboard**.

## 2. Dashboard

![Dashboard](docs/images/01-dashboard.png)

- **Cards** (click to open the filtered list): customers, active products, active policies, total claims,
  open claims (Registered + Under Review + Pending Documents + Approved), pending documents.
- **Claims by status**: one bar per status; click a row to see those claims. Totals of claimed and approved amounts.
- **Policies by status**: Active / Expired / Cancelled / Renewed counts.
- **Active policies expiring in 30 days**: candidates for renewal.
- **Recent claims**: the five latest claims.
- **Refresh** reloads the figures.

## 3. Customers

![Customer list with search](docs/images/02-customers-search.png)

| Task | How |
|------|-----|
| Find a customer | Type in the search box (code, name, email or phone). Results filter as you type. |
| Add | **New customer** -> fill the form -> **Save customer**. |
| View | Click the name or the eye icon. The details page lists the customer's policies and has an **Issue policy** shortcut. |
| Edit | Pencil icon -> change fields -> **Save customer**. |
| Delete | Bin icon -> confirm. Only possible if the customer holds **no policies**. |

Validation (shown under each field):

![Validation messages](docs/images/03-customer-validation.png)

- Customer code: required, letters/digits/hyphens, max 20, unique (saved in upper case).
- Full name 2-100 characters; date of birth in the past and age **18-100**; phone 10-14 digits (optional leading +);
  valid and unique email; address optional (max 255).

## 4. Insurance products

| Task | How |
|------|-----|
| Add / edit | **New product** or pencil icon. Code (unique), name, type (Health, Life, Motor, Home, Travel), base premium > 0, description, Active switch. |
| Filter | Search box and *All / Active only / Inactive only*. |
| Deactivate / activate | Pause / play icon. Inactive products cannot be used for new policies or renewals; existing policies are unaffected. |
| Delete | Bin icon. Blocked if any policy uses the product - deactivate it instead. |

## 5. Policies

![Issue policy form](docs/images/11-policy-form.png)

**Issue a policy:** Policies -> **Issue policy** (or *Issue policy* on a customer page).
Choose customer and product - the premium is pre-filled from the product's base premium. Default period is one year
starting today. Enter the sum insured and click **Issue policy**. The policy number (e.g. `POL-2026-00007`) is
generated automatically and the status is **Active**.

Rules: end date after start date; term at most 30 years; a new policy cannot end in the past; the product must be active.

![Policy details](docs/images/10-policy-detail.png)

On the **policy details** page:

| Button | Effect |
|--------|--------|
| **Edit** | Change customer, product, dates or amounts (Active / Expired policies only). If claims exist, the customer cannot change and the new period must still contain every claim's incident date. |
| **Renew** | Enter the renewal premium -> **Confirm renewal**. A new Active policy starts the day after this one ends, with the same term; this policy becomes **Renewed**. |
| **Mark expired** | Active -> Expired. |
| **Cancel policy** | Active -> Cancelled (blocked while the policy has open claims). Cancelled policies cannot receive claims. |
| **Register claim** | Opens the claim form with this policy selected. |
| **Delete policy** | Only for policies with **no claims**; otherwise cancel it to keep history. |

Status changes are final (they cannot be reversed), so the app asks for confirmation.

## 6. Claims

**Register a claim:** Claims -> **Register claim** (or from a policy). Select the policy - its period and sum insured
are shown. Enter incident date, claim date, claimed amount and remarks -> **Register claim**.
The claim number (e.g. `CLM-2026-00006`) is generated and the status is **Registered**.

Rules checked by the server:
- The policy must exist and not be cancelled.
- **The incident date must fall within the policy period** (start and end dates inclusive).
- Claim date on or after the incident date; neither date in the future.
- Claimed amount greater than 0 and not more than the sum insured.

If the incident date is outside the policy period the form shows a warning, and on submit the server rejects the
claim with a clear message - nothing is saved:

![Claim outside policy dates rejected](docs/images/06-claim-rejected.png)

**Claim details page:**

![Claim details with documents](docs/images/08-claim-docs.png)

- **Claim details**: policy, period, customer, dates, amounts, remarks.
- **Update claim status**: the list only offers valid next statuses:

  | Current | Can move to |
  |---------|-------------|
  | Registered | Under Review, Pending Documents, Rejected, Closed |
  | Under Review | Pending Documents, Approved, Rejected |
  | Pending Documents | Under Review, Rejected, Closed |
  | Approved | Settled |
  | Rejected / Settled | Closed |
  | Closed | - |

  **Approved** requires an approved amount (greater than 0, not more than the claimed amount) and **all documents
  verified**. Rejecting clears the approved amount.
- **Edit** (pencil) is available while the claim is Registered, Under Review or Pending Documents.
- **Delete** is only allowed for Registered claims (its document records are removed too). Otherwise use Rejected or Closed so history is kept.

## 7. Claim documents

The application stores **document metadata only** (no files are uploaded).

On a claim page:
- **Document checklist** shows the documents usually needed for the product type (e.g. Health: claim form, ID proof,
  hospital bill, medical report) - grey = missing, yellow = pending, green = verified, red = rejected.
- **Add document**: type, reference number, received date (empty if not yet received), verification status, remarks.
- **Tick** = mark verified, **cross** = mark rejected (today is used as the received date if none was entered),
  **pencil** = edit, **bin** = delete.
- Documents can only be changed while the claim is Registered, Under Review or Pending Documents.

**Documents** page (navigation bar) = the pending-document view across all claims. It opens filtered to
**Pending**; use the buttons to see All / Verified / Rejected, or search by reference, type or claim number.
Click a claim number to work on it.

![Pending documents](docs/images/09-pending-docs.png)

## 8. Screenshot guide for the report

The assignment asks for eight screenshots. Suggested way to capture each one (take them on your own machine):

| # | Screenshot | What to capture |
|---|-----------|-----------------|
| 1 | Project setup | VS Code Explorer with `backend/` (controller, service, repository, entity, `pom.xml`, `application.properties`) and `frontend/` (`src/app`, `package.json`, `angular.json`) expanded. |
| 2 | Home / dashboard | The Dashboard page with the navigation bar. |
| 3 | Create | The *New customer* (or *Issue policy*) form filled in, then the saved record's details page / success message. |
| 4 | Read / list | Customers or Policies list with a search term applied, plus a details page. |
| 5 | Update | Editing a customer's address, then the details page after a browser refresh (F5) showing the new value. |
| 6 | Delete / status | Cancelling a policy or deactivating a product (confirmation dialog and resulting list), or deleting a customer without policies. |
| 7 | API / backend | Postman showing request and response for a GET, POST, PUT and DELETE/PATCH (e.g. the Collection Runner results). |
| 8 | Database | MySQL Workbench: the five tables, `SELECT * FROM policies;` rows, and the foreign keys (table inspector or the query at the end of `database/sample-data.sql`). |

## 9. Demonstrating the required test scenarios

| Scenario | Steps in the UI |
|----------|-----------------|
| Create customer/product and issue a policy | Customers -> New customer; Products -> New product; customer page -> Issue policy. |
| Register a claim within policy validity | Policy page -> Register claim with an incident date inside the period. |
| Attempt a claim outside policy dates | Same form, incident date before the policy start -> error toast, nothing saved. |
| Add document metadata and update verification | Claim page -> Add document (Pending) -> tick to verify -> checklist turns green. |
| Update claim status and verify dashboard grouping | Note the dashboard counts -> move the claim to Under Review / Approved -> refresh the dashboard. |

Record Pass/Fail in [docs/TESTING.md](docs/TESTING.md).

## 10. Messages you may see

| Message | Meaning |
|---------|---------|
| Green toast "... saved" | The operation succeeded and is stored in MySQL. |
| Red toast with a reason | The server refused the operation (validation or business rule); nothing was changed. |
| "Cannot reach the server" | The Spring Boot API is not running or is waking up (Render free tier: wait about a minute and retry). |
| Red text under a field | Fix the field before saving. |
