# ER diagram

![ER diagram](er-diagram.png)

(Source: `er-diagram.dot`, rendered with Graphviz. The same model in Mermaid, which GitHub renders automatically, is below.)

```mermaid
erDiagram
    CUSTOMERS ||--o{ POLICIES : "holds"
    INSURANCE_PRODUCTS ||--o{ POLICIES : "used by"
    POLICIES ||--o{ CLAIMS : "has"
    CLAIMS ||--o{ CLAIM_DOCUMENTS : "has"

    CUSTOMERS {
        BIGINT customer_id PK
        VARCHAR customer_code UK
        VARCHAR full_name
        DATE date_of_birth
        VARCHAR phone
        VARCHAR email UK
        VARCHAR address "nullable"
    }
    INSURANCE_PRODUCTS {
        BIGINT product_id PK
        VARCHAR product_code UK
        VARCHAR product_name
        VARCHAR insurance_type
        VARCHAR description "nullable"
        DECIMAL base_premium
        BIT active
    }
    POLICIES {
        BIGINT policy_id PK
        VARCHAR policy_number UK
        BIGINT customer_id FK
        BIGINT product_id FK
        DATE start_date
        DATE end_date
        DECIMAL premium_amount
        DECIMAL sum_insured
        VARCHAR policy_status
    }
    CLAIMS {
        BIGINT claim_id PK
        VARCHAR claim_number UK
        BIGINT policy_id FK
        DATE incident_date
        DATE claim_date
        DECIMAL claimed_amount
        DECIMAL approved_amount "nullable"
        VARCHAR claim_status
        VARCHAR remarks "nullable"
    }
    CLAIM_DOCUMENTS {
        BIGINT document_id PK
        BIGINT claim_id FK
        VARCHAR document_type
        VARCHAR document_reference
        DATE received_date "nullable"
        VARCHAR verification_status
        VARCHAR remarks "nullable"
    }
```

## Relationships

| Parent | Child | Cardinality | Foreign key | Optional? |
|--------|-------|-------------|-------------|-----------|
| customers | policies | 1 : 0..N | `policies.customer_id` -> `customers.customer_id` | A customer may have no policies; every policy must have a customer |
| insurance_products | policies | 1 : 0..N | `policies.product_id` -> `insurance_products.product_id` | A product may be unused; every policy must have a product |
| policies | claims | 1 : 0..N | `claims.policy_id` -> `policies.policy_id` | A policy may have no claims; every claim must reference a policy |
| claims | claim_documents | 1 : 0..N | `claim_documents.claim_id` -> `claims.claim_id` | A claim may have no documents; every document belongs to a claim |

## Status and deletion rules

| Entity | Delete allowed when | Otherwise use |
|--------|--------------------|---------------|
| Customer | No policies | (keep record) |
| Insurance product | Not used by any policy | Deactivate (`active = false`) |
| Policy | No claims | Status CANCELLED (history retained) |
| Claim | Status REGISTERED (its documents are deleted too) | Status REJECTED / CLOSED |
| Claim document | Claim is REGISTERED / UNDER_REVIEW / PENDING_DOCUMENTS | - |
