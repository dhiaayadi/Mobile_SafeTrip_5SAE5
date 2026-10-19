package com.safetrip.module4.service;

import com.safetrip.module4.entity.Activity;
import com.safetrip.module4.entity.Evaluation;
import com.safetrip.module4.repository.ActivityRepository;
import com.safetrip.module4.repository.EvaluationRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
public class EvaluationService {

    private final EvaluationRepository evaluationRepository;
    private final ActivityRepository activityRepository;

    public EvaluationService(EvaluationRepository evaluationRepository,
                             ActivityRepository activityRepository) {
        this.evaluationRepository = evaluationRepository;
        this.activityRepository = activityRepository;
    }

    public List<Evaluation> getUserEvaluations(String userId) {
        return evaluationRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public List<Evaluation> getActivityEvaluations(String activityId) {
        return evaluationRepository.findByActivityIdOrderByCreatedAtDesc(activityId);
    }

    public Evaluation createEvaluation(String userId, Evaluation evaluation) {
        // Check if user already evaluated this activity
        if (evaluationRepository.findByUserIdAndActivityId(userId, evaluation.getActivityId()).isPresent()) {
            throw new RuntimeException("Vous avez déjà évalué cette activité. Utilisez PUT pour modifier.");
        }

        // Validate rating
        if (evaluation.getRating() < 1 || evaluation.getRating() > 5) {
            throw new RuntimeException("La note doit être entre 1 et 5");
        }

        evaluation.setId(UUID.randomUUID().toString());
        evaluation.setUserId(userId);
        Evaluation saved = evaluationRepository.save(evaluation);

        // Update activity stats
        updateActivityStats(evaluation.getActivityId());

        return saved;
    }

    public Evaluation updateEvaluation(String id, String userId, Evaluation updated) {
        Evaluation existing = evaluationRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new RuntimeException("Évaluation non trouvée"));

        if (updated.getRating() != null) {
            if (updated.getRating() < 1 || updated.getRating() > 5) {
                throw new RuntimeException("La note doit être entre 1 et 5");
            }
            existing.setRating(updated.getRating());
        }
        if (updated.getComment() != null) existing.setComment(updated.getComment());
        if (updated.getVisitedDate() != null) existing.setVisitedDate(updated.getVisitedDate());

        Evaluation saved = evaluationRepository.save(existing);

        // Update activity stats
        updateActivityStats(existing.getActivityId());

        return saved;
    }

    public void deleteEvaluation(String id, String userId) {
        Evaluation evaluation = evaluationRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new RuntimeException("Évaluation non trouvée"));
        String activityId = evaluation.getActivityId();
        evaluationRepository.delete(evaluation);

        // Update activity stats
        updateActivityStats(activityId);
    }

    private void updateActivityStats(String activityId) {
        Activity activity = activityRepository.findById(activityId).orElse(null);
        if (activity != null) {
            Double avgRating = evaluationRepository.getAverageRatingByActivityId(activityId);
            Long count = evaluationRepository.countByActivityId(activityId);

            activity.setAverageRating(avgRating != null ? avgRating : 0.0);
            activity.setTotalReviews(count != null ? count.intValue() : 0);
            activityRepository.save(activity);
        }
    }
}
