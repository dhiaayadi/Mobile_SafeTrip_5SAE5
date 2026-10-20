package com.safetrip.module4.controller;

import com.safetrip.module4.dto.DayPlanResponse;
import com.safetrip.module4.dto.PlanRequest;
import com.safetrip.module4.service.ItineraryPlannerService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/module4/itinerary")
public class ItineraryPlannerController {

    private final ItineraryPlannerService itineraryPlannerService;

    public ItineraryPlannerController(ItineraryPlannerService itineraryPlannerService) {
        this.itineraryPlannerService = itineraryPlannerService;
    }

    @PostMapping("/plan")
    public ResponseEntity<DayPlanResponse> generateDayPlan(
            Authentication auth,
            @RequestBody PlanRequest request) {
        DayPlanResponse plan = itineraryPlannerService.generatePlan(request);
        return ResponseEntity.ok(plan);
    }
}
