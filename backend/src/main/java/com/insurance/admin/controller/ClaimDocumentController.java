package com.insurance.admin.controller;

import com.insurance.admin.dto.DocumentDtos.DocumentRequest;
import com.insurance.admin.dto.DocumentDtos.DocumentResponse;
import com.insurance.admin.dto.DocumentDtos.VerificationRequest;
import com.insurance.admin.entity.VerificationStatus;
import com.insurance.admin.service.ClaimDocumentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/claim-documents")
public class ClaimDocumentController {

    private final ClaimDocumentService service;

    public ClaimDocumentController(ClaimDocumentService service) {
        this.service = service;
    }

    @GetMapping
    public List<DocumentResponse> list(@RequestParam(name = "claimId", required = false) Long claimId,
                                       @RequestParam(name = "status", required = false) VerificationStatus status,
                                       @RequestParam(name = "search", required = false) String search) {
        return service.list(claimId, status, search);
    }

    @GetMapping("/{id}")
    public DocumentResponse get(@PathVariable("id") Long id) {
        return service.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DocumentResponse create(@Valid @RequestBody DocumentRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public DocumentResponse update(@PathVariable("id") Long id, @Valid @RequestBody DocumentRequest request) {
        return service.update(id, request);
    }

    /** Update verification: body {"verificationStatus": "VERIFIED", "receivedDate": "2026-11-20"} */
    @PatchMapping("/{id}/verification")
    public DocumentResponse updateVerification(@PathVariable("id") Long id, @Valid @RequestBody VerificationRequest request) {
        return service.updateVerification(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("id") Long id) {
        service.delete(id);
    }
}
