package com.safetrip.module4.repository;

import com.safetrip.module4.entity.Memory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MemoryRepository extends JpaRepository<Memory, String> {
    List<Memory> findByJournalIdOrderByDateDesc(String journalId);
    List<Memory> findByUserIdOrderByCreatedAtDesc(String userId);
    Optional<Memory> findByIdAndUserId(String id, String userId);
}
