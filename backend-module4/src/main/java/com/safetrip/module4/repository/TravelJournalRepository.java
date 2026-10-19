package com.safetrip.module4.repository;

import com.safetrip.module4.entity.TravelJournal;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TravelJournalRepository extends JpaRepository<TravelJournal, String> {
    List<TravelJournal> findByUserIdOrderByCreatedAtDesc(String userId);
    Optional<TravelJournal> findByIdAndUserId(String id, String userId);
    List<TravelJournal> findByUserIdAndStatus(String userId, String status);
}
