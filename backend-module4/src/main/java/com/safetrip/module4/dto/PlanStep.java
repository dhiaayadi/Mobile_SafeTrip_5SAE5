package com.safetrip.module4.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlanStep {

    private int stepNumber;

    /**
     * Start time of this step, e.g. "09:00".
     */
    private String startTime;

    /**
     * End time of this step, e.g. "09:20".
     */
    private String endTime;

    /**
     * Step type: "departure", "travel", "activity", "meal", "return".
     */
    private String type;

    /**
     * Step title, e.g. "Départ Hôtel", "Déplacement vers Musée", "Musée du Bardo".
     */
    private String title;

    private String description;

    /**
     * Linked activity ID if this step corresponds to an Activity.
     */
    private String activityId;

    private String category;

    private String location;

    private String imageUrl;

    /**
     * Distance in kilometers from previous step location.
     */
    private Double distanceKm;

    /**
     * Estimated duration in minutes.
     */
    private Integer durationMinutes;

    /**
     * Latitude of this step location.
     */
    private Double latitude;

    /**
     * Longitude of this step location.
     */
    private Double longitude;

    /**
     * Any schedule warning or note, e.g. "Ferme à 17:00", "Heure de pointe".
     */
    private String warning;

    /**
     * Opening time of the place, e.g. "09:00".
     */
    private String openingTime;

    /**
     * Closing time of the place, e.g. "17:00".
     */
    private String closingTime;
}
