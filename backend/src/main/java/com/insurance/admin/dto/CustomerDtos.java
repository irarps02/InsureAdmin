package com.insurance.admin.dto;

import com.insurance.admin.entity.Customer;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/** Request / response payloads for the Customer resource. */
public final class CustomerDtos {

    private CustomerDtos() {
    }

    public record CustomerRequest(
            @NotBlank(message = "Customer code is required")
            @Size(max = 20, message = "Customer code must be at most 20 characters")
            @Pattern(regexp = "^[A-Za-z0-9-]+$", message = "Customer code may contain only letters, digits and hyphens")
            String customerCode,

            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 100, message = "Full name must be 2-100 characters")
            String fullName,

            @NotNull(message = "Date of birth is required")
            @Past(message = "Date of birth must be in the past")
            LocalDate dateOfBirth,

            @NotBlank(message = "Phone is required")
            @Pattern(regexp = "^\\+?[0-9]{10,14}$", message = "Phone must be 10-14 digits, optionally starting with +")
            String phone,

            @NotBlank(message = "Email is required")
            @Email(message = "Email format is invalid")
            @Size(max = 100, message = "Email must be at most 100 characters")
            String email,

            @Size(max = 255, message = "Address must be at most 255 characters")
            String address
    ) {
    }

    public record CustomerResponse(
            Long customerId,
            String customerCode,
            String fullName,
            LocalDate dateOfBirth,
            String phone,
            String email,
            String address
    ) {
        public static CustomerResponse from(Customer c) {
            return new CustomerResponse(c.getCustomerId(), c.getCustomerCode(), c.getFullName(),
                    c.getDateOfBirth(), c.getPhone(), c.getEmail(), c.getAddress());
        }
    }
}
