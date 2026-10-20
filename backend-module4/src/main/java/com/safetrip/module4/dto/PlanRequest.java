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
public class PlanRequest {

    /**
     * IDs of activities selected by user to include in day planning.
     */
    @Builder.Default
    private List<String> activityIds = new ArrayList<>();

    /**
     * Day start time in HH:mm format, e.g. "09:00". Defaults to "09:00".
     */
    @Builder.Default
    private String startTime = "09:00";

    /**
     * Optional day end time in HH:mm format, e.g. "18:00".
     */
    private String endTime;

    /**
     * Name of the departure location, e.g. "Hôtel", "Aéroport", "Centre-ville".
     */
    @Builder.Default
    private String startLocationName = "Hôtel";

    /**
     * Departure latitude (e.g. hotel GPS). If null, defaults to city center or first activity.
     */
    private Double startLatitude;

    /**
     * Departure longitude.
     */
    private Double startLongitude;

    /**
     * Transport mode: "car" (default, ~30km/h), "walk" (~4.5km/h), "transit" (~20km/h).
     */
    @Builder.Default
    private String transportMode = "car";
}
