package com.homecare.model;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Modèle représentant un avis d'évaluation client sur une réservation terminée.
 */
public class Review {
    private UUID id;
    private UUID bookingId;
    private UUID clientId;
    private UUID providerId;
    private Integer rating;               // Note globale (1 à 5)
    private Integer punctualityRating;   // Ponctualité (1 à 5)
    private Integer qualityRating;       // Qualité du travail (1 à 5)
    private Integer friendlinessRating;  // Amabilité & conseil (1 à 5)
    private String comment;              // Commentaire détaillé (max 600 caractères)
    private Boolean recommend;           // Recommandation (true = oui, false = non)
    private String serviceCategory;
    private String authorName;
    private List<String> photos = new ArrayList<>();
    private OffsetDateTime createdAt;

    public Review() {}

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public UUID getBookingId() { return bookingId; }
    public void setBookingId(UUID bookingId) { this.bookingId = bookingId; }

    public UUID getClientId() { return clientId; }
    public void setClientId(UUID clientId) { this.clientId = clientId; }

    public UUID getProviderId() { return providerId; }
    public void setProviderId(UUID providerId) { this.providerId = providerId; }

    public Integer getRating() { return rating; }
    public void setRating(Integer rating) { this.rating = rating; }

    public Integer getPunctualityRating() { return punctualityRating; }
    public void setPunctualityRating(Integer punctualityRating) { this.punctualityRating = punctualityRating; }

    public Integer getQualityRating() { return qualityRating; }
    public void setQualityRating(Integer qualityRating) { this.qualityRating = qualityRating; }

    public Integer getFriendlinessRating() { return friendlinessRating; }
    public void setFriendlinessRating(Integer friendlinessRating) { this.friendlinessRating = friendlinessRating; }

    public String getComment() { return comment; }
    public void setComment(String comment) { this.comment = comment; }

    public Boolean getRecommend() { return recommend; }
    public void setRecommend(Boolean recommend) { this.recommend = recommend; }

    public String getServiceCategory() { return serviceCategory; }
    public void setServiceCategory(String serviceCategory) { this.serviceCategory = serviceCategory; }

    public String getAuthorName() { return authorName; }
    public void setAuthorName(String authorName) { this.authorName = authorName; }

    public List<String> getPhotos() { return photos; }
    public void setPhotos(List<String> photos) { this.photos = photos != null ? photos : new ArrayList<>(); }

    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }
}
