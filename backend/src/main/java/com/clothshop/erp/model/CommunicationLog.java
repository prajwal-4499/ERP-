package com.clothshop.erp.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "communication_logs")
public class CommunicationLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long storeId = 1L;

    @Column(nullable = false, length = 150)
    private String recipientName;

    @Column(nullable = false, length = 25)
    private String phone;

    @Column(nullable = false, length = 20)
    private String partyType = "CUSTOMER"; // CUSTOMER, SUPPLIER, SYSTEM

    @Column(precision = 12, scale = 2)
    private BigDecimal amountReminded;

    @Column(columnDefinition = "TEXT")
    private String messagePreview;

    @Column(nullable = false, length = 60)
    private String source = "WhatsApp Alert Center"; // WhatsApp Alert Center, Khata Ledger, POS, System

    @Column(nullable = false, length = 20)
    private String status = "SENT"; // SENT, DELIVERED, READ

    private LocalDateTime createdAt = LocalDateTime.now();

    public CommunicationLog() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getStoreId() { return storeId; }
    public void setStoreId(Long storeId) { this.storeId = storeId; }

    public String getRecipientName() { return recipientName; }
    public void setRecipientName(String recipientName) { this.recipientName = recipientName; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getPartyType() { return partyType; }
    public void setPartyType(String partyType) { this.partyType = partyType; }

    public BigDecimal getAmountReminded() { return amountReminded; }
    public void setAmountReminded(BigDecimal amountReminded) { this.amountReminded = amountReminded; }

    public String getMessagePreview() { return messagePreview; }
    public void setMessagePreview(String messagePreview) { this.messagePreview = messagePreview; }

    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
