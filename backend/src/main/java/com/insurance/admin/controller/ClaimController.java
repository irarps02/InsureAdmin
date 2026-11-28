package com.insurance.admin.controller;

import com.insurance.admin.dto.ClaimDtos.ClaimRequest;
import com.insurance.admin.dto.ClaimDtos.ClaimResponse;
import com.insurance.admin.dto.ClaimDtos.ClaimStatusRequest;
import com.insurance.admin.entity.ClaimStatus;
import com.insurance.admin.service.ClaimService;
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
@RequestMapping("/api/claims")
public class ClaimController {

    private final ClaimService service;

    public ClaimController(ClaimService service) {
        this.service = service;
    }

    @GetMapping
    public List<ClaimResponse> list(@RequestParam(name = "search", required = false) String search,
                                    @RequestParam(name = "status", required = false) ClaimStatus status,
                                    @RequestParam(name = "policyId", required = false) Long policyId) {
        return service.list(search, status, policyId);
    }

    @GetMapping("/{id}")
    public ClaimResponse get(@PathVariable("id") Long id) {
        return service.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ClaimResponse create(@Valid @RequestBody ClaimRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public ClaimResponse update(@PathVariable("id") Long id, @Valid @RequestBody ClaimRequest request) {
        return service.update(id, request);
    }

    /** Change status: body {"claimStatus": "APPROVED", "approvedAmount": 40000, "remarks": "..."} */
    @PatchMapping("/{id}/status")
    public ClaimResponse updateStatus(@PathVariable("id") Long id, @Valid @RequestBody ClaimStatusRequest request) {
        return service.updateStatus(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("id") Long id) {
        service.delete(id);
    }
}
