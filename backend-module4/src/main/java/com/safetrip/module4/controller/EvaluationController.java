package com.safetrip.module4.controller;

import com.safetrip.module4.entity.Evaluation;
import com.safetrip.module4.service.EvaluationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/module4/evaluations")
public class EvaluationController {

    private final EvaluationService evaluationService;

    public EvaluationController(EvaluationService evaluationService) {
        this.evaluationService = evaluationService;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getUserEvaluations(Authentication auth) {
        String userId = auth.getPrincipal().toString();
        List<Evaluation> evaluations = evaluationService.getUserEvaluations(userId);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "evaluations", evaluations,
                "count", evaluations.size()
        ));
    }

    @GetMapping("/activity/{activityId}")
    public ResponseEntity<Map<String, Object>> getActivityEvaluations(
            @PathVariable String activityId) {
        List<Evaluation> evaluations = evaluationService.getActivityEvaluations(activityId);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "evaluations", evaluations,
                "count", evaluations.size()
        ));
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> createEvaluation(
            Authentication auth,
            @RequestBody Evaluation evaluation) {
        String userId = auth.getPrincipal().toString();
        Evaluation created = evaluationService.createEvaluation(userId, evaluation);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Évaluation créée",
                "evaluation", created
        ));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Map<String, Object>> updateEvaluation(
            Authentication auth,
            @PathVariable String id,
            @RequestBody Evaluation evaluation) {
        String userId = auth.getPrincipal().toString();
        Evaluation updated = evaluationService.updateEvaluation(id, userId, evaluation);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Évaluation mise à jour",
                "evaluation", updated
        ));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> deleteEvaluation(
            Authentication auth,
            @PathVariable String id) {
        String userId = auth.getPrincipal().toString();
        evaluationService.deleteEvaluation(id, userId);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Évaluation supprimée"
        ));
    }
}
