package com.insurance.admin.entity;

/**
 * PENDING  - document expected / received but not yet checked
 * VERIFIED - document received and accepted
 * REJECTED - document received but not acceptable (re-submission needed)
 */
public enum VerificationStatus {
    PENDING, VERIFIED, REJECTED
}
