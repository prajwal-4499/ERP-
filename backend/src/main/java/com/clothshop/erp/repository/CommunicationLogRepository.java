package com.clothshop.erp.repository;

import com.clothshop.erp.model.CommunicationLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CommunicationLogRepository extends JpaRepository<CommunicationLog, Long> {
    List<CommunicationLog> findTop100ByOrderByCreatedAtDesc();
    List<CommunicationLog> findTop100ByStoreIdOrderByCreatedAtDesc(Long storeId);
}
