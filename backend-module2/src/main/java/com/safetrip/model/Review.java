package com.safetrip.model;

import javax.persistence.*;
import java.io.Serializable;
import java.time.LocalDateTime;

@Entity
@Table(name = "reviews")
public class Review implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long placeId;

    @Column(nullable = false)
    private String authorName;

    @Column(nullable = false)
    private Double rating;

    @Column(nullable = false)
    private String safetyLevel; // 'tres_sur', 'modere', 'vigilance_nuit'

    private LocalDateTime visitDate;

    @Column(length = 2000)
    private String comment;

    private Boolean recommends = true;

    private LocalDateTime createdAt;

    public Review() {
        this.createdAt = LocalDateTime.now();
        this.visitDate = LocalDateTime.now();
    }

    public Review(Long id, Long placeId, String authorName, Double rating, String safetyLevel,
                  LocalDateTime visitDate, String comment, Boolean recommends, LocalDateTime createdAt) {
        this.id = id;
        this.placeId = placeId;
        this.authorName = authorName;
        this.rating = rating;
        this.safetyLevel = safetyLevel;
        this.visitDate = visitDate != null ? visitDate : LocalDateTime.now();
        this.comment = comment;
        this.recommends = recommends != null ? recommends : true;
        this.createdAt = createdAt != null ? createdAt : LocalDateTime.now();
    }

    @PrePersist
    public void prePersist() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.visitDate == null) {
            this.visitDate = LocalDateTime.now();
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getPlaceId() {
        return placeId;
    }

    public void setPlaceId(Long placeId) {
        this.placeId = placeId;
    }

    public String getAuthorName() {
        return authorName;
    }

    public void setAuthorName(String authorName) {
        this.authorName = authorName;
    }

    public Double getRating() {
        return rating;
    }

    public void setRating(Double rating) {
        this.rating = rating;
    }

    public String getSafetyLevel() {
        return safetyLevel;
    }

    public void setSafetyLevel(String safetyLevel) {
        this.safetyLevel = safetyLevel;
    }

    public LocalDateTime getVisitDate() {
        return visitDate;
    }

    public void setVisitDate(LocalDateTime visitDate) {
        this.visitDate = visitDate;
    }

    public String getComment() {
        return comment;
    }

    public void setComment(String comment) {
        this.comment = comment;
    }

    public Boolean getRecommends() {
        return recommends;
    }

    public void setRecommends(Boolean recommends) {
        this.recommends = recommends;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
