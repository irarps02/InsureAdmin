package com.insurance.admin.service;

import com.insurance.admin.dto.ClaimDtos.ClaimResponse;
import com.insurance.admin.dto.DashboardSummary;
import com.insurance.admin.dto.PolicyDtos.PolicyResponse;
import com.insurance.admin.entity.ClaimStatus;
import com.insurance.admin.entity.PolicyStatus;
import com.insurance.admin.entity.VerificationStatus;
import com.insurance.admin.repository.ClaimDocumentRepository;
import com.insurance.admin.repository.ClaimRepository;
import com.insurance.admin.repository.CustomerRepository;
import com.insurance.admin.repository.InsuranceProductRepository;
import com.insurance.admin.repository.PolicyRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private static final int EXPIRY_WINDOW_DAYS = 30;

    private final CustomerRepository customerRepository;
    private final InsuranceProductRepository productRepository;
    private final PolicyRepository policyRepository;
    private final ClaimRepository claimRepository;
    private final ClaimDocumentRepository documentRepository;

    public DashboardService(CustomerRepository customerRepository, InsuranceProductRepository productRepository,
                            PolicyRepository policyRepository, ClaimRepository claimRepository,
                            ClaimDocumentRepository documentRepository) {
        this.customerRepository = customerRepository;
        this.productRepository = productRepository;
        this.policyRepository = policyRepository;
        this.claimRepository = claimRepository;
        this.documentRepository = documentRepository;
    }

    public DashboardSummary summary() {
        Map<String, Long> policiesByStatus = new LinkedHashMap<>();
        for (PolicyStatus s : PolicyStatus.values()) {
            policiesByStatus.put(s.name(), policyRepository.countByPolicyStatus(s));
        }

        Map<String, Long> claimsByStatus = new LinkedHashMap<>();
        long openClaims = 0;
        for (ClaimStatus s : ClaimStatus.values()) {
            long count = claimRepository.countByClaimStatus(s);
            claimsByStatus.put(s.name(), count);
            if (s.isOpen()) {
                openClaims += count;
            }
        }

        LocalDate today = LocalDate.now();
        List<PolicyResponse> expiring = policyRepository
                .findByPolicyStatusAndEndDateBetweenOrderByEndDateAsc(PolicyStatus.ACTIVE, today,
                        today.plusDays(EXPIRY_WINDOW_DAYS))
                .stream().map(PolicyResponse::from).toList();

        List<ClaimResponse> recent = claimRepository.findTop5ByOrderByClaimDateDescClaimIdDesc()
                .stream().map(ClaimResponse::from).toList();

        return new DashboardSummary(
                customerRepository.count(),
                productRepository.countByActiveTrue(),
                policyRepository.count(),
                policiesByStatus.get(PolicyStatus.ACTIVE.name()),
                claimRepository.count(),
                openClaims,
                documentRepository.countByVerificationStatus(VerificationStatus.PENDING),
                Objects.requireNonNullElse(claimRepository.sumClaimedAmount(), BigDecimal.ZERO),
                Objects.requireNonNullElse(claimRepository.sumApprovedAmount(), BigDecimal.ZERO),
                policiesByStatus,
                claimsByStatus,
                expiring,
                recent);
    }
}
