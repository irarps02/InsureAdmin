package com.insurance.admin.config;

import com.insurance.admin.entity.Claim;
import com.insurance.admin.entity.ClaimDocument;
import com.insurance.admin.entity.ClaimStatus;
import com.insurance.admin.entity.Customer;
import com.insurance.admin.entity.DocumentType;
import com.insurance.admin.entity.InsuranceProduct;
import com.insurance.admin.entity.InsuranceType;
import com.insurance.admin.entity.Policy;
import com.insurance.admin.entity.PolicyStatus;
import com.insurance.admin.entity.VerificationStatus;
import com.insurance.admin.repository.ClaimDocumentRepository;
import com.insurance.admin.repository.ClaimRepository;
import com.insurance.admin.repository.CustomerRepository;
import com.insurance.admin.repository.InsuranceProductRepository;
import com.insurance.admin.repository.PolicyRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Inserts realistic demo data the first time the application starts with an empty database.
 * Dates are relative to "today" so every record satisfies the business rules.
 * Disable with SEED_DATA=false.
 */
@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final boolean enabled;
    private final CustomerRepository customers;
    private final InsuranceProductRepository products;
    private final PolicyRepository policies;
    private final ClaimRepository claims;
    private final ClaimDocumentRepository documents;

    public DataSeeder(@Value("${app.seed-data:true}") boolean enabled, CustomerRepository customers,
                      InsuranceProductRepository products, PolicyRepository policies,
                      ClaimRepository claims, ClaimDocumentRepository documents) {
        this.enabled = enabled;
        this.customers = customers;
        this.products = products;
        this.policies = policies;
        this.claims = claims;
        this.documents = documents;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!enabled || customers.count() > 0 || products.count() > 0) {
            return;
        }
        LocalDate today = LocalDate.now();
        String year = String.valueOf(today.getYear());

        InsuranceProduct health = product("HLT-001", "Family Health Shield", InsuranceType.HEALTH,
                "Hospitalisation cover for the whole family", "12000.00");
        InsuranceProduct motor = product("MOT-001", "Comprehensive Car Cover", InsuranceType.MOTOR,
                "Own damage and third-party liability for private cars", "8500.00");
        InsuranceProduct home = product("HOM-001", "Home Secure Plus", InsuranceType.HOME,
                "Structure and contents cover against fire, theft and natural calamities", "5500.00");
        InsuranceProduct life = product("LIF-001", "Term Life Protect", InsuranceType.LIFE,
                "Pure term life cover", "15000.00");
        InsuranceProduct travel = product("TRV-001", "Global Travel Guard", InsuranceType.TRAVEL,
                "Medical and baggage cover for international trips (discontinued)", "2500.00");
        travel.setActive(false);
        products.save(travel);

        Customer c1 = customer("CUST-001", "Aarav Sharma", LocalDate.of(1988, 4, 12), "9876543210",
                "aarav.sharma@example.com", "12 MG Road, Bengaluru");
        Customer c2 = customer("CUST-002", "Priya Nair", LocalDate.of(1992, 9, 3), "9812345678",
                "priya.nair@example.com", "45 Marine Drive, Kochi");
        Customer c3 = customer("CUST-003", "Rohan Mehta", LocalDate.of(1979, 1, 25), "9898989898",
                "rohan.mehta@example.com", "7 Park Street, Kolkata");
        Customer c4 = customer("CUST-004", "Sneha Iyer", LocalDate.of(1995, 6, 18), "9900112233",
                "sneha.iyer@example.com", "22 Anna Salai, Chennai");
        Customer c5 = customer("CUST-005", "Vikram Singh", LocalDate.of(1985, 11, 30), "9765432109",
                "vikram.singh@example.com", "3 Civil Lines, Jaipur");

        Policy p1 = policy("POL-" + year + "-00001", c1, health, today.minusMonths(6), today.plusMonths(6).minusDays(1),
                "12500.00", "500000.00", PolicyStatus.ACTIVE);
        Policy p2 = policy("POL-" + year + "-00002", c2, motor, today.minusMonths(11), today.plusDays(20),
                "8900.00", "650000.00", PolicyStatus.ACTIVE);
        Policy p3 = policy("POL-" + year + "-00003", c3, home, today.minusMonths(3), today.plusMonths(9),
                "5800.00", "2500000.00", PolicyStatus.ACTIVE);
        Policy p4 = policy("POL-" + year + "-00004", c4, life, today.minusYears(1), today.plusYears(19),
                "15000.00", "10000000.00", PolicyStatus.ACTIVE);
        policy("POL-" + year + "-00005", c5, motor, today.minusYears(2), today.minusYears(1).minusDays(1),
                "8200.00", "550000.00", PolicyStatus.EXPIRED);
        policy("POL-" + year + "-00006", c1, home, today.minusMonths(8), today.plusMonths(4),
                "5600.00", "1800000.00", PolicyStatus.CANCELLED);

        Claim cl1 = claim("CLM-" + year + "-00001", p1, today.minusMonths(2), today.minusMonths(2).plusDays(3),
                "85000.00", null, ClaimStatus.UNDER_REVIEW, "Hospitalisation for 4 days");
        Claim cl2 = claim("CLM-" + year + "-00002", p2, today.minusMonths(1), today.minusMonths(1).plusDays(1),
                "42000.00", null, ClaimStatus.PENDING_DOCUMENTS, "Rear bumper damage in parking lot");
        Claim cl3 = claim("CLM-" + year + "-00003", p3, today.minusDays(20), today.minusDays(18),
                "120000.00", "110000.00", ClaimStatus.APPROVED, "Water damage after pipe burst");
        claim("CLM-" + year + "-00004", p1, today.minusMonths(4), today.minusMonths(4).plusDays(2),
                "15000.00", "15000.00", ClaimStatus.SETTLED, "OPD surgery");
        claim("CLM-" + year + "-00005", p2, today.minusDays(5), today.minusDays(4),
                "9000.00", null, ClaimStatus.REGISTERED, "Windshield crack");

        document(cl1, DocumentType.CLAIM_FORM, "CF-" + year + "-1001", today.minusMonths(2).plusDays(3), VerificationStatus.VERIFIED);
        document(cl1, DocumentType.HOSPITAL_BILL, "HB-" + year + "-2231", today.minusMonths(2).plusDays(5), VerificationStatus.VERIFIED);
        document(cl1, DocumentType.MEDICAL_REPORT, "MR-" + year + "-0098", null, VerificationStatus.PENDING);
        document(cl2, DocumentType.CLAIM_FORM, "CF-" + year + "-1002", today.minusMonths(1).plusDays(1), VerificationStatus.VERIFIED);
        document(cl2, DocumentType.REPAIR_ESTIMATE, "RE-" + year + "-0451", null, VerificationStatus.PENDING);
        document(cl2, DocumentType.PHOTOS, "PH-" + year + "-0452", today.minusMonths(1).plusDays(2), VerificationStatus.REJECTED);
        document(cl3, DocumentType.CLAIM_FORM, "CF-" + year + "-1003", today.minusDays(18), VerificationStatus.VERIFIED);
        document(cl3, DocumentType.PHOTOS, "PH-" + year + "-0610", today.minusDays(17), VerificationStatus.VERIFIED);

        log.info("Demo data inserted: {} customers, {} products, {} policies, {} claims, {} documents",
                customers.count(), products.count(), policies.count(), claims.count(), documents.count());
    }

    private InsuranceProduct product(String code, String name, InsuranceType type, String desc, String premium) {
        InsuranceProduct p = new InsuranceProduct();
        p.setProductCode(code);
        p.setProductName(name);
        p.setInsuranceType(type);
        p.setDescription(desc);
        p.setBasePremium(new BigDecimal(premium));
        p.setActive(true);
        return products.save(p);
    }

    private Customer customer(String code, String name, LocalDate dob, String phone, String email, String address) {
        Customer c = new Customer();
        c.setCustomerCode(code);
        c.setFullName(name);
        c.setDateOfBirth(dob);
        c.setPhone(phone);
        c.setEmail(email);
        c.setAddress(address);
        return customers.save(c);
    }

    private Policy policy(String number, Customer c, InsuranceProduct p, LocalDate start, LocalDate end,
                          String premium, String sumInsured, PolicyStatus status) {
        Policy policy = new Policy();
        policy.setPolicyNumber(number);
        policy.setCustomer(c);
        policy.setProduct(p);
        policy.setStartDate(start);
        policy.setEndDate(end);
        policy.setPremiumAmount(new BigDecimal(premium));
        policy.setSumInsured(new BigDecimal(sumInsured));
        policy.setPolicyStatus(status);
        return policies.save(policy);
    }

    private Claim claim(String number, Policy p, LocalDate incident, LocalDate claimDate, String claimed,
                        String approved, ClaimStatus status, String remarks) {
        Claim c = new Claim();
        c.setClaimNumber(number);
        c.setPolicy(p);
        c.setIncidentDate(incident);
        c.setClaimDate(claimDate);
        c.setClaimedAmount(new BigDecimal(claimed));
        c.setApprovedAmount(approved == null ? null : new BigDecimal(approved));
        c.setClaimStatus(status);
        c.setRemarks(remarks);
        return claims.save(c);
    }

    private void document(Claim claim, DocumentType type, String ref, LocalDate received, VerificationStatus status) {
        ClaimDocument d = new ClaimDocument();
        d.setClaim(claim);
        d.setDocumentType(type);
        d.setDocumentReference(ref);
        d.setReceivedDate(received);
        d.setVerificationStatus(status);
        documents.save(d);
    }
}
