# Testing and results

Run each test in the UI (http://localhost:4200) **and/or** with the Postman collection
(`postman/Insurance-Admin-API.postman_collection.json`, run with the Collection Runner in order).
Fill in the **Actual result** column with Pass / Fail after you run the tests.

## Common CRUD and validation tests

| # | Test case | Steps / input | Expected result | Actual result |
|---|-----------|---------------|-----------------|---------------|
| 1 | Create / read | Customers -> New customer -> fill valid data -> Save; open list and details | Record persists and is displayed (201 in Postman) | Pass / Fail |
| 2 | Update | Edit the customer's address -> Save -> refresh the page (F5) | Updated value persists after refresh (200) | Pass / Fail |
| 3 | Delete / status | Delete a customer with no policies; deactivate a product that is in use | Customer removed (204); product shows *Inactive* | Pass / Fail |
| 4 | Invalid input | Submit the customer form empty; email `abc`; date of birth in the future | Field-level validation errors; nothing saved (400 in Postman) | Pass / Fail |
| 5 | Business rule | Delete a policy that has claims | Rejected with 409 "has claims and cannot be deleted" | Pass / Fail |

## Project-specific scenarios (section 9)

| # | Scenario | Steps / input | Expected result | Actual result |
|---|----------|---------------|-----------------|---------------|
| 6 | Create customer/product and issue a policy | Create customer + product; Policies -> Issue policy for them | Policy saved with number `POL-YYYY-NNNNN`, status Active | Pass / Fail |
| 7 | Register a claim within policy validity | Policy -> Register claim; incident date inside the period | Claim saved as `CLM-YYYY-NNNNN`, status Registered | Pass / Fail |
| 8 | Claim outside policy dates is rejected | Register claim with incident date before the policy start | Warning on form; server rejects with 422 "outside the policy period"; no row saved | Pass / Fail |
| 9 | Add document metadata and update verification | Claim -> Add document (Pending) -> click the tick to verify | Document saved; status changes Pending -> Verified; checklist updates | Pass / Fail |
| 10 | Update claim status and verify dashboard grouping | Move claim Registered -> Under Review -> Approved (after docs verified) | Status changes; dashboard "Claims by status" counts move accordingly | Pass / Fail |

## Extra business rules worth demonstrating

| Rule | How to trigger | Expected |
|------|----------------|----------|
| Approve with pending documents | Approve a claim that has a Pending document | 422 "All claim documents must be VERIFIED" |
| Approved amount larger than claimed | Approve with amount > claimed | 422 |
| Invalid status transition | PATCH an Approved claim back to Registered | 422 with list of allowed statuses |
| Claimed amount above sum insured | Register claim with a huge amount | 422 |
| Inactive product | Issue a policy for an inactive product | 422 |
| Cancel policy with open claims | Cancel a policy whose claim is Under Review | 422 |
| Duplicate business identifier | Create a customer with an existing email / code | 409 |
| Minor customer | Date of birth less than 18 years ago | 422 |

## Automated rule check performed during development

The service layer was exercised with 22 scripted scenarios (customer uniqueness and age, policy period,
claim period and amount, delete protection, document verification, approval rules, invalid transitions,
renewal, inactive products, dashboard grouping) - all passed.
