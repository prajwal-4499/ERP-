package com.clothshop.erp.controller;

import com.clothshop.erp.model.CommunicationLog;
import com.clothshop.erp.repository.CommunicationLogRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/communications")
@CrossOrigin(origins = "*")
public class CommunicationController {

    private final CommunicationLogRepository logRepository;

    public CommunicationController(CommunicationLogRepository logRepository) {
        this.logRepository = logRepository;
    }

    @GetMapping("/logs")
    public List<CommunicationLog> getLogs(@RequestParam(required = false) Long storeId) {
        if (storeId != null) {
            return logRepository.findTop100ByStoreIdOrderByCreatedAtDesc(storeId);
        }
        return logRepository.findTop100ByOrderByCreatedAtDesc();
    }

    @PostMapping("/logs")
    @Transactional
    public ResponseEntity<CommunicationLog> addLog(@RequestBody Map<String, Object> payload) {
        CommunicationLog log = buildLogFromPayload(payload);
        return ResponseEntity.ok(logRepository.save(log));
    }

    @PostMapping("/logs/bulk")
    @Transactional
    public ResponseEntity<List<CommunicationLog>> addBulkLogs(@RequestBody List<Map<String, Object>> payloads) {
        List<CommunicationLog> saved = new ArrayList<>();
        for (Map<String, Object> payload : payloads) {
            saved.add(logRepository.save(buildLogFromPayload(payload)));
        }
        return ResponseEntity.ok(saved);
    }

    private CommunicationLog buildLogFromPayload(Map<String, Object> payload) {
        CommunicationLog log = new CommunicationLog();
        if (payload.get("storeId") != null) {
            log.setStoreId(Long.valueOf(payload.get("storeId").toString()));
        }
        log.setRecipientName(Objects.toString(payload.get("recipientName"), "Customer"));
        log.setPhone(Objects.toString(payload.get("phone"), ""));
        log.setPartyType(Objects.toString(payload.get("partyType"), "CUSTOMER").toUpperCase());
        if (payload.get("amountReminded") != null) {
            log.setAmountReminded(new BigDecimal(payload.get("amountReminded").toString()));
        }
        log.setMessagePreview(Objects.toString(payload.get("messagePreview"), ""));
        log.setSource(Objects.toString(payload.get("source"), "WhatsApp Alert Center"));
        log.setStatus(Objects.toString(payload.get("status"), "SENT").toUpperCase());
        log.setCreatedAt(LocalDateTime.now());
        return log;
    }
}
