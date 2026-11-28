package com.insurance.admin.exception;

/**
 * Thrown when a request conflicts with existing data (HTTP 409),
 * e.g. duplicate business identifier or deleting a record that is still referenced.
 */
public class ConflictException extends RuntimeException {

    public ConflictException(String message) {
        super(message);
    }
}
