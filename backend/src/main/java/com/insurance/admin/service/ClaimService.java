package com.insurance.admin.service;

import com.insurance.admin.dto.ClaimDtos.ClaimRequest;
import com.insurance.admin.dto.ClaimDtos.ClaimResponse;
import com.insurance.admin.dto.ClaimDtos.ClaimStatusRequest;
import com.insurance.admin.entity.Claim;
import com.insurance.admin.entity.ClaimStatus;
import com.insurance.admin.entity.Policy;
import com.insurance.admin.entity.PolicyStatus;
import com.insurance.admin.entity.VerificationStatus;
import com.insurance.admin.exception.BusinessRuleException;
import com.insurance.admin.exception.ConflictException;
import com.insurance.admin.exception.ResourceNotFoundException;
import com.insurance.admin.repository.ClaimDocumentRepository;
import com.insurance.admin.repository.ClaimRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
@Transactional
public class ClaimService {

    private final ClaimRepository claimRepository;
    private final ClaimDocumentRepository documentRepository;
    private final PolicyService policyService;

    public ClaimService(ClaimRepository claimRepository, ClaimDocumentRepository documentRepository,
                        PolicyService policyService) {
        this.claimRepository = claimRepository;
        this.documentRepository = documentRepository;
        this.policyService = policyService;
    }

    @Transactional(readOnly = true)
    public List<ClaimResponse> list(String search, ClaimStatus status, Long policyId) {
        String q = TextUtils.normalizeSearch(search);
        return claimRepository.findAll(Sort.by(Sort.Direction.DESC, "claimId")).stream()
                .filter(c -> status == null || c.getClaimStatus() == status)
                .filter(c -> policyId == null || c.getPolicy().getPolicyId().equals(policyId))
                .filter(c -> q == null
                        || TextUtils.contains(c.getClaimNumber(), q)
                        || TextUtils.contains(c.getPolicy().getPolicyNumber(), q)
                        || TextUtils.contains(c.getPolicy().getCustomer().getFullName(), q))
                .map(ClaimResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public ClaimResponse get(Long id) {
        return ClaimResponse.from(find(id));
    }

    public ClaimResponse create(ClaimRequest req) {
        Policy policy = policyService.find(req.policyId());
        validateAgainstPolicy(policy, req);

        Claim claim = new Claim();
        claim.setClaimNumber(nextClaimNumber());
        claim.setPolicy(policy);
        claim.setIncidentDate(req.incidentDate());
        claim.setClaimDate(req.claimDate());
        claim.setClaimedAmount(req.claimedAmount());
        claim.setClaimStatus(ClaimStatus.REGISTERED);
        claim.setRemarks(TextUtils.blankToNull(req.remarks()));
        return ClaimResponse.from(claimRepository.save(claim));
    }

    public ClaimResponse update(Long id, ClaimRequest req) {
        Claim claim = find(id);
        if (!claim.getClaimStatus().isEditable()) {
            throw new BusinessRuleException("A claim in status " + claim.getClaimStatus() + " cannot be edited");
        }
        Policy policy = policyService.find(req.policyId());
        validateAgainstPolicy(policy, req);

        claim.setPolicy(policy);
        claim.setIncidentDate(req.incidentDate());
        claim.setClaimDate(req.claimDate());
        claim.setClaimedAmount(req.claimedAmount());
        claim.setRemarks(TextUtils.blankToNull(req.remarks()));
        return ClaimResponse.from(claimRepository.save(claim));
    }

    /** Moves a claim through its lifecycle, enforcing allowed transitions and approval rules. */
    public ClaimResponse updateStatus(Long id, ClaimStatusRequest req) {
        Claim claim = find(id);
        ClaimStatus current = claim.getClaimStatus();
        ClaimStatus next = req.claimStatus();

        if (!current.allowedNext().contains(next)) {
            throw new BusinessRuleException("Claim status cannot change from " + current + " to " + next
                    + ". Allowed: " + (current.allowedNext().isEmpty() ? "none" : current.allowedNext()));
        }

        if (next == ClaimStatus.APPROVED) {
            BigDecimal approved = req.approvedAmount();
            if (approved == null || approved.signum() <= 0) {
                throw new BusinessRuleException("Approved amount greater than 0 is required to approve a claim");
            }
            if (approved.compareTo(claim.getClaimedAmount()) > 0) {
                throw new BusinessRuleException("Approved amount cannot exceed the claimed amount ("
                        + claim.getClaimedAmount() + ")");
            }
            if (documentRepository.existsByClaim_ClaimIdAndVerificationStatusNot(id, VerificationStatus.VERIFIED)) {
                throw new BusinessRuleException("All claim documents must be VERIFIED before the claim is approved");
            }
            claim.setApprovedAmount(approved);
        } else if (next == ClaimStatus.REJECTED) {
            claim.setApprovedAmount(null);
        }

        if (req.remarks() != null && !req.remarks().isBlank()) {
            claim.setRemarks(req.remarks().trim());
        }
        claim.setClaimStatus(next);
        return ClaimResponse.from(claimRepository.save(claim));
    }

    public void delete(Long id) {
        Claim claim = find(id);
        if (claim.getClaimStatus() != ClaimStatus.REGISTERED) {
            throw new ConflictException("Only claims in REGISTERED status can be deleted. "
                    + "Change the status to REJECTED or CLOSED instead to keep history.");
        }
        documentRepository.deleteAll(documentRepository.findByClaim_ClaimIdOrderByDocumentIdAsc(id));
        claimRepository.delete(claim);
    }

    Claim find(Long id) {
        return claimRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Claim", id));
    }

    /** Core business rule: a claim must reference a valid policy and fall inside its period. */
    private void validateAgainstPolicy(Policy policy, ClaimRequest req) {
        LocalDate today = LocalDate.now();
        if (policy.getPolicyStatus() == PolicyStatus.CANCELLED) {
            throw new BusinessRuleException("Policy " + policy.getPolicyNumber()
                    + " is CANCELLED; claims cannot be registered against it");
        }
        if (req.incidentDate().isAfter(today) || req.claimDate().isAfter(today)) {
            throw new BusinessRuleException("Incident date and claim date cannot be in the future");
        }
        if (!policy.covers(req.incidentDate())) {
            throw new BusinessRuleException("Incident date " + req.incidentDate()
                    + " is outside the policy period " + policy.getStartDate() + " to " + policy.getEndDate());
        }
        if (req.claimDate().isBefore(req.incidentDate())) {
            throw new BusinessRuleException("Claim date cannot be before the incident date");
        }
        if (req.claimedAmount().compareTo(policy.getSumInsured()) > 0) {
            throw new BusinessRuleException("Claimed amount cannot exceed the sum insured ("
                    + policy.getSumInsured() + ")");
        }
    }

    private String nextClaimNumber() {
        int year = LocalDate.now().getYear();
        long seq = claimRepository.count() + 1;
        String number;
        do {
            number = String.format("CLM-%d-%05d", year, seq++);
        } while (claimRepository.existsByClaimNumber(number));
        return number;
    }
}
