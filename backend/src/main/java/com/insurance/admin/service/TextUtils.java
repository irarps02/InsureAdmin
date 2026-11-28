package com.insurance.admin.service;

/** Small helpers for search filters and optional text fields. */
final class TextUtils {

    private TextUtils() {
    }

    /** Returns the lower-cased trimmed search term, or null when no filter should be applied. */
    static String normalizeSearch(String search) {
        if (search == null || search.isBlank()) {
            return null;
        }
        return search.trim().toLowerCase();
    }

    /** Case-insensitive "contains"; the query must already be lower-case. */
    static boolean contains(String value, String lowerQuery) {
        return value != null && value.toLowerCase().contains(lowerQuery);
    }

    static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
