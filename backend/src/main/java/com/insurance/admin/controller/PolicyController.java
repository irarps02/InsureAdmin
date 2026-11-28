package com.insurance.admin.controller;

import com.insurance.admin.dto.PolicyDtos.PolicyRenewalRequest;
import com.insurance.admin.dto.PolicyDtos.PolicyRequest;
import com.insurance.admin.dto.PolicyDtos.PolicyResponse;
import com.insurance.admin.dto.PolicyDtos.PolicyStatusRequest;
import com.insurance.admin.entity.PolicyStatus;
import com.insurance.admin.service.PolicyService;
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
@RequestMapping("/api/policies")
public class PolicyController {

    private final PolicyService service;

    public PolicyController(PolicyService service) {
        this.service = service;
    }

    @GetMapping
    public List<PolicyResponse> list(@RequestParam(name = "search", required = false) String search,
                                     @RequestParam(name = "status", required = false) PolicyStatus status,
                                     @RequestParam(name = "customerId", required = false) Long customerId) {
        return service.list(search, status, customerId);
    }

    @GetMapping("/{id}")
    public PolicyResponse get(@PathVariable("id") Long id) {
        return service.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PolicyResponse create(@Valid @RequestBody PolicyRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public PolicyResponse update(@PathVariable("id") Long id, @Valid @RequestBody PolicyRequest request) {
        return service.update(id, request);
    }

    /** Change status: body {"policyStatus": "CANCELLED"} */
    @PatchMapping("/{id}/status")
    public PolicyResponse updateStatus(@PathVariable("id") Long id, @Valid @RequestBody PolicyStatusRequest request) {
        return service.updateStatus(id, request.policyStatus());
    }

    /** Renew a policy; optional body {"premiumAmount": 12500.00}. Returns the NEW policy. */
    @PostMapping("/{id}/renew")
    @ResponseStatus(HttpStatus.CREATED)
    public PolicyResponse renew(@PathVariable("id") Long id,
                                @Valid @RequestBody(required = false) PolicyRenewalRequest request) {
        return service.renew(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("id") Long id) {
        service.delete(id);
    }
}
