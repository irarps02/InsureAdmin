package com.insurance.admin.service;

import com.insurance.admin.dto.DocumentDtos.DocumentRequest;
import com.insurance.admin.dto.DocumentDtos.DocumentResponse;
import com.insurance.admin.dto.DocumentDtos.VerificationRequest;
import com.insurance.admin.entity.Claim;
import com.insurance.admin.entity.ClaimDocument;
import com.insurance.admin.entity.VerificationStatus;
import com.insurance.admin.exception.BusinessRuleException;
import com.insurance.admin.exception.ResourceNotFoundException;
import com.insurance.admin.repository.ClaimDocumentRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@Transactional
public class ClaimDocumentService {

    private final ClaimDocumentRepository documentRepository;
    private final ClaimService claimService;

    public ClaimDocumentService(ClaimDocumentRepository documentRepository, ClaimService claimService) {
        this.documentRepository = documentRepository;
        this.claimService = claimService;
    }

    @Transactional(readOnly = true)
    public List<DocumentResponse> list(Long claimId, VerificationStatus status, String search) {
        String q = TextUtils.normalizeSearch(search);
        List<ClaimDocument> docs = claimId != null
                ? documentRepository.findByClaim_ClaimIdOrderByDocumentIdAsc(claimId)
                : documentRepository.findAll(Sort.by(Sort.Direction.DESC, "documentId"));
        return docs.stream()
                .filter(d -> status == null || d.getVerificationStatus() == status)
                .filter(d -> q == null
                        || TextUtils.contains(d.getDocumentReference(), q)
                        || TextUtils.contains(d.getDocumentType().name(), q)
                        || TextUtils.contains(d.getClaim().getClaimNumber(), q))
                .map(DocumentResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public DocumentResponse get(Long id) {
        return DocumentResponse.from(find(id));
    }

    public DocumentResponse create(DocumentRequest req) {
        Claim claim = claimService.find(req.claimId());
        ensureClaimEditable(claim);
        VerificationStatus status = req.verificationStatus() == null ? VerificationStatus.PENDING : req.verificationStatus();
        validate(status, req.receivedDate());

        ClaimDocument doc = new ClaimDocument();
        doc.setClaim(claim);
        doc.setDocumentType(req.documentType());
        doc.setDocumentReference(req.documentReference().trim());
        doc.setReceivedDate(req.receivedDate());
        doc.setVerificationStatus(status);
        doc.setRemarks(TextUtils.blankToNull(req.remarks()));
        return DocumentResponse.from(documentRepository.save(doc));
    }

    public DocumentResponse update(Long id, DocumentRequest req) {
        ClaimDocument doc = find(id);
        if (!doc.getClaim().getClaimId().equals(req.claimId())) {
            throw new BusinessRuleException("A document cannot be moved to a different claim");
        }
        ensureClaimEditable(doc.getClaim());
        VerificationStatus status = req.verificationStatus() == null ? doc.getVerificationStatus() : req.verificationStatus();
        validate(status, req.receivedDate());

        doc.setDocumentType(req.documentType());
        doc.setDocumentReference(req.documentReference().trim());
        doc.setReceivedDate(req.receivedDate());
        doc.setVerificationStatus(status);
        doc.setRemarks(TextUtils.blankToNull(req.remarks()));
        return DocumentResponse.from(documentRepository.save(doc));
    }

    /** Updates only the verification status (and optionally received date / remarks). */
    public DocumentResponse updateVerification(Long id, VerificationRequest req) {
        ClaimDocument doc = find(id);
        ensureClaimEditable(doc.getClaim());
        LocalDate received = req.receivedDate() != null ? req.receivedDate() : doc.getReceivedDate();
        validate(req.verificationStatus(), received);

        doc.setReceivedDate(received);
        doc.setVerificationStatus(req.verificationStatus());
        if (req.remarks() != null && !req.remarks().isBlank()) {
            doc.setRemarks(req.remarks().trim());
        }
        return DocumentResponse.from(documentRepository.save(doc));
    }

    public void delete(Long id) {
        ClaimDocument doc = find(id);
        ensureClaimEditable(doc.getClaim());
        documentRepository.delete(doc);
    }

    private ClaimDocument find(Long id) {
        return documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Claim document", id));
    }

    private void ensureClaimEditable(Claim claim) {
        if (!claim.getClaimStatus().isEditable()) {
            throw new BusinessRuleException("Documents of claim " + claim.getClaimNumber() + " cannot be changed "
                    + "because the claim is " + claim.getClaimStatus());
        }
    }

    private void validate(VerificationStatus status, LocalDate receivedDate) {
        if (receivedDate != null && receivedDate.isAfter(LocalDate.now())) {
            throw new BusinessRuleException("Received date cannot be in the future");
        }
        if (status != VerificationStatus.PENDING && receivedDate == null) {
            throw new BusinessRuleException("Received date is required before a document can be "
                    + status.name().toLowerCase());
        }
    }
}
