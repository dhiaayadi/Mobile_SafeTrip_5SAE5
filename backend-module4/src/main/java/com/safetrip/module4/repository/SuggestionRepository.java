package com.safetrip.module4.repository;

import com.safetrip.module4.entity.Suggestion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface SuggestionRepository extends JpaRepository<Suggestion, String> {

    @Query("SELECT s FROM Suggestion s WHERE s.userId = :userId AND s.isDismissed = 0 AND (s.expiresAt IS NULL OR s.expiresAt > :now) ORDER BY s.createdAt DESC")
    List<Suggestion> findActiveSuggestions(String userId, LocalDateTime now);

    List<Suggestion> findByUserIdOrderByCreatedAtDesc(String userId);
}
