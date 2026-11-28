package com.insurance.admin.entity;

import java.util.EnumSet;
import java.util.Set;

/**
 * Lifecycle of a claim with the transitions that are allowed from each status.
 */
public enum ClaimStatus {
    REGISTERED,
    UNDER_REVIEW,
    PENDING_DOCUMENTS,
    APPROVED,
    REJECTED,
    SETTLED,
    CLOSED;

    /** Statuses a claim may move to from this status. */
    public Set<ClaimStatus> allowedNext() {
        return switch (this) {
            case REGISTERED -> EnumSet.of(UNDER_REVIEW, PENDING_DOCUMENTS, REJECTED, CLOSED);
            case UNDER_REVIEW -> EnumSet.of(PENDING_DOCUMENTS, APPROVED, REJECTED);
            case PENDING_DOCUMENTS -> EnumSet.of(UNDER_REVIEW, REJECTED, CLOSED);
            case APPROVED -> EnumSet.of(SETTLED);
            case REJECTED, SETTLED -> EnumSet.of(CLOSED);
            case CLOSED -> EnumSet.noneOf(ClaimStatus.class);
        };
    }

    /** A claim is "open" while it is still being worked on. */
    public boolean isOpen() {
        return this == REGISTERED || this == UNDER_REVIEW || this == PENDING_DOCUMENTS || this == APPROVED;
    }

    /** Claim details and documents can only be edited while the claim is in an early status. */
    public boolean isEditable() {
        return this == REGISTERED || this == UNDER_REVIEW || this == PENDING_DOCUMENTS;
    }
}
