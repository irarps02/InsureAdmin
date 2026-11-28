package com.insurance.admin.exception;

/**
 * Thrown when a request is well-formed but breaks a business rule (HTTP 422),
 * e.g. a claim whose incident date is outside the policy period.
 */
public class BusinessRuleException extends RuntimeException {

    public BusinessRuleException(String message) {
        super(message);
    }
}
