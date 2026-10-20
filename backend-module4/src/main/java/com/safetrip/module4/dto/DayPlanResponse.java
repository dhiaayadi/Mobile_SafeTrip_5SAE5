package com.safetrip.module4.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DayPlanResponse {

    private boolean success;

    private String message;

    private String dayStartTime;

    private String dayEndTime;

    private int totalActivitiesPlanned;

    private double totalDistanceKm;

    private int totalDurationMinutes;

    private int totalTravelMinutes;

    @Builder.Default
    private List<PlanStep> steps = new ArrayList<>();

    @Builder.Default
    private List<String> warnings = new ArrayList<>();

    @Builder.Default
    private List<String> excludedActivities = new ArrayList<>();
}
