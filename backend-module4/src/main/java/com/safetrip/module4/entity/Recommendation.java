package com.safetrip.module4.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "recommendations")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Recommendation {

    @Id
    private String id;

    @Column(name = "user_id", nullable = false)
    private String userId;

    @Column(name = "activity_id", nullable = false)
    private String activityId;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "activity_id", insertable = false, updatable = false)
    private Activity activity;

    @Builder.Default
    private Double score = 0.0;

    @Column(columnDefinition = "TEXT")
    private String reason;

    @Column(name = "context_type")
    @Builder.Default
    private String contextType = "preference";

    @Column(name = "is_seen")
    @Builder.Default
    private Integer isSeen = 0;

    @Column(name = "created_at")
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}
