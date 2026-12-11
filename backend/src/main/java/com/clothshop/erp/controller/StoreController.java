package com.clothshop.erp.controller;

import com.clothshop.erp.model.*;
import com.clothshop.erp.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/stores")
@CrossOrigin(origins = "*")
public class StoreController {

    private final StoreProfileRepository storeRepository;
    private final UserRepository userRepository;
    private final CashShiftRepository shiftRepository;
    private final CustomerRepository customerRepository;
    private final CustomerLedgerRepository customerLedgerRepository;
    private final SupplierRepository supplierRepository;
    private final SupplierLedgerRepository supplierLedgerRepository;
    private final CommunicationLogRepository communicationLogRepository;
    private final AuditLogRepository auditLogRepository;
    private final PasswordEncoder passwordEncoder;

    public StoreController(StoreProfileRepository storeRepository,
                           UserRepository userRepository,
                           CashShiftRepository shiftRepository,
                           CustomerRepository customerRepository,
                           CustomerLedgerRepository customerLedgerRepository,
                           SupplierRepository supplierRepository,
                           SupplierLedgerRepository supplierLedgerRepository,
                           CommunicationLogRepository communicationLogRepository,
                           AuditLogRepository auditLogRepository,
                           PasswordEncoder passwordEncoder) {
        this.storeRepository = storeRepository;
        this.userRepository = userRepository;
        this.shiftRepository = shiftRepository;
        this.customerRepository = customerRepository;
        this.customerLedgerRepository = customerLedgerRepository;
        this.supplierRepository = supplierRepository;
        this.supplierLedgerRepository = supplierLedgerRepository;
        this.communicationLogRepository = communicationLogRepository;
        this.auditLogRepository = auditLogRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping
    @Transactional
    public List<StoreProfile> getAllStores() {
        List<StoreProfile> stores = storeRepository.findAll();
        if (stores.isEmpty()) {
            StoreProfile def = new StoreProfile();
            def.setName("Shravani Collection & New SK Telors");
            def.setOwnerName("Rajesh Sharma");
            def.setBranch("Pargaon (Mangrul)");
            def.setCity("Sangli");
            def.setTagline("& New SK Telors");
            def.setGstin("27AABCU9603R1ZM");
            def.setPhone("8999308582");
            def.setEmail("contact@shravanicollection.com");
            def.setAddress("Pargaon (Mangrul), Taluka Kavathe Mahankal, Sangli");
            def.setStateCode("27");
            def.setStateName("Maharashtra");
            def.setPincode("416410");
            def.setUpiId("8999308582@ybl");
            def.setOwnerPin("1234");
            def.setOpeningCash(BigDecimal.valueOf(5000.00));
            def.setThermalFooter("Goods once sold can be exchanged within 7 days with bill. Thank you! Visit again.");
            stores.add(storeRepository.save(def));
        }
        return stores;
    }

    /**
     * Create New Shop Workspace + Provision Owner + Initialize Opening Cash Drawer Float
     */
    @PostMapping
    @Transactional
    public ResponseEntity<?> registerNewShop(@RequestBody Map<String, Object> payload) {
        String name = Objects.toString(payload.get("name"), "").trim();
        String ownerName = Objects.toString(payload.get("ownerName"), "Store Owner").trim();
        String phone = Objects.toString(payload.get("phone"), "").replaceAll("\\D", "");
        String city = Objects.toString(payload.get("city"), "").trim();
        String gstin = Objects.toString(payload.get("gstin"), "UNREGISTERED").trim().toUpperCase();
        String upiId = Objects.toString(payload.get("upiId"), "").trim();
        String ownerPin = Objects.toString(payload.get("ownerPin"), "1234").replaceAll("\\D", "");
        BigDecimal openingCash = BigDecimal.ZERO;
        if (payload.get("openingCash") != null) {
            openingCash = new BigDecimal(payload.get("openingCash").toString()).max(BigDecimal.ZERO);
        }

        if (name.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Shop name is required"));
        }
        if (ownerPin.length() != 4) {
            ownerPin = "1234";
        }
        if (upiId.isEmpty() && !phone.isEmpty()) {
            upiId = phone + "@upi";
        }

        String stateCode = (gstin.length() >= 2 && gstin.substring(0, 2).matches("\\d{2}"))
                ? gstin.substring(0, 2)
                : Objects.toString(payload.get("stateCode"), "27");

        StoreProfile store = new StoreProfile();
        store.setName(name);
        store.setOwnerName(ownerName);
        store.setBranch(city.isEmpty() ? Objects.toString(payload.get("branch"), "Main Branch") : city + " Main");
        store.setCity(city);
        store.setTagline(Objects.toString(payload.get("tagline"), "Textile & Garment Store"));
        store.setGstin(gstin.isEmpty() ? "UNREGISTERED" : gstin);
        store.setPhone(phone);
        store.setEmail(Objects.toString(payload.get("email"), ""));
        store.setAddress(Objects.toString(payload.get("address"), city.isEmpty() ? "Main Market" : city + " Market"));
        store.setStateCode(stateCode);
        store.setStateName("24".equals(stateCode) ? "Gujarat" : "Maharashtra");
        store.setPincode(Objects.toString(payload.get("pincode"), ""));
        store.setUpiId(upiId);
        store.setOwnerPin(ownerPin);
        store.setOpeningCash(openingCash);
        store.setThermalFooter(Objects.toString(payload.get("thermalFooter"),
                "Thank you for shopping with us! Goods once sold can be exchanged within 7 days."));

        StoreProfile savedStore = storeRepository.save(store);

        // Create Owner User for this Store
        String baseUsername = ownerName.toLowerCase().replaceAll("[^a-z0-9]", "");
        if (baseUsername.isEmpty()) baseUsername = "owner";
        String uniqueUsername = baseUsername + "_" + savedStore.getId();

        User owner = new User();
        owner.setUsername(uniqueUsername);
        owner.setFullName(ownerName);
        owner.setMobile(phone);
        owner.setEmail(uniqueUsername + "@store.local");
        owner.setPassword(passwordEncoder.encode(ownerPin));
        owner.setPinHash(passwordEncoder.encode(ownerPin));
        owner.setStoreId(savedStore.getId());
        owner.setBranchId(savedStore.getId());
        owner.setRoles(Set.of("ROLE_OWNER"));
        owner.setActive(true);
        User savedOwner = userRepository.save(owner);

        // Initialize Opening Cash Drawer Shift
        CashShift shift = new CashShift();
        shift.setCashierId(savedOwner.getId());
        shift.setCashierName(ownerName);
        shift.setBranchId(savedStore.getId());
        shift.setStartTime(LocalDateTime.now());
        shift.setOpeningCash(openingCash);
        shift.setExpectedCash(openingCash);
        shift.setActualCash(openingCash);
        shift.setStatus("OPEN");
        shiftRepository.save(shift);

        recordAudit(uniqueUsername, "OWNER", "SHOP_REGISTRATION",
                "Registered new shop: " + savedStore.getName() + " (" + city + ")");

        String token = "jwt-store-" + savedStore.getId() + "-" + System.currentTimeMillis();
        return ResponseEntity.ok(Map.of(
                "store", savedStore,
                "owner", toSafeUserMap(savedOwner, savedStore.getBranch()),
                "token", token
        ));
    }

    /**
     * Edit Shop Profile, GSTIN, Invoice Header Details & UPI ID
     */
    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<?> updateStoreProfile(@PathVariable Long id, @RequestBody Map<String, Object> payload) {
        return storeRepository.findById(id).map(store -> {
            if (payload.containsKey("name")) store.setName(Objects.toString(payload.get("name"), store.getName()));
            if (payload.containsKey("ownerName")) store.setOwnerName(Objects.toString(payload.get("ownerName"), store.getOwnerName()));
            if (payload.containsKey("branch")) store.setBranch(Objects.toString(payload.get("branch"), store.getBranch()));
            if (payload.containsKey("city")) store.setCity(Objects.toString(payload.get("city"), store.getCity()));
            if (payload.containsKey("tagline")) store.setTagline(Objects.toString(payload.get("tagline"), store.getTagline()));
            if (payload.containsKey("gstin")) store.setGstin(Objects.toString(payload.get("gstin"), store.getGstin()).toUpperCase());
            if (payload.containsKey("phone")) store.setPhone(Objects.toString(payload.get("phone"), store.getPhone()));
            if (payload.containsKey("email")) store.setEmail(Objects.toString(payload.get("email"), store.getEmail()));
            if (payload.containsKey("address")) store.setAddress(Objects.toString(payload.get("address"), store.getAddress()));
            if (payload.containsKey("stateCode")) store.setStateCode(Objects.toString(payload.get("stateCode"), store.getStateCode()));
            if (payload.containsKey("stateName")) store.setStateName(Objects.toString(payload.get("stateName"), store.getStateName()));
            if (payload.containsKey("pincode")) store.setPincode(Objects.toString(payload.get("pincode"), store.getPincode()));
            if (payload.containsKey("upiId")) store.setUpiId(Objects.toString(payload.get("upiId"), store.getUpiId()));
            if (payload.containsKey("thermalFooter")) store.setThermalFooter(Objects.toString(payload.get("thermalFooter"), store.getThermalFooter()));

            StoreProfile updated = storeRepository.save(store);
            recordAudit("owner", "OWNER", "SHOP_PROFILE_UPDATE", "Updated store profile: " + updated.getName());
            return ResponseEntity.ok(updated);
        }).orElse(ResponseEntity.notFound().build());
    }

    /**
     * Change 4-Digit Owner Master PIN
     */
    @PutMapping("/{id}/master-pin")
    @Transactional
    public ResponseEntity<?> updateOwnerMasterPin(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        String newPin = Objects.toString(payload.get("pin"), "").replaceAll("\\D", "");
        if (newPin.length() != 4) {
            return ResponseEntity.badRequest().body(Map.of("error", "Master PIN must be exactly 4 digits"));
        }

        return storeRepository.findById(id).map(store -> {
            store.setOwnerPin(newPin);
            storeRepository.save(store);

            List<User> owners = userRepository.findByStoreId(id);
            for (User u : owners) {
                if (u.getRoles().contains("ROLE_OWNER") || u.getRoles().contains("OWNER")) {
                    u.setPinHash(passwordEncoder.encode(newPin));
                    userRepository.save(u);
                }
            }

            recordAudit("owner", "OWNER", "OWNER_PIN_CHANGED", "Updated Owner Master PIN for " + store.getName());
            return ResponseEntity.ok(Map.of("message", "Owner Master PIN updated", "storeId", id));
        }).orElse(ResponseEntity.notFound().build());
    }

    /**
     * 1-Click Demo Shop ("Shreeji Textiles"): seeds store, staff PINs, sample Customer & Supplier Khata, and WhatsApp Logs
     */
    @PostMapping("/demo")
    @Transactional
    public ResponseEntity<?> launchDemoShop() {
        StoreProfile demoStore = storeRepository.findByNameIgnoreCase("Shreeji Textiles")
                .orElseGet(StoreProfile::new);

        demoStore.setName("Shreeji Textiles");
        demoStore.setOwnerName("Rameshbhai Desai");
        demoStore.setBranch("Ring Road Main, Surat");
        demoStore.setCity("Surat");
        demoStore.setTagline("Wholesale & Retail Sarees, Suiting & Shirting");
        demoStore.setGstin("24AAACS4829L1Z7");
        demoStore.setPhone("9825099887");
        demoStore.setEmail("billing@shreejitextiles.in");
        demoStore.setAddress("Shop 14, Millennium Textile Market, Ring Road, Surat");
        demoStore.setStateCode("24");
        demoStore.setStateName("Gujarat");
        demoStore.setPincode("395002");
        demoStore.setUpiId("shreejitextiles@ybl");
        demoStore.setOwnerPin("1234");
        demoStore.setOpeningCash(BigDecimal.valueOf(15000.00));
        demoStore.setThermalFooter("Thank you for shopping at Shreeji Textiles!");
        StoreProfile savedStore = storeRepository.save(demoStore);

        Long sid = savedStore.getId();

        User owner = ensureDemoUser("ramesh_owner", "Rameshbhai Desai", "9825099887", "ROLE_OWNER", "1234", sid);
        User manager = ensureDemoUser("pooja_mgr", "Pooja Mehta", "9825144556", "ROLE_MANAGER", "2222", sid);
        User cashier = ensureDemoUser("karan_pos", "Karan Joshi", "9724011220", "ROLE_CASHIER", "1111", sid);

        // Seed demo Khata customers if none exist for this store
        boolean hasDemoCust = customerRepository.findAll().stream().anyMatch(c -> sid.equals(c.getStoreId()));
        if (!hasDemoCust) {
            seedDemoCustomer("Maheshwari Saree Emporium", "9825011223", "Surat", "Wholesale Credit",
                    BigDecimal.valueOf(75000), BigDecimal.valueOf(18500), LocalDate.now().minusDays(9),
                    "Banarasi & Bridal Saree credit lot #42", sid);
            seedDemoCustomer("Kiran Garments & Tailors", "9898456123", "Navsari", "Khata Regular",
                    BigDecimal.valueOf(30000), BigDecimal.valueOf(6450), LocalDate.now().minusDays(4),
                    "Raymond suiting cut-piece balance", sid);
            seedDemoCustomer("Priya Boutique Studio", "9724088990", "Surat", "VIP Boutique",
                    BigDecimal.valueOf(50000), BigDecimal.valueOf(12200), LocalDate.now().plusDays(5),
                    "Festive Kurtis & Dress Material", sid);
            seedDemoCustomer("Nileshbhai Patel", "9979033445", "Surat", "Retail Regular",
                    BigDecimal.valueOf(20000), BigDecimal.ZERO, null,
                    "All bills settled via UPI", sid);
        }

        // Seed demo Khata suppliers if none exist for this store
        boolean hasDemoSupp = supplierRepository.findAll().stream().anyMatch(s -> sid.equals(s.getStoreId()));
        if (!hasDemoSupp) {
            seedDemoSupplier("Laxmi Silk & Mill Agency", "9825177889", "Surat", "24AAACL1234K1Z5",
                    BigDecimal.valueOf(200000), BigDecimal.valueOf(42500), LocalDate.now().minusDays(6),
                    "Silk & Organza Mill Lot Invoice #LM-908", sid);
            seedDemoSupplier("Arvind Shirting Distributors", "9879511442", "Ahmedabad", "24AABCA5544M1Z2",
                    BigDecimal.valueOf(150000), BigDecimal.valueOf(24800), LocalDate.now().plusDays(10),
                    "100% Cotton Shirting Rolls", sid);
            seedDemoSupplier("Jetpur Cotton Prints Co.", "9426299001", "Jetpur", "24AAACJ7890P1Z1",
                    BigDecimal.valueOf(100000), BigDecimal.ZERO, null,
                    "Settled in full", sid);
        }

        // Seed initial communication logs if empty for this store
        if (communicationLogRepository.findTop100ByStoreIdOrderByCreatedAtDesc(sid).isEmpty()) {
            seedDemoCommLog(sid, "Maheshwari Saree Emporium", "9825011223", "CUSTOMER", BigDecimal.valueOf(18500),
                    "URGENT REMINDER - Shreeji Textiles: Khata balance ₹18,500 is overdue. Pay via UPI: shreejitextiles@ybl",
                    "WhatsApp Alert Center", "READ");
            seedDemoCommLog(sid, "Laxmi Silk & Mill Agency", "9825177889", "SUPPLIER", BigDecimal.valueOf(42500),
                    "Update from Shreeji Textiles: Recorded payable ₹42,500 will be settled shortly.",
                    "Khata Ledger", "DELIVERED");
        }

        recordAudit(owner.getUsername(), "OWNER", "DEMO_SHOP_LAUNCHED",
                "Launched Shreeji Textiles Demo Shop");

        String token = "jwt-demo-shreeji-" + System.currentTimeMillis();
        return ResponseEntity.ok(Map.of(
                "store", savedStore,
                "owner", toSafeUserMap(owner, savedStore.getBranch()),
                "users", List.of(
                        toSafeUserMap(owner, savedStore.getBranch()),
                        toSafeUserMap(manager, savedStore.getBranch()),
                        toSafeUserMap(cashier, savedStore.getBranch())
                ),
                "token", token
        ));
    }

    private User ensureDemoUser(String username, String fullName, String mobile, String role, String pin, Long storeId) {
        User u = userRepository.findByUsername(username).orElseGet(User::new);
        u.setUsername(username);
        u.setFullName(fullName);
        u.setMobile(mobile);
        u.setEmail(username + "@shreejitextiles.in");
        u.setPassword(passwordEncoder.encode(pin));
        u.setPinHash(passwordEncoder.encode(pin));
        u.setRoles(Set.of(role));
        u.setStoreId(storeId);
        u.setBranchId(storeId);
        u.setActive(true);
        return userRepository.save(u);
    }

    private void seedDemoCustomer(String name, String phone, String city, String group,
                                  BigDecimal creditLimit, BigDecimal balance, LocalDate dueDate,
                                  String notes, Long storeId) {
        Customer c = new Customer();
        c.setName(name);
        c.setPhone(phone);
        c.setCity(city);
        c.setAddress(city + " Textile Market");
        c.setCustomerGroup(group);
        c.setCreditLimit(creditLimit);
        c.setOutstandingBalance(balance);
        c.setDueDate(dueDate);
        c.setNotes(notes);
        c.setStoreId(storeId);
        Customer saved = customerRepository.save(c);

        if (balance.compareTo(BigDecimal.ZERO) > 0) {
            CustomerLedger entry = new CustomerLedger();
            entry.setCustomerId(saved.getId());
            entry.setInvoiceNo("OPENING-BAL");
            entry.setTransactionType("SALE");
            entry.setDebit(balance);
            entry.setCredit(BigDecimal.ZERO);
            entry.setBalance(balance);
            entry.setPaymentMode("CREDIT");
            entry.setRemarks(notes);
            customerLedgerRepository.save(entry);
        }
    }

    private void seedDemoSupplier(String name, String phone, String city, String gstin,
                                  BigDecimal creditLimit, BigDecimal balance, LocalDate dueDate,
                                  String notes, Long storeId) {
        Supplier s = new Supplier();
        s.setName(name);
        s.setPhone(phone);
        s.setCity(city);
        s.setAddress(city + " Market");
        s.setGstin(gstin);
        s.setContactPerson(name);
        s.setCreditLimit(creditLimit);
        s.setOutstandingPayable(balance);
        s.setDueDate(dueDate);
        s.setNotes(notes);
        s.setPaymentTerms("Net 30 Days");
        s.setStoreId(storeId);
        s.setActive(true);
        Supplier saved = supplierRepository.save(s);

        if (balance.compareTo(BigDecimal.ZERO) > 0) {
            SupplierLedger entry = new SupplierLedger();
            entry.setSupplierId(saved.getId());
            entry.setInvoiceNo("OPENING-BAL");
            entry.setTransactionType("PURCHASE_CREDIT");
            entry.setDebit(BigDecimal.ZERO);
            entry.setCredit(balance);
            entry.setBalance(balance);
            entry.setPaymentMode("CREDIT");
            entry.setRemarks(notes);
            supplierLedgerRepository.save(entry);
        }
    }

    private void seedDemoCommLog(Long storeId, String recipientName, String phone, String partyType,
                                 BigDecimal amount, String preview, String source, String status) {
        CommunicationLog log = new CommunicationLog();
        log.setStoreId(storeId);
        log.setRecipientName(recipientName);
        log.setPhone(phone);
        log.setPartyType(partyType);
        log.setAmountReminded(amount);
        log.setMessagePreview(preview);
        log.setSource(source);
        log.setStatus(status);
        communicationLogRepository.save(log);
    }

    private Map<String, Object> toSafeUserMap(User u, String branchName) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", u.getId());
        m.put("username", u.getUsername());
        m.put("fullName", u.getFullName() != null ? u.getFullName() : u.getUsername());
        m.put("mobile", u.getMobile() != null ? u.getMobile() : "");
        m.put("email", u.getEmail() != null ? u.getEmail() : "");
        String role = (u.getRoles() != null && !u.getRoles().isEmpty())
                ? u.getRoles().iterator().next().replace("ROLE_", "")
                : "CASHIER";
        m.put("role", role);
        m.put("storeId", u.getStoreId() != null ? u.getStoreId() : 1L);
        m.put("branchId", u.getBranchId() != null ? u.getBranchId() : 1L);
        m.put("branchName", branchName != null ? branchName : "Main Branch");
        m.put("active", u.getActive() != null ? u.getActive() : true);
        return m;
    }

    private void recordAudit(String username, String role, String action, String reason) {
        AuditLog log = new AuditLog();
        log.setUsername(username);
        log.setRole(role);
        log.setAction(action);
        log.setModule("SETTINGS");
        log.setReason(reason);
        log.setAuthMethod("STORE_API");
        log.setTimestamp(LocalDateTime.now());
        auditLogRepository.save(log);
    }
}
