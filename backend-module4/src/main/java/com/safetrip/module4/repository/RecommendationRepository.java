package com.safetrip.module4.repository;

import com.safetrip.module4.entity.Recommendation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RecommendationRepository extends JpaRepository<Recommendation, String> {
    List<Recommendation> findByUserIdOrderByScoreDesc(String userId);
    List<Recommendation> findByUserIdAndIsSeen(String userId, Integer isSeen);
    void deleteByUserId(String userId);
}
