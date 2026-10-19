package com.safetrip.module4.repository;

import com.safetrip.module4.entity.Evaluation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EvaluationRepository extends JpaRepository<Evaluation, String> {
    List<Evaluation> findByUserIdOrderByCreatedAtDesc(String userId);
    List<Evaluation> findByActivityIdOrderByCreatedAtDesc(String activityId);
    Optional<Evaluation> findByUserIdAndActivityId(String userId, String activityId);
    Optional<Evaluation> findByIdAndUserId(String id, String userId);

    @Query("SELECT AVG(e.rating) FROM Evaluation e WHERE e.activityId = :activityId")
    Double getAverageRatingByActivityId(String activityId);

    @Query("SELECT COUNT(e) FROM Evaluation e WHERE e.activityId = :activityId")
    Long countByActivityId(String activityId);
}
