-- =====================================================================
-- Sample data for the Insurance Policy and Claims Administration System
--
-- NOTE: OPTIONAL. The Spring Boot app inserts equivalent demo data
-- automatically on first start when the database is empty (SEED_DATA=true).
-- Run this only on an EMPTY database (e.g. after schema.sql) and start
-- the app with SEED_DATA=false.
--
-- Dates are relative to CURDATE() so every row satisfies the business
-- rules (claims fall inside their policy period) whenever you run it.
-- =====================================================================
USE insurance_db;

INSERT INTO insurance_products (product_id, product_code, product_name, insurance_type, description, base_premium, active) VALUES
 (1, 'HLT-001', 'Family Health Shield',    'HEALTH', 'Hospitalisation cover for the whole family', 12000.00, b'1'),
 (2, 'MOT-001', 'Comprehensive Car Cover', 'MOTOR',  'Own damage and third-party liability for private cars', 8500.00, b'1'),
 (3, 'HOM-001', 'Home Secure Plus',        'HOME',   'Structure and contents cover against fire, theft and natural calamities', 5500.00, b'1'),
 (4, 'LIF-001', 'Term Life Protect',       'LIFE',   'Pure term life cover', 15000.00, b'1'),
 (5, 'TRV-001', 'Global Travel Guard',     'TRAVEL', 'Medical and baggage cover for international trips (discontinued)', 2500.00, b'0');

INSERT INTO customers (customer_id, customer_code, full_name, date_of_birth, phone, email, address) VALUES
 (1, 'CUST-001', 'Aarav Sharma', '1988-04-12', '9876543210', 'aarav.sharma@example.com', '12 MG Road, Bengaluru'),
 (2, 'CUST-002', 'Priya Nair',   '1992-09-03', '9812345678', 'priya.nair@example.com',   '45 Marine Drive, Kochi'),
 (3, 'CUST-003', 'Rohan Mehta',  '1979-01-25', '9898989898', 'rohan.mehta@example.com',  '7 Park Street, Kolkata'),
 (4, 'CUST-004', 'Sneha Iyer',   '1995-06-18', '9900112233', 'sneha.iyer@example.com',   '22 Anna Salai, Chennai'),
 (5, 'CUST-005', 'Vikram Singh', '1985-11-30', '9765432109', 'vikram.singh@example.com', '3 Civil Lines, Jaipur');

INSERT INTO policies (policy_id, policy_number, customer_id, product_id, start_date, end_date, premium_amount, sum_insured, policy_status) VALUES
 (1, CONCAT('POL-', YEAR(CURDATE()), '-00001'), 1, 1, DATE_SUB(CURDATE(), INTERVAL 6 MONTH),  DATE_SUB(DATE_ADD(CURDATE(), INTERVAL 6 MONTH), INTERVAL 1 DAY), 12500.00,   500000.00, 'ACTIVE'),
 (2, CONCAT('POL-', YEAR(CURDATE()), '-00002'), 2, 2, DATE_SUB(CURDATE(), INTERVAL 11 MONTH), DATE_ADD(CURDATE(), INTERVAL 20 DAY),                           8900.00,   650000.00, 'ACTIVE'),
 (3, CONCAT('POL-', YEAR(CURDATE()), '-00003'), 3, 3, DATE_SUB(CURDATE(), INTERVAL 3 MONTH),  DATE_ADD(CURDATE(), INTERVAL 9 MONTH),                          5800.00,  2500000.00, 'ACTIVE'),
 (4, CONCAT('POL-', YEAR(CURDATE()), '-00004'), 4, 4, DATE_SUB(CURDATE(), INTERVAL 1 YEAR),   DATE_ADD(CURDATE(), INTERVAL 19 YEAR),                         15000.00, 10000000.00, 'ACTIVE'),
 (5, CONCAT('POL-', YEAR(CURDATE()), '-00005'), 5, 2, DATE_SUB(CURDATE(), INTERVAL 2 YEAR),   DATE_SUB(DATE_SUB(CURDATE(), INTERVAL 1 YEAR), INTERVAL 1 DAY), 8200.00,   550000.00, 'EXPIRED'),
 (6, CONCAT('POL-', YEAR(CURDATE()), '-00006'), 1, 3, DATE_SUB(CURDATE(), INTERVAL 8 MONTH),  DATE_ADD(CURDATE(), INTERVAL 4 MONTH),                          5600.00,  1800000.00, 'CANCELLED');

INSERT INTO claims (claim_id, claim_number, policy_id, incident_date, claim_date, claimed_amount, approved_amount, claim_status, remarks) VALUES
 (1, CONCAT('CLM-', YEAR(CURDATE()), '-00001'), 1, DATE_SUB(CURDATE(), INTERVAL 2 MONTH), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 2 MONTH), INTERVAL 3 DAY),  85000.00, NULL,      'UNDER_REVIEW',      'Hospitalisation for 4 days'),
 (2, CONCAT('CLM-', YEAR(CURDATE()), '-00002'), 2, DATE_SUB(CURDATE(), INTERVAL 1 MONTH), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 1 MONTH), INTERVAL 1 DAY),  42000.00, NULL,      'PENDING_DOCUMENTS', 'Rear bumper damage in parking lot'),
 (3, CONCAT('CLM-', YEAR(CURDATE()), '-00003'), 3, DATE_SUB(CURDATE(), INTERVAL 20 DAY),  DATE_SUB(CURDATE(), INTERVAL 18 DAY),                              120000.00, 110000.00, 'APPROVED',          'Water damage after pipe burst'),
 (4, CONCAT('CLM-', YEAR(CURDATE()), '-00004'), 1, DATE_SUB(CURDATE(), INTERVAL 4 MONTH), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 4 MONTH), INTERVAL 2 DAY),  15000.00, 15000.00,  'SETTLED',           'OPD surgery'),
 (5, CONCAT('CLM-', YEAR(CURDATE()), '-00005'), 2, DATE_SUB(CURDATE(), INTERVAL 5 DAY),   DATE_SUB(CURDATE(), INTERVAL 4 DAY),                                9000.00, NULL,      'REGISTERED',        'Windshield crack');

INSERT INTO claim_documents (claim_id, document_type, document_reference, received_date, verification_status, remarks) VALUES
 (1, 'CLAIM_FORM',      'CF-1001', DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 2 MONTH), INTERVAL 3 DAY), 'VERIFIED', NULL),
 (1, 'HOSPITAL_BILL',   'HB-2231', DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 2 MONTH), INTERVAL 5 DAY), 'VERIFIED', NULL),
 (1, 'MEDICAL_REPORT',  'MR-0098', NULL,                                                             'PENDING',  'Awaiting discharge summary'),
 (2, 'CLAIM_FORM',      'CF-1002', DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 1 MONTH), INTERVAL 1 DAY), 'VERIFIED', NULL),
 (2, 'REPAIR_ESTIMATE', 'RE-0451', NULL,                                                             'PENDING',  NULL),
 (2, 'PHOTOS',          'PH-0452', DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 1 MONTH), INTERVAL 2 DAY), 'REJECTED', 'Photos blurred - resubmission requested'),
 (3, 'CLAIM_FORM',      'CF-1003', DATE_SUB(CURDATE(), INTERVAL 18 DAY),                            'VERIFIED', NULL),
 (3, 'PHOTOS',          'PH-0610', DATE_SUB(CURDATE(), INTERVAL 17 DAY),                            'VERIFIED', NULL);

-- Quick evidence queries for the report (Screenshot 8)
-- SELECT * FROM customers;
-- SELECT p.policy_number, c.full_name, ip.product_name, p.policy_status
--   FROM policies p JOIN customers c ON c.customer_id = p.customer_id
--                   JOIN insurance_products ip ON ip.product_id = p.product_id;
-- SELECT cl.claim_number, p.policy_number, cl.claim_status, COUNT(d.document_id) AS documents
--   FROM claims cl JOIN policies p ON p.policy_id = cl.policy_id
--   LEFT JOIN claim_documents d ON d.claim_id = cl.claim_id GROUP BY cl.claim_id;
-- SELECT TABLE_NAME, CONSTRAINT_NAME, REFERENCED_TABLE_NAME FROM information_schema.KEY_COLUMN_USAGE
--   WHERE TABLE_SCHEMA = 'insurance_db' AND REFERENCED_TABLE_NAME IS NOT NULL;
