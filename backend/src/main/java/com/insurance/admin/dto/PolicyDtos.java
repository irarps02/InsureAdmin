package com.insurance.admin.dto;

import com.insurance.admin.entity.InsuranceType;
import com.insurance.admin.entity.Policy;
import com.insurance.admin.entity.PolicyStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Request / response payloads for the Policy resource. */
public final class PolicyDtos {

    private PolicyDtos() {
    }

    public record PolicyRequest(
            @NotNull(message = "Customer is required")
            Long customerId,

            @NotNull(message = "Product is required")
            Long productId,

            @NotNull(message = "Start date is required")
            LocalDate startDate,

            @NotNull(message = "End date is required")
            LocalDate endDate,

            @NotNull(message = "Premium amount is required")
            @DecimalMin(value = "0.01", message = "Premium amount must be greater than 0")
            @Digits(integer = 10, fraction = 2, message = "Premium can have up to 10 digits and 2 decimals")
            BigDecimal premiumAmount,

            @NotNull(message = "Sum insured is required")
            @DecimalMin(value = "1.00", message = "Sum insured must be at least 1")
            @Digits(integer = 12, fraction = 2, message = "Sum insured can have up to 12 digits and 2 decimals")
            BigDecimal sumInsured
    ) {
    }

    public record PolicyStatusRequest(
            @NotNull(message = "Policy status is required")
            PolicyStatus policyStatus
    ) {
    }

    /** Optional body for renewal; when premium is omitted the current premium is reused. */
    public record PolicyRenewalRequest(
            @DecimalMin(value = "0.01", message = "Premium amount must be greater than 0")
            @Digits(integer = 10, fraction = 2, message = "Premium can have up to 10 digits and 2 decimals")
            BigDecimal premiumAmount
    ) {
    }

    public record PolicyResponse(
            Long policyId,
            String policyNumber,
            Long customerId,
            String customerCode,
            String customerName,
            Long productId,
            String productCode,
            String productName,
            InsuranceType insuranceType,
            LocalDate startDate,
            LocalDate endDate,
            BigDecimal premiumAmount,
            BigDecimal sumInsured,
            PolicyStatus policyStatus
    ) {
        public static PolicyResponse from(Policy p) {
            return new PolicyResponse(
                    p.getPolicyId(), p.getPolicyNumber(),
                    p.getCustomer().getCustomerId(), p.getCustomer().getCustomerCode(), p.getCustomer().getFullName(),
                    p.getProduct().getProductId(), p.getProduct().getProductCode(), p.getProduct().getProductName(),
                    p.getProduct().getInsuranceType(),
                    p.getStartDate(), p.getEndDate(), p.getPremiumAmount(), p.getSumInsured(), p.getPolicyStatus());
        }
    }
}
