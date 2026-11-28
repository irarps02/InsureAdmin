package com.insurance.admin.dto;

import java.time.LocalDateTime;
import java.util.Map;

/** Standard JSON error body returned by every endpoint. */
public record ApiError(
        LocalDateTime timestamp,
        int status,
        String error,
        String message,
        String path,
        Map<String, String> fieldErrors
) {
}
