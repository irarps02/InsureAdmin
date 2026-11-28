package com.insurance.admin.entity;

/**
 * Lifecycle of a policy.
 * ACTIVE -> EXPIRED | CANCELLED | RENEWED (via renewal)
 * EXPIRED -> RENEWED (via renewal)
 * CANCELLED and RENEWED are final.
 */
public enum PolicyStatus {
    ACTIVE, EXPIRED, CANCELLED, RENEWED
}
