package com.safetrip.module4.controller;

import com.safetrip.module4.entity.Activity;
import com.safetrip.module4.service.ActivityService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/module4/activities")
public class ActivityController {

    private final ActivityService activityService;

    public ActivityController(ActivityService activityService) {
        this.activityService = activityService;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getAllActivities() {
        List<Activity> activities = activityService.getAllActivities();
        return ResponseEntity.ok(Map.of(
                "success", true,
                "activities", activities,
                "count", activities.size()
        ));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getActivity(@PathVariable String id) {
        Activity activity = activityService.getActivity(id);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "activity", activity
        ));
    }

    @GetMapping("/category/{category}")
    public ResponseEntity<Map<String, Object>> getByCategory(@PathVariable String category) {
        List<Activity> activities = activityService.getByCategory(category);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "activities", activities,
                "count", activities.size()
        ));
    }

    @GetMapping("/search")
    public ResponseEntity<Map<String, Object>> search(@RequestParam String q) {
        List<Activity> activities = activityService.search(q);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "activities", activities,
                "count", activities.size()
        ));
    }

    @GetMapping("/location")
    public ResponseEntity<Map<String, Object>> getByLocation(@RequestParam String loc) {
        List<Activity> activities = activityService.getByLocation(loc);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "activities", activities,
                "count", activities.size()
        ));
    }
}
