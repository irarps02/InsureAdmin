package com.insurance.admin.repository;

import com.insurance.admin.entity.ClaimDocument;
import com.insurance.admin.entity.VerificationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ClaimDocumentRepository extends JpaRepository<ClaimDocument, Long> {

    List<ClaimDocument> findByClaim_ClaimIdOrderByDocumentIdAsc(Long claimId);

    boolean existsByClaim_ClaimId(Long claimId);

    boolean existsByClaim_ClaimIdAndVerificationStatusNot(Long claimId, VerificationStatus status);

    long countByVerificationStatus(VerificationStatus status);
}
