package com.safetrip.module4.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "user_preferences")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class UserPreference {

    @Id
    private String id;

    @Column(name = "user_id", nullable = false, unique = true)
    private String userId;

    @Column(name = "travel_style")
    @Builder.Default
    private String travelStyle = "cultural";

    @Column(name = "budget_range")
    @Builder.Default
    private String budgetRange = "medium";

    @Column(name = "preferred_climate")
    @Builder.Default
    private String preferredClimate = "temperate";

    @Column(name = "dietary_restrictions")
    @Builder.Default
    private String dietaryRestrictions = "[]";

    @Column(name = "interests")
    @Builder.Default
    private String interests = "[]";

    @Column(name = "preferred_languages")
    @Builder.Default
    private String preferredLanguages = "[]";

    @Column(name = "accessibility_needs")
    @Builder.Default
    private Integer accessibilityNeeds = 0;

    @Column(name = "created_at")
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
