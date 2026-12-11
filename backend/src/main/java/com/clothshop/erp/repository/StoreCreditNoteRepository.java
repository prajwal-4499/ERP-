package com.clothshop.erp.repository;

import com.clothshop.erp.model.StoreCreditNote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StoreCreditNoteRepository extends JpaRepository<StoreCreditNote, Long> {
    Optional<StoreCreditNote> findByNoteNumberIgnoreCase(String noteNumber);
    List<StoreCreditNote> findByStatusOrderByCreatedAtDesc(String status);
}
