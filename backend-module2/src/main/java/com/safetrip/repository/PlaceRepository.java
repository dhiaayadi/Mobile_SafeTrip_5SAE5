package com.safetrip.repository;

import com.safetrip.model.Place;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PlaceRepository extends JpaRepository<Place, Long> {

    List<Place> findByTypeIgnoreCase(String type);

    @Query("SELECT p FROM Place p WHERE " +
           "(:type IS NULL OR LOWER(p.type) = LOWER(:type)) AND " +
           "(:query IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', :query, '%')) " +
           "OR LOWER(p.address) LIKE LOWER(CONCAT('%', :query, '%')) " +
           "OR LOWER(p.description) LIKE LOWER(CONCAT('%', :query, '%')))")
    List<Place> searchPlaces(@Param("type") String type, @Param("query") String query);
}
