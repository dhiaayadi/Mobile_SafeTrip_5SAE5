package com.safetrip.model;

import javax.persistence.*;
import java.io.Serializable;

@Entity
@Table(name = "places")
public class Place implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String type; // hotel, restaurant, pharmacie, hopital, commissariat, site_touristique, commerce

    @Column(nullable = false)
    private String address;

    @Column(nullable = false)
    private Double latitude;

    @Column(nullable = false)
    private Double longitude;

    @Transient
    private Double distance = 0.0; // calcule dynamiquement selon la position GPS demandee

    private Double rating = 5.0;

    private Integer reviewsCount = 0;

    private String phoneNumber;

    private String openingHours;

    @Column(length = 2000)
    private String description;

    private String imageUrl;

    private Boolean isOpen = true;

    public Place() {
    }

    public Place(Long id, String name, String type, String address, Double latitude, Double longitude,
                 Double distance, Double rating, Integer reviewsCount, String phoneNumber,
                 String openingHours, String description, String imageUrl, Boolean isOpen) {
        this.id = id;
        this.name = name;
        this.type = type;
        this.address = address;
        this.latitude = latitude;
        this.longitude = longitude;
        this.distance = distance;
        this.rating = rating;
        this.reviewsCount = reviewsCount != null ? reviewsCount : 0;
        this.phoneNumber = phoneNumber;
        this.openingHours = openingHours;
        this.description = description;
        this.imageUrl = imageUrl;
        this.isOpen = isOpen != null ? isOpen : true;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public Double getLatitude() {
        return latitude;
    }

    public void setLatitude(Double latitude) {
        this.latitude = latitude;
    }

    public Double getLongitude() {
        return longitude;
    }

    public void setLongitude(Double longitude) {
        this.longitude = longitude;
    }

    public Double getDistance() {
        return distance;
    }

    public void setDistance(Double distance) {
        this.distance = distance;
    }

    public Double getRating() {
        return rating;
    }

    public void setRating(Double rating) {
        this.rating = rating;
    }

    public Integer getReviewsCount() {
        return reviewsCount;
    }

    public void setReviewsCount(Integer reviewsCount) {
        this.reviewsCount = reviewsCount;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public String getOpeningHours() {
        return openingHours;
    }

    public void setOpeningHours(String openingHours) {
        this.openingHours = openingHours;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public Boolean getIsOpen() {
        return isOpen;
    }

    public void setIsOpen(Boolean isOpen) {
        this.isOpen = isOpen;
    }
}
