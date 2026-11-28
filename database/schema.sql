-- =====================================================================
-- Insurance Policy and Claims Administration System - MySQL schema
-- Engine: InnoDB, charset utf8mb4. Compatible with MySQL 8.x and TiDB.
--
-- NOTE: Running this script is OPTIONAL. The Spring Boot application
-- creates the same tables automatically (spring.jpa.hibernate.ddl-auto=update).
-- Use it to create the schema by hand or to document the design.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS insurance_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE insurance_db;

-- ---------------------------------------------------------------------
-- 1. customers : policy holders                          (1 customer -> N policies)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customers (
    customer_id    BIGINT        NOT NULL AUTO_INCREMENT,
    customer_code  VARCHAR(20)   NOT NULL,
    full_name      VARCHAR(100)  NOT NULL,
    date_of_birth  DATE          NOT NULL,
    phone          VARCHAR(15)   NOT NULL,
    email          VARCHAR(100)  NOT NULL,
    address        VARCHAR(255)  NULL,
    CONSTRAINT pk_customers PRIMARY KEY (customer_id),
    CONSTRAINT uk_customers_code  UNIQUE (customer_code),
    CONSTRAINT uk_customers_email UNIQUE (email)
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 2. insurance_products : plans that can be sold          (1 product -> N policies)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS insurance_products (
    product_id      BIGINT         NOT NULL AUTO_INCREMENT,
    product_code    VARCHAR(20)    NOT NULL,
    product_name    VARCHAR(100)   NOT NULL,
    insurance_type  VARCHAR(20)    NOT NULL,   -- HEALTH | LIFE | MOTOR | HOME | TRAVEL
    description     VARCHAR(500)   NULL,
    base_premium    DECIMAL(12,2)  NOT NULL,
    active          BIT(1)         NOT NULL DEFAULT b'1',
    CONSTRAINT pk_insurance_products PRIMARY KEY (product_id),
    CONSTRAINT uk_products_code UNIQUE (product_code)
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 3. policies : a policy belongs to ONE customer and ONE product
--               a policy can have MANY claims
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS policies (
    policy_id       BIGINT         NOT NULL AUTO_INCREMENT,
    policy_number   VARCHAR(30)    NOT NULL,
    customer_id     BIGINT         NOT NULL,
    product_id      BIGINT         NOT NULL,
    start_date      DATE           NOT NULL,
    end_date        DATE           NOT NULL,
    premium_amount  DECIMAL(12,2)  NOT NULL,
    sum_insured     DECIMAL(14,2)  NOT NULL,
    policy_status   VARCHAR(20)    NOT NULL,   -- ACTIVE | EXPIRED | CANCELLED | RENEWED
    CONSTRAINT pk_policies PRIMARY KEY (policy_id),
    CONSTRAINT uk_policies_number UNIQUE (policy_number),
    CONSTRAINT fk_policy_customer FOREIGN KEY (customer_id) REFERENCES customers (customer_id),
    CONSTRAINT fk_policy_product  FOREIGN KEY (product_id)  REFERENCES insurance_products (product_id)
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 4. claims : a claim references ONE existing policy
--             a claim can have MANY document metadata records
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS claims (
    claim_id         BIGINT         NOT NULL AUTO_INCREMENT,
    claim_number     VARCHAR(30)    NOT NULL,
    policy_id        BIGINT         NOT NULL,
    incident_date    DATE           NOT NULL,
    claim_date       DATE           NOT NULL,
    claimed_amount   DECIMAL(14,2)  NOT NULL,
    approved_amount  DECIMAL(14,2)  NULL,      -- optional: set when the claim is approved
    claim_status     VARCHAR(20)    NOT NULL,  -- REGISTERED | UNDER_REVIEW | PENDING_DOCUMENTS | APPROVED | REJECTED | SETTLED | CLOSED
    remarks          VARCHAR(500)   NULL,
    CONSTRAINT pk_claims PRIMARY KEY (claim_id),
    CONSTRAINT uk_claims_number UNIQUE (claim_number),
    CONSTRAINT fk_claim_policy FOREIGN KEY (policy_id) REFERENCES policies (policy_id)
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 5. claim_documents : metadata only (files are stored outside this system)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS claim_documents (
    document_id          BIGINT        NOT NULL AUTO_INCREMENT,
    claim_id             BIGINT        NOT NULL,
    document_type        VARCHAR(30)   NOT NULL,  -- CLAIM_FORM | ID_PROOF | HOSPITAL_BILL | ...
    document_reference   VARCHAR(100)  NOT NULL,
    received_date        DATE          NULL,      -- optional: NULL until the document arrives
    verification_status  VARCHAR(20)   NOT NULL,  -- PENDING | VERIFIED | REJECTED
    remarks              VARCHAR(500)  NULL,
    CONSTRAINT pk_claim_documents PRIMARY KEY (document_id),
    CONSTRAINT fk_document_claim FOREIGN KEY (claim_id) REFERENCES claims (claim_id)
) ENGINE = InnoDB;

-- Helpful indexes for list filters (FK columns are indexed automatically by InnoDB)
CREATE INDEX idx_policies_status ON policies (policy_status);
CREATE INDEX idx_claims_status   ON claims (claim_status);
CREATE INDEX idx_documents_status ON claim_documents (verification_status);
