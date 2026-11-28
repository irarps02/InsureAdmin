package com.insurance.admin.dto;

import com.insurance.admin.dto.ClaimDtos.ClaimResponse;
import com.insurance.admin.dto.PolicyDtos.PolicyResponse;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/** Aggregated figures shown on the operations dashboard. */
public record DashboardSummary(
        long totalCustomers,
        long activeProducts,
        long totalPolicies,
        long activePolicies,
        long totalClaims,
        long openClaims,
        long pendingDocuments,
        BigDecimal totalClaimedAmount,
        BigDecimal totalApprovedAmount,
        Map<String, Long> policiesByStatus,
        Map<String, Long> claimsByStatus,
        List<PolicyResponse> policiesExpiringSoon,
        List<ClaimResponse> recentClaims
) {
}
