package com.safetrip.module4.service;

import com.safetrip.module4.entity.Activity;
import com.safetrip.module4.repository.ActivityRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
public class ActivityService {

    private final ActivityRepository repository;

    public ActivityService(ActivityRepository repository) {
        this.repository = repository;
    }

    public List<Activity> getAllActivities() {
        return repository.findAll();
    }

    public Activity getActivity(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Activité non trouvée"));
    }

    public List<Activity> getByCategory(String category) {
        return repository.findByCategory(category);
    }

    public List<Activity> search(String query) {
        return repository.searchByNameOrDescription(query);
    }

    public List<Activity> getByLocation(String location) {
        return repository.findByLocationContainingIgnoreCase(location);
    }

    public Activity createActivity(Activity activity) {
        activity.setId(UUID.randomUUID().toString());
        return repository.save(activity);
    }
}
