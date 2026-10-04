package com.safetrip.module4.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "memories")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Memory {

    @Id
    private String id;

    @Column(name = "user_id", nullable = false)
    private String userId;

    @Column(name = "journal_id", nullable = false)
    private String journalId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "journal_id", insertable = false, updatable = false)
    @JsonIgnore
    private TravelJournal journal;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "photo_url")
    private String photoUrl;

    private String location;

    private Double latitude;

    private Double longitude;

    @Builder.Default
    private String mood = "happy";

    private String date;

    @Column(name = "created_at")
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}
