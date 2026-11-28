package com.insurance.admin.dto;

import com.insurance.admin.entity.ClaimDocument;
import com.insurance.admin.entity.ClaimStatus;
import com.insurance.admin.entity.DocumentType;
import com.insurance.admin.entity.VerificationStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/** Request / response payloads for the ClaimDocument resource (metadata only). */
public final class DocumentDtos {

    private DocumentDtos() {
    }

    public record DocumentRequest(
            @NotNull(message = "Claim is required")
            Long claimId,

            @NotNull(message = "Document type is required")
            DocumentType documentType,

            @NotBlank(message = "Document reference is required")
            @Size(max = 100, message = "Document reference must be at most 100 characters")
            String documentReference,

            @PastOrPresent(message = "Received date cannot be in the future")
            LocalDate receivedDate,

            /* Optional: defaults to PENDING */
            VerificationStatus verificationStatus,

            @Size(max = 500, message = "Remarks must be at most 500 characters")
            String remarks
    ) {
    }

    public record VerificationRequest(
            @NotNull(message = "Verification status is required")
            VerificationStatus verificationStatus,

            @PastOrPresent(message = "Received date cannot be in the future")
            LocalDate receivedDate,

            @Size(max = 500, message = "Remarks must be at most 500 characters")
            String remarks
    ) {
    }

    public record DocumentResponse(
            Long documentId,
            Long claimId,
            String claimNumber,
            ClaimStatus claimStatus,
            String customerName,
            DocumentType documentType,
            String documentReference,
            LocalDate receivedDate,
            VerificationStatus verificationStatus,
            String remarks
    ) {
        public static DocumentResponse from(ClaimDocument d) {
            return new DocumentResponse(
                    d.getDocumentId(),
                    d.getClaim().getClaimId(), d.getClaim().getClaimNumber(), d.getClaim().getClaimStatus(),
                    d.getClaim().getPolicy().getCustomer().getFullName(),
                    d.getDocumentType(), d.getDocumentReference(), d.getReceivedDate(),
                    d.getVerificationStatus(), d.getRemarks());
        }
    }
}
