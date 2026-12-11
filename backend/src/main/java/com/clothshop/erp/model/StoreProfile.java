package com.clothshop.erp.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "store_profiles")
public class StoreProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(length = 100)
    private String ownerName;

    @Column(length = 120)
    private String branch;

    @Column(length = 100)
    private String city;

    @Column(length = 200)
    private String tagline;

    @Column(length = 30)
    private String gstin;

    @Column(length = 20)
    private String phone;

    @Column(length = 100)
    private String email;

    @Column(columnDefinition = "TEXT")
    private String address;

    @Column(length = 5)
    private String stateCode = "27";

    @Column(length = 60)
    private String stateName = "Maharashtra";

    @Column(length = 12)
    private String pincode;

    @Column(length = 100)
    private String upiId;

    @Column(length = 10)
    private String ownerPin = "1234";

    @Column(precision = 12, scale = 2)
    private BigDecimal openingCash = BigDecimal.valueOf(5000.00);

    @Column(columnDefinition = "TEXT")
    private String thermalFooter;

    private LocalDateTime createdAt = LocalDateTime.now();

    public StoreProfile() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getOwnerName() { return ownerName; }
    public void setOwnerName(String ownerName) { this.ownerName = ownerName; }

    public String getBranch() { return branch; }
    public void setBranch(String branch) { this.branch = branch; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getTagline() { return tagline; }
    public void setTagline(String tagline) { this.tagline = tagline; }

    public String getGstin() { return gstin; }
    public void setGstin(String gstin) { this.gstin = gstin; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getStateCode() { return stateCode; }
    public void setStateCode(String stateCode) { this.stateCode = stateCode; }

    public String getStateName() { return stateName; }
    public void setStateName(String stateName) { this.stateName = stateName; }

    public String getPincode() { return pincode; }
    public void setPincode(String pincode) { this.pincode = pincode; }

    public String getUpiId() { return upiId; }
    public void setUpiId(String upiId) { this.upiId = upiId; }

    public String getOwnerPin() { return ownerPin; }
    public void setOwnerPin(String ownerPin) { this.ownerPin = ownerPin; }

    public BigDecimal getOpeningCash() { return openingCash; }
    public void setOpeningCash(BigDecimal openingCash) { this.openingCash = openingCash; }

    public String getThermalFooter() { return thermalFooter; }
    public void setThermalFooter(String thermalFooter) { this.thermalFooter = thermalFooter; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
