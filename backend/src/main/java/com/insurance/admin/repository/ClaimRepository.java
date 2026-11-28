package com.insurance.admin.repository;

import com.insurance.admin.entity.Claim;
import com.insurance.admin.entity.ClaimStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

@Repository
public interface ClaimRepository extends JpaRepository<Claim, Long> {

    boolean existsByClaimNumber(String claimNumber);

    boolean existsByPolicy_PolicyId(Long policyId);

    List<Claim> findByPolicy_PolicyId(Long policyId);

    long countByClaimStatus(ClaimStatus status);

    List<Claim> findTop5ByOrderByClaimDateDescClaimIdDesc();

    /** Returns null when there are no claims. */
    @Query("SELECT SUM(c.claimedAmount) FROM Claim c")
    BigDecimal sumClaimedAmount();

    @Query("SELECT SUM(c.approvedAmount) FROM Claim c")
    BigDecimal sumApprovedAmount();
}
