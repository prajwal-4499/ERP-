package com.clothshop.erp.controller;

import com.clothshop.erp.model.*;
import com.clothshop.erp.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;

@RestController
@RequestMapping("/api/khata")
@CrossOrigin(origins = "*")
public class KhataController {

    private final CustomerRepository customerRepository;
    private final CustomerLedgerRepository customerLedgerRepository;
    private final SupplierRepository supplierRepository;
    private final SupplierLedgerRepository supplierLedgerRepository;
    private final AuditLogRepository auditLogRepository;

    public KhataController(CustomerRepository customerRepository,
                           CustomerLedgerRepository customerLedgerRepository,
                           SupplierRepository supplierRepository,
                           SupplierLedgerRepository supplierLedgerRepository,
                           AuditLogRepository auditLogRepository) {
        this.customerRepository = customerRepository;
        this.customerLedgerRepository = customerLedgerRepository;
        this.supplierRepository = supplierRepository;
        this.supplierLedgerRepository = supplierLedgerRepository;
        this.auditLogRepository = auditLogRepository;
    }

    /**
     * Manual Customer & Supplier Khata Creation (+ Add Khata Account)
     * Automatically creates an opening ledger entry if openingBalance > 0.
     */
    @PostMapping("/accounts")
    @Transactional
    public ResponseEntity<?> createKhataAccount(@RequestBody Map<String, Object> payload) {
        String partyType = Objects.toString(payload.get("partyType"), "CUSTOMER").trim().toUpperCase();
        String name = Objects.toString(payload.get("name"), "").trim();
        String phone = Objects.toString(payload.get("phone"), "").replaceAll("\\D", "");
        String city = Objects.toString(payload.get("city"), "").trim();
        String notes = Objects.toString(payload.get("notes"), "").trim();
        String dueDateStr = Objects.toString(payload.get("dueDate"), "").trim();
        Long storeId = payload.get("storeId") != null ? Long.valueOf(payload.get("storeId").toString()) : 1L;

        if (name.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Party / Firm name is required"));
        }

        BigDecimal openingBalance = payload.get("openingBalance") != null
                ? new BigDecimal(payload.get("openingBalance").toString()).max(BigDecimal.ZERO)
                : BigDecimal.ZERO;

        BigDecimal creditLimit = payload.get("creditLimit") != null
                ? new BigDecimal(payload.get("creditLimit").toString()).max(BigDecimal.ZERO)
                : ("SUPPLIER".equals(partyType) ? BigDecimal.valueOf(100000) : BigDecimal.valueOf(25000));

        LocalDate dueDate = null;
        if (!dueDateStr.isEmpty()) {
            dueDate = LocalDate.parse(dueDateStr);
        }

        if ("SUPPLIER".equals(partyType)) {
            Supplier s = new Supplier();
            s.setName(name);
            s.setPhone(phone);
            s.setCity(city);
            s.setAddress(city);
            s.setContactPerson(name);
            s.setCreditLimit(creditLimit);
            s.setOutstandingPayable(openingBalance);
            s.setDueDate(dueDate);
            s.setNotes(notes);
            s.setPaymentTerms(dueDate != null ? "Due by " + dueDate : "Net 30 Days");
            s.setStoreId(storeId);
            s.setActive(true);
            Supplier saved = supplierRepository.save(s);

            if (openingBalance.compareTo(BigDecimal.ZERO) > 0) {
                SupplierLedger ledger = new SupplierLedger();
                ledger.setSupplierId(saved.getId());
                ledger.setInvoiceNo("OPENING-BAL");
                ledger.setTransactionType("PURCHASE_CREDIT");
                ledger.setDebit(BigDecimal.ZERO);
                ledger.setCredit(openingBalance);
                ledger.setBalance(openingBalance);
                ledger.setPaymentMode("CREDIT");
                ledger.setRemarks(notes.isEmpty() ? "Opening Payable Balance" : "Opening Payable (" + notes + ")");
                supplierLedgerRepository.save(ledger);
            }

            recordAudit("KHATA_SUPPLIER_CREATED", "PURCHASES", String.valueOf(saved.getId()),
                    "Created Supplier Khata for " + name + " opening ₹" + openingBalance);

            return ResponseEntity.ok(Map.of("partyType", "SUPPLIER", "record", saved));
        } else {
            Customer c = new Customer();
            c.setName(name);
            c.setPhone(phone);
            c.setCity(city);
            c.setAddress(city);
            c.setCustomerGroup("Khata Credit");
            c.setCreditLimit(creditLimit);
            c.setOutstandingBalance(openingBalance);
            c.setLoyaltyPoints(0);
            c.setDueDate(dueDate);
            c.setNotes(notes);
            c.setStoreId(storeId);
            Customer saved = customerRepository.save(c);

            if (openingBalance.compareTo(BigDecimal.ZERO) > 0) {
                CustomerLedger ledger = new CustomerLedger();
                ledger.setCustomerId(saved.getId());
                ledger.setInvoiceNo("OPENING-BAL");
                ledger.setTransactionType("SALE");
                ledger.setDebit(openingBalance);
                ledger.setCredit(BigDecimal.ZERO);
                ledger.setBalance(openingBalance);
                ledger.setPaymentMode("CREDIT");
                ledger.setRemarks(notes.isEmpty() ? "Opening Due Balance" : "Opening Due (" + notes + ")");
                customerLedgerRepository.save(ledger);
            }

            recordAudit("KHATA_CUSTOMER_CREATED", "CUSTOMERS", String.valueOf(saved.getId()),
                    "Created Customer Khata for " + name + " opening ₹" + openingBalance);

            return ResponseEntity.ok(Map.of("partyType", "CUSTOMER", "record", saved));
        }
    }

    /**
     * Eligible Khata Dues Queue: All Customers and Suppliers with balance > 0 (excludes settled ₹0 accounts)
     */
    @GetMapping("/dues-queue")
    public List<Map<String, Object>> getEligibleDuesQueue(@RequestParam(required = false) Long storeId) {
        LocalDate today = LocalDate.now();
        List<Map<String, Object>> queue = new ArrayList<>();

        for (Customer c : customerRepository.findCustomersWithOutstanding()) {
            if (storeId != null && c.getStoreId() != null && !storeId.equals(c.getStoreId())) continue;
            long overdueDays = (c.getDueDate() != null && c.getDueDate().isBefore(today))
                    ? ChronoUnit.DAYS.between(c.getDueDate(), today)
                    : 0;
            Map<String, Object> row = new HashMap<>();
            row.put("id", c.getId());
            row.put("partyType", "CUSTOMER");
            row.put("name", c.getName());
            row.put("phone", c.getPhone());
            row.put("city", c.getCity() != null ? c.getCity() : c.getAddress());
            row.put("balance", c.getOutstandingBalance());
            row.put("dueDate", c.getDueDate() != null ? c.getDueDate().toString() : null);
            row.put("overdueDays", overdueDays);
            row.put("isOverdue", overdueDays > 0);
            queue.add(row);
        }

        for (Supplier s : supplierRepository.findSuppliersWithPayables()) {
            if (storeId != null && s.getStoreId() != null && !storeId.equals(s.getStoreId())) continue;
            long overdueDays = (s.getDueDate() != null && s.getDueDate().isBefore(today))
                    ? ChronoUnit.DAYS.between(s.getDueDate(), today)
                    : 0;
            Map<String, Object> row = new HashMap<>();
            row.put("id", s.getId());
            row.put("partyType", "SUPPLIER");
            row.put("name", s.getName());
            row.put("phone", s.getPhone());
            row.put("city", s.getCity() != null ? s.getCity() : s.getAddress());
            row.put("balance", s.getOutstandingPayable());
            row.put("dueDate", s.getDueDate() != null ? s.getDueDate().toString() : null);
            row.put("overdueDays", overdueDays);
            row.put("isOverdue", overdueDays > 0);
            queue.add(row);
        }

        queue.sort((a, b) -> {
            int cmp = Long.compare(((Number) b.get("overdueDays")).longValue(), ((Number) a.get("overdueDays")).longValue());
            if (cmp != 0) return cmp;
            return ((BigDecimal) b.get("balance")).compareTo((BigDecimal) a.get("balance"));
        });

        return queue;
    }

    private void recordAudit(String action, String module, String recordId, String reason) {
        AuditLog log = new AuditLog();
        log.setUsername("owner");
        log.setRole("OWNER");
        log.setAction(action);
        log.setModule(module);
        log.setRecordId(recordId);
        log.setReason(reason);
        log.setAuthMethod("KHATA_API");
        log.setTimestamp(LocalDateTime.now());
        auditLogRepository.save(log);
    }
}
