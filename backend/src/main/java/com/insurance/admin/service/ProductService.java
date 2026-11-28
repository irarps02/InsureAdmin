package com.insurance.admin.service;

import com.insurance.admin.dto.ProductDtos.ProductRequest;
import com.insurance.admin.dto.ProductDtos.ProductResponse;
import com.insurance.admin.entity.InsuranceProduct;
import com.insurance.admin.exception.ConflictException;
import com.insurance.admin.exception.ResourceNotFoundException;
import com.insurance.admin.repository.InsuranceProductRepository;
import com.insurance.admin.repository.PolicyRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class ProductService {

    private final InsuranceProductRepository productRepository;
    private final PolicyRepository policyRepository;

    public ProductService(InsuranceProductRepository productRepository, PolicyRepository policyRepository) {
        this.productRepository = productRepository;
        this.policyRepository = policyRepository;
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> list(String search, Boolean active) {
        String q = TextUtils.normalizeSearch(search);
        return productRepository.findAll(Sort.by("productName")).stream()
                .filter(p -> active == null || p.isActive() == active)
                .filter(p -> q == null
                        || TextUtils.contains(p.getProductCode(), q)
                        || TextUtils.contains(p.getProductName(), q)
                        || TextUtils.contains(p.getInsuranceType().name(), q))
                .map(ProductResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public ProductResponse get(Long id) {
        return ProductResponse.from(find(id));
    }

    public ProductResponse create(ProductRequest req) {
        String code = req.productCode().trim().toUpperCase();
        if (productRepository.existsByProductCodeIgnoreCase(code)) {
            throw new ConflictException("Product code '" + code + "' already exists");
        }
        InsuranceProduct product = new InsuranceProduct();
        apply(product, req, code);
        return ProductResponse.from(productRepository.save(product));
    }

    public ProductResponse update(Long id, ProductRequest req) {
        InsuranceProduct product = find(id);
        String code = req.productCode().trim().toUpperCase();
        if (productRepository.existsByProductCodeIgnoreCaseAndProductIdNot(code, id)) {
            throw new ConflictException("Product code '" + code + "' already exists");
        }
        apply(product, req, code);
        return ProductResponse.from(productRepository.save(product));
    }

    /** Activate / deactivate a product. Inactive products cannot be used for new policies. */
    public ProductResponse updateStatus(Long id, boolean active) {
        InsuranceProduct product = find(id);
        product.setActive(active);
        return ProductResponse.from(productRepository.save(product));
    }

    public void delete(Long id) {
        InsuranceProduct product = find(id);
        if (policyRepository.existsByProduct_ProductId(id)) {
            throw new ConflictException("Product " + product.getProductCode()
                    + " is used by existing policies and cannot be deleted. Deactivate it instead.");
        }
        productRepository.delete(product);
    }

    InsuranceProduct find(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Insurance product", id));
    }

    private void apply(InsuranceProduct product, ProductRequest req, String code) {
        product.setProductCode(code);
        product.setProductName(req.productName().trim());
        product.setInsuranceType(req.insuranceType());
        product.setDescription(TextUtils.blankToNull(req.description()));
        product.setBasePremium(req.basePremium());
        product.setActive(req.active() == null || req.active());
    }
}
