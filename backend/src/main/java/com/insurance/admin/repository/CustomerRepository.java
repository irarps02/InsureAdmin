package com.insurance.admin.repository;

import com.insurance.admin.entity.Customer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CustomerRepository extends JpaRepository<Customer, Long> {

    boolean existsByCustomerCodeIgnoreCase(String customerCode);

    boolean existsByCustomerCodeIgnoreCaseAndCustomerIdNot(String customerCode, Long customerId);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndCustomerIdNot(String email, Long customerId);
}
