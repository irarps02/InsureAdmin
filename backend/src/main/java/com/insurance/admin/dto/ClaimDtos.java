package com.insurance.admin.dto;

import com.insurance.admin.entity.Claim;
import com.insurance.admin.entity.ClaimStatus;
import com.insurance.admin.entity.InsuranceType;
import com.insurance.admin.entity.Policy;
import com.insurance.admin.entity.PolicyStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Request / response payloads for the Claim resource. */
public final class ClaimDtos {

    private ClaimDtos() {
    }

    public record ClaimRequest(
            @NotNull(message = "Policy is required")
            Long policyId,

            @NotNull(message = "Incident date is required")
            @PastOrPresent(message = "Incident date cannot be in the future")
            LocalDate incidentDate,

            @NotNull(message = "Claim date is required")
            @PastOrPresent(message = "Claim date cannot be in the future")
            LocalDate claimDate,

            @NotNull(message = "Claimed amount is required")
            @DecimalMin(value = "0.01", message = "Claimed amount must be greater than 0")
            @Digits(integer = 12, fraction = 2, message = "Claimed amount can have up to 12 digits and 2 decimals")
            BigDecimal claimedAmount,

            @Size(max = 500, message = "Remarks must be at most 500 characters")
            String remarks
    ) {
    }

    public record ClaimStatusRequest(
            @NotNull(message = "Claim status is required")
            ClaimStatus claimStatus,

            @DecimalMin(value = "0.00", message = "Approved amount cannot be negative")
            @Digits(integer = 12, fraction = 2, message = "Approved amount can have up to 12 digits and 2 decimals")
            BigDecimal approvedAmount,

            @Size(max = 500, message = "Remarks must be at most 500 characters")
            String remarks
    ) {
    }

    public record ClaimResponse(
            Long claimId,
            String claimNumber,
            Long policyId,
            String policyNumber,
            PolicyStatus policyStatus,
            LocalDate policyStartDate,
            LocalDate policyEndDate,
            BigDecimal sumInsured,
            Long customerId,
            String customerName,
            String productName,
            InsuranceType insuranceType,
            LocalDate incidentDate,
            LocalDate claimDate,
            BigDecimal claimedAmount,
            BigDecimal approvedAmount,
            ClaimStatus claimStatus,
            String remarks
    ) {
        public static ClaimResponse from(Claim c) {
            Policy p = c.getPolicy();
            return new ClaimResponse(
                    c.getClaimId(), c.getClaimNumber(),
                    p.getPolicyId(), p.getPolicyNumber(), p.getPolicyStatus(), p.getStartDate(), p.getEndDate(),
                    p.getSumInsured(),
                    p.getCustomer().getCustomerId(), p.getCustomer().getFullName(), p.getProduct().getProductName(), p.getProduct().getInsuranceType(),
                    c.getIncidentDate(), c.getClaimDate(), c.getClaimedAmount(), c.getApprovedAmount(),
                    c.getClaimStatus(), c.getRemarks());
        }
    }
}
