package com.insurance.admin.service;

import com.insurance.admin.dto.PolicyDtos.PolicyRenewalRequest;
import com.insurance.admin.dto.PolicyDtos.PolicyRequest;
import com.insurance.admin.dto.PolicyDtos.PolicyResponse;
import com.insurance.admin.entity.Claim;
import com.insurance.admin.entity.Customer;
import com.insurance.admin.entity.InsuranceProduct;
import com.insurance.admin.entity.Policy;
import com.insurance.admin.entity.PolicyStatus;
import com.insurance.admin.exception.BusinessRuleException;
import com.insurance.admin.exception.ConflictException;
import com.insurance.admin.exception.ResourceNotFoundException;
import com.insurance.admin.repository.ClaimRepository;
import com.insurance.admin.repository.PolicyRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Objects;

@Service
@Transactional
public class PolicyService {

    private static final int MAX_TERM_YEARS = 30;

    private final PolicyRepository policyRepository;
    private final ClaimRepository claimRepository;
    private final CustomerService customerService;
    private final ProductService productService;

    public PolicyService(PolicyRepository policyRepository, ClaimRepository claimRepository,
                         CustomerService customerService, ProductService productService) {
        this.policyRepository = policyRepository;
        this.claimRepository = claimRepository;
        this.customerService = customerService;
        this.productService = productService;
    }

    @Transactional(readOnly = true)
    public List<PolicyResponse> list(String search, PolicyStatus status, Long customerId) {
        String q = TextUtils.normalizeSearch(search);
        return policyRepository.findAll(Sort.by(Sort.Direction.DESC, "policyId")).stream()
                .filter(p -> status == null || p.getPolicyStatus() == status)
                .filter(p -> customerId == null || p.getCustomer().getCustomerId().equals(customerId))
                .filter(p -> q == null
                        || TextUtils.contains(p.getPolicyNumber(), q)
                        || TextUtils.contains(p.getCustomer().getFullName(), q)
                        || TextUtils.contains(p.getCustomer().getCustomerCode(), q)
                        || TextUtils.contains(p.getProduct().getProductName(), q))
                .map(PolicyResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public PolicyResponse get(Long id) {
        return PolicyResponse.from(find(id));
    }

    public PolicyResponse create(PolicyRequest req) {
        Customer customer = customerService.find(req.customerId());
        InsuranceProduct product = productService.find(req.productId());
        if (!product.isActive()) {
            throw new BusinessRuleException("Product " + product.getProductCode()
                    + " is inactive and cannot be used for new policies");
        }
        validatePeriod(req.startDate(), req.endDate());
        if (req.endDate().isBefore(LocalDate.now())) {
            throw new BusinessRuleException("A new policy cannot end in the past");
        }

        Policy policy = new Policy();
        policy.setPolicyNumber(nextPolicyNumber());
        policy.setCustomer(customer);
        policy.setProduct(product);
        policy.setStartDate(req.startDate());
        policy.setEndDate(req.endDate());
        policy.setPremiumAmount(req.premiumAmount());
        policy.setSumInsured(req.sumInsured());
        policy.setPolicyStatus(PolicyStatus.ACTIVE);
        return PolicyResponse.from(policyRepository.save(policy));
    }

    public PolicyResponse update(Long id, PolicyRequest req) {
        Policy policy = find(id);
        if (policy.getPolicyStatus() == PolicyStatus.CANCELLED || policy.getPolicyStatus() == PolicyStatus.RENEWED) {
            throw new BusinessRuleException("A " + policy.getPolicyStatus() + " policy cannot be edited");
        }
        validatePeriod(req.startDate(), req.endDate());

        List<Claim> claims = claimRepository.findByPolicy_PolicyId(id);
        if (!claims.isEmpty()) {
            if (!policy.getCustomer().getCustomerId().equals(req.customerId())) {
                throw new BusinessRuleException("The customer of a policy with claims cannot be changed");
            }
            for (Claim claim : claims) {
                if (claim.getIncidentDate().isBefore(req.startDate()) || claim.getIncidentDate().isAfter(req.endDate())) {
                    throw new BusinessRuleException("New period would exclude claim " + claim.getClaimNumber()
                            + " (incident date " + claim.getIncidentDate() + ")");
                }
            }
        }

        if (!Objects.equals(policy.getProduct().getProductId(), req.productId())) {
            InsuranceProduct product = productService.find(req.productId());
            if (!product.isActive()) {
                throw new BusinessRuleException("Product " + product.getProductCode() + " is inactive");
            }
            policy.setProduct(product);
        }
        policy.setCustomer(customerService.find(req.customerId()));
        policy.setStartDate(req.startDate());
        policy.setEndDate(req.endDate());
        policy.setPremiumAmount(req.premiumAmount());
        policy.setSumInsured(req.sumInsured());
        return PolicyResponse.from(policyRepository.save(policy));
    }

    /**
     * Manual status change. Allowed: ACTIVE -> EXPIRED, ACTIVE -> CANCELLED.
     * RENEWED is set only through the renewal operation.
     */
    public PolicyResponse updateStatus(Long id, PolicyStatus newStatus) {
        Policy policy = find(id);
        PolicyStatus current = policy.getPolicyStatus();
        if (current == newStatus) {
            throw new BusinessRuleException("Policy is already " + current);
        }
        if (newStatus == PolicyStatus.RENEWED) {
            throw new BusinessRuleException("Use the renew operation to renew a policy");
        }
        if (current != PolicyStatus.ACTIVE) {
            throw new BusinessRuleException("Status of a " + current + " policy cannot be changed to " + newStatus);
        }
        if (newStatus == PolicyStatus.CANCELLED) {
            boolean hasOpenClaims = claimRepository.findByPolicy_PolicyId(id).stream()
                    .anyMatch(c -> c.getClaimStatus().isOpen());
            if (hasOpenClaims) {
                throw new BusinessRuleException("Policy has open claims; settle or close them before cancelling");
            }
        }
        policy.setPolicyStatus(newStatus);
        return PolicyResponse.from(policyRepository.save(policy));
    }

    /**
     * Renews an ACTIVE or EXPIRED policy: the old policy is marked RENEWED and a new ACTIVE
     * policy starts the day after the old one ends, with the same term length.
     */
    public PolicyResponse renew(Long id, PolicyRenewalRequest req) {
        Policy old = find(id);
        if (old.getPolicyStatus() != PolicyStatus.ACTIVE && old.getPolicyStatus() != PolicyStatus.EXPIRED) {
            throw new BusinessRuleException("Only ACTIVE or EXPIRED policies can be renewed");
        }
        if (!old.getProduct().isActive()) {
            throw new BusinessRuleException("Product " + old.getProduct().getProductCode()
                    + " is inactive; the policy cannot be renewed");
        }
        long termDays = ChronoUnit.DAYS.between(old.getStartDate(), old.getEndDate());
        LocalDate newStart = old.getEndDate().plusDays(1);
        BigDecimal premium = (req != null && req.premiumAmount() != null) ? req.premiumAmount() : old.getPremiumAmount();

        Policy renewed = new Policy();
        renewed.setPolicyNumber(nextPolicyNumber());
        renewed.setCustomer(old.getCustomer());
        renewed.setProduct(old.getProduct());
        renewed.setStartDate(newStart);
        renewed.setEndDate(newStart.plusDays(termDays));
        renewed.setPremiumAmount(premium);
        renewed.setSumInsured(old.getSumInsured());
        renewed.setPolicyStatus(PolicyStatus.ACTIVE);

        old.setPolicyStatus(PolicyStatus.RENEWED);
        policyRepository.save(old);
        return PolicyResponse.from(policyRepository.save(renewed));
    }

    public void delete(Long id) {
        Policy policy = find(id);
        if (claimRepository.existsByPolicy_PolicyId(id)) {
            throw new ConflictException("Policy " + policy.getPolicyNumber()
                    + " has claims and cannot be deleted. Change its status to CANCELLED instead.");
        }
        policyRepository.delete(policy);
    }

    Policy find(Long id) {
        return policyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Policy", id));
    }

    private void validatePeriod(LocalDate start, LocalDate end) {
        if (!end.isAfter(start)) {
            throw new BusinessRuleException("End date must be after start date");
        }
        if (end.isAfter(start.plusYears(MAX_TERM_YEARS))) {
            throw new BusinessRuleException("Policy term cannot exceed " + MAX_TERM_YEARS + " years");
        }
    }

    private String nextPolicyNumber() {
        int year = LocalDate.now().getYear();
        long seq = policyRepository.count() + 1;
        String number;
        do {
            number = String.format("POL-%d-%05d", year, seq++);
        } while (policyRepository.existsByPolicyNumber(number));
        return number;
    }
}
