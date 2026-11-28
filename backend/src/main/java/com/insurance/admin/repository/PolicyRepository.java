package com.insurance.admin.repository;

import com.insurance.admin.entity.Policy;
import com.insurance.admin.entity.PolicyStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface PolicyRepository extends JpaRepository<Policy, Long> {

    boolean existsByPolicyNumber(String policyNumber);

    boolean existsByCustomer_CustomerId(Long customerId);

    boolean existsByProduct_ProductId(Long productId);

    long countByPolicyStatus(PolicyStatus status);

    List<Policy> findByPolicyStatusAndEndDateBetweenOrderByEndDateAsc(PolicyStatus status, LocalDate from, LocalDate to);
}
