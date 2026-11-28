package com.insurance.admin.service;

import com.insurance.admin.dto.CustomerDtos.CustomerRequest;
import com.insurance.admin.dto.CustomerDtos.CustomerResponse;
import com.insurance.admin.entity.Customer;
import com.insurance.admin.exception.BusinessRuleException;
import com.insurance.admin.exception.ConflictException;
import com.insurance.admin.exception.ResourceNotFoundException;
import com.insurance.admin.repository.CustomerRepository;
import com.insurance.admin.repository.PolicyRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.Period;
import java.util.List;

@Service
@Transactional
public class CustomerService {

    private static final int MIN_AGE = 18;
    private static final int MAX_AGE = 100;

    private final CustomerRepository customerRepository;
    private final PolicyRepository policyRepository;

    public CustomerService(CustomerRepository customerRepository, PolicyRepository policyRepository) {
        this.customerRepository = customerRepository;
        this.policyRepository = policyRepository;
    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> list(String search) {
        String q = TextUtils.normalizeSearch(search);
        return customerRepository.findAll(Sort.by("fullName")).stream()
                .filter(c -> q == null
                        || TextUtils.contains(c.getCustomerCode(), q)
                        || TextUtils.contains(c.getFullName(), q)
                        || TextUtils.contains(c.getEmail(), q)
                        || TextUtils.contains(c.getPhone(), q))
                .map(CustomerResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public CustomerResponse get(Long id) {
        return CustomerResponse.from(find(id));
    }

    public CustomerResponse create(CustomerRequest req) {
        String code = req.customerCode().trim().toUpperCase();
        if (customerRepository.existsByCustomerCodeIgnoreCase(code)) {
            throw new ConflictException("Customer code '" + code + "' already exists");
        }
        if (customerRepository.existsByEmailIgnoreCase(req.email().trim())) {
            throw new ConflictException("Email '" + req.email() + "' is already registered to another customer");
        }
        Customer customer = new Customer();
        apply(customer, req, code);
        return CustomerResponse.from(customerRepository.save(customer));
    }

    public CustomerResponse update(Long id, CustomerRequest req) {
        Customer customer = find(id);
        String code = req.customerCode().trim().toUpperCase();
        if (customerRepository.existsByCustomerCodeIgnoreCaseAndCustomerIdNot(code, id)) {
            throw new ConflictException("Customer code '" + code + "' already exists");
        }
        if (customerRepository.existsByEmailIgnoreCaseAndCustomerIdNot(req.email().trim(), id)) {
            throw new ConflictException("Email '" + req.email() + "' is already registered to another customer");
        }
        apply(customer, req, code);
        return CustomerResponse.from(customerRepository.save(customer));
    }

    public void delete(Long id) {
        Customer customer = find(id);
        if (policyRepository.existsByCustomer_CustomerId(id)) {
            throw new ConflictException("Customer " + customer.getCustomerCode()
                    + " holds policies and cannot be deleted");
        }
        customerRepository.delete(customer);
    }

    Customer find(Long id) {
        return customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer", id));
    }

    private void apply(Customer customer, CustomerRequest req, String code) {
        int age = Period.between(req.dateOfBirth(), LocalDate.now()).getYears();
        if (age < MIN_AGE || age > MAX_AGE) {
            throw new BusinessRuleException("Customer age must be between " + MIN_AGE + " and " + MAX_AGE
                    + " years (calculated age: " + age + ")");
        }
        customer.setCustomerCode(code);
        customer.setFullName(req.fullName().trim());
        customer.setDateOfBirth(req.dateOfBirth());
        customer.setPhone(req.phone().trim());
        customer.setEmail(req.email().trim().toLowerCase());
        customer.setAddress(TextUtils.blankToNull(req.address()));
    }
}
