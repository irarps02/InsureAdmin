package com.insurance.admin.dto;

import com.insurance.admin.entity.InsuranceProduct;
import com.insurance.admin.entity.InsuranceType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/** Request / response payloads for the InsuranceProduct resource. */
public final class ProductDtos {

    private ProductDtos() {
    }

    public record ProductRequest(
            @NotBlank(message = "Product code is required")
            @Size(max = 20, message = "Product code must be at most 20 characters")
            @Pattern(regexp = "^[A-Za-z0-9-]+$", message = "Product code may contain only letters, digits and hyphens")
            String productCode,

            @NotBlank(message = "Product name is required")
            @Size(min = 2, max = 100, message = "Product name must be 2-100 characters")
            String productName,

            @NotNull(message = "Insurance type is required")
            InsuranceType insuranceType,

            @Size(max = 500, message = "Description must be at most 500 characters")
            String description,

            @NotNull(message = "Base premium is required")
            @DecimalMin(value = "0.01", message = "Base premium must be greater than 0")
            @Digits(integer = 10, fraction = 2, message = "Base premium can have up to 10 digits and 2 decimals")
            BigDecimal basePremium,

            /* Optional: defaults to true when omitted */
            Boolean active
    ) {
    }

    public record ProductStatusRequest(
            @NotNull(message = "active flag is required")
            Boolean active
    ) {
    }

    public record ProductResponse(
            Long productId,
            String productCode,
            String productName,
            InsuranceType insuranceType,
            String description,
            BigDecimal basePremium,
            boolean active
    ) {
        public static ProductResponse from(InsuranceProduct p) {
            return new ProductResponse(p.getProductId(), p.getProductCode(), p.getProductName(),
                    p.getInsuranceType(), p.getDescription(), p.getBasePremium(), p.isActive());
        }
    }
}
