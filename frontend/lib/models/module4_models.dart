/// Activity/Place model
class ActivityModel {
  final String id;
  final String name;
  final String description;
  final String category;
  final String? location;
  final double? latitude;
  final double? longitude;
  final String? imageUrl;
  final double averageRating;
  final int totalReviews;
  final List<String> tags;

  ActivityModel({
    required this.id,
    required this.name,
    required this.description,
    required this.category,
    this.location,
    this.latitude,
    this.longitude,
    this.imageUrl,
    this.averageRating = 0.0,
    this.totalReviews = 0,
    this.tags = const [],
  });

  factory ActivityModel.fromJson(Map<String, dynamic> json) {
    List<String> parseTags(dynamic raw) {
      if (raw is List) return raw.cast<String>();
      if (raw is String) {
        try {
          final parsed = raw.replaceAll("'", '"');
          return (parsed.startsWith('['))
              ? List<String>.from(
                  (parsed.substring(1, parsed.length - 1))
                      .split(',')
                      .map((e) => e.trim().replaceAll('"', ''))
                      .where((e) => e.isNotEmpty))
              : [];
        } catch (_) {
          return [];
        }
      }
      return [];
    }

    return ActivityModel(
      id: json['id'] ?? '',
      name: json['name'] ?? '',
      description: json['description'] ?? '',
      category: json['category'] ?? '',
      location: json['location'],
      latitude: json['latitude']?.toDouble(),
      longitude: json['longitude']?.toDouble(),
      imageUrl: json['imageUrl'],
      averageRating: (json['averageRating'] ?? 0).toDouble(),
      totalReviews: json['totalReviews'] ?? 0,
      tags: parseTags(json['tags']),
    );
  }
}

/// User Preference model
class UserPreferenceModel {
  String travelStyle;
  String budgetRange;
  String preferredClimate;
  String dietaryRestrictions;
  String interests;
  String preferredLanguages;
  int accessibilityNeeds;

  UserPreferenceModel({
    this.travelStyle = 'cultural',
    this.budgetRange = 'medium',
    this.preferredClimate = 'temperate',
    this.dietaryRestrictions = '[]',
    this.interests = '[]',
    this.preferredLanguages = '[]',
    this.accessibilityNeeds = 0,
  });

  factory UserPreferenceModel.fromJson(Map<String, dynamic> json) {
    return UserPreferenceModel(
      travelStyle: json['travelStyle'] ?? 'cultural',
      budgetRange: json['budgetRange'] ?? 'medium',
      preferredClimate: json['preferredClimate'] ?? 'temperate',
      dietaryRestrictions: json['dietaryRestrictions'] ?? '[]',
      interests: json['interests'] ?? '[]',
      preferredLanguages: json['preferredLanguages'] ?? '[]',
      accessibilityNeeds: json['accessibilityNeeds'] ?? 0,
    );
  }

  Map<String, dynamic> toJson() => {
        'travelStyle': travelStyle,
        'budgetRange': budgetRange,
        'preferredClimate': preferredClimate,
        'dietaryRestrictions': dietaryRestrictions,
        'interests': interests,
        'preferredLanguages': preferredLanguages,
        'accessibilityNeeds': accessibilityNeeds,
      };
}

/// Favorite model
class FavoriteModel {
  final String id;
  final String userId;
  final String activityId;
  final ActivityModel? activity;
  final String? notes;
  final String? createdAt;

  FavoriteModel({
    required this.id,
    required this.userId,
    required this.activityId,
    this.activity,
    this.notes,
    this.createdAt,
  });

  factory FavoriteModel.fromJson(Map<String, dynamic> json) {
    return FavoriteModel(
      id: json['id'] ?? '',
      userId: json['userId'] ?? '',
      activityId: json['activityId'] ?? '',
      activity: json['activity'] != null
          ? ActivityModel.fromJson(json['activity'])
          : null,
      notes: json['notes'],
      createdAt: json['createdAt']?.toString(),
    );
  }
}

/// Travel Journal model
class TravelJournalModel {
  final String id;
  final String userId;
  String title;
  String? destination;
  String? startDate;
  String? endDate;
  String status;
  String? notes;
  final String? createdAt;

  TravelJournalModel({
    required this.id,
    required this.userId,
    required this.title,
    this.destination,
    this.startDate,
    this.endDate,
    this.status = 'planning',
    this.notes,
    this.createdAt,
  });

  factory TravelJournalModel.fromJson(Map<String, dynamic> json) {
    return TravelJournalModel(
      id: json['id'] ?? '',
      userId: json['userId'] ?? '',
      title: json['title'] ?? '',
      destination: json['destination'],
      startDate: json['startDate'],
      endDate: json['endDate'],
      status: json['status'] ?? 'planning',
      notes: json['notes'],
      createdAt: json['createdAt']?.toString(),
    );
  }

  Map<String, dynamic> toJson() => {
        'title': title,
        'destination': destination,
        'startDate': startDate,
        'endDate': endDate,
        'status': status,
        'notes': notes,
      };
}

/// Memory (souvenir) model
class MemoryModel {
  final String id;
  final String userId;
  final String journalId;
  String title;
  String? description;
  String? photoUrl;
  String? location;
  double? latitude;
  double? longitude;
  String mood;
  String? date;

  MemoryModel({
    required this.id,
    required this.userId,
    required this.journalId,
    required this.title,
    this.description,
    this.photoUrl,
    this.location,
    this.latitude,
    this.longitude,
    this.mood = 'happy',
    this.date,
  });

  factory MemoryModel.fromJson(Map<String, dynamic> json) {
    return MemoryModel(
      id: json['id'] ?? '',
      userId: json['userId'] ?? '',
      journalId: json['journalId'] ?? '',
      title: json['title'] ?? '',
      description: json['description'],
      photoUrl: json['photoUrl'],
      location: json['location'],
      latitude: json['latitude']?.toDouble(),
      longitude: json['longitude']?.toDouble(),
      mood: json['mood'] ?? 'happy',
      date: json['date'],
    );
  }

  Map<String, dynamic> toJson() => {
        'title': title,
        'description': description,
        'photoUrl': photoUrl,
        'location': location,
        'latitude': latitude,
        'longitude': longitude,
        'mood': mood,
        'date': date,
      };
}

/// Evaluation model
class EvaluationModel {
  final String id;
  final String userId;
  final String activityId;
  final ActivityModel? activity;
  int rating;
  String? comment;
  String? visitedDate;
  final String? createdAt;

  EvaluationModel({
    required this.id,
    required this.userId,
    required this.activityId,
    this.activity,
    required this.rating,
    this.comment,
    this.visitedDate,
    this.createdAt,
  });

  factory EvaluationModel.fromJson(Map<String, dynamic> json) {
    return EvaluationModel(
      id: json['id'] ?? '',
      userId: json['userId'] ?? '',
      activityId: json['activityId'] ?? '',
      activity: json['activity'] != null
          ? ActivityModel.fromJson(json['activity'])
          : null,
      rating: json['rating'] ?? 0,
      comment: json['comment'],
      visitedDate: json['visitedDate'],
      createdAt: json['createdAt']?.toString(),
    );
  }

  Map<String, dynamic> toJson() => {
        'activityId': activityId,
        'rating': rating,
        'comment': comment,
        'visitedDate': visitedDate,
      };
}

/// Recommendation model
class RecommendationModel {
  final String id;
  final String userId;
  final String activityId;
  final ActivityModel? activity;
  final double score;
  final String? reason;
  final String contextType;
  final bool isSeen;

  RecommendationModel({
    required this.id,
    required this.userId,
    required this.activityId,
    this.activity,
    this.score = 0.0,
    this.reason,
    this.contextType = 'preference',
    this.isSeen = false,
  });

  factory RecommendationModel.fromJson(Map<String, dynamic> json) {
    return RecommendationModel(
      id: json['id'] ?? '',
      userId: json['userId'] ?? '',
      activityId: json['activityId'] ?? '',
      activity: json['activity'] != null
          ? ActivityModel.fromJson(json['activity'])
          : null,
      score: (json['score'] ?? 0).toDouble(),
      reason: json['reason'],
      contextType: json['contextType'] ?? 'preference',
      isSeen: json['isSeen'] == 1 || json['isSeen'] == true,
    );
  }
}

/// Suggestion model
class SuggestionModel {
  final String id;
  final String activityId;
  final ActivityModel? activity;
  final String triggerType;
  final String? message;
  final bool isDismissed;

  SuggestionModel({
    required this.id,
    required this.activityId,
    this.activity,
    required this.triggerType,
    this.message,
    this.isDismissed = false,
  });

  String get title => (activity?.name != null && activity!.name.isNotEmpty)
      ? activity!.name
      : (triggerType.isNotEmpty
          ? '${triggerType[0].toUpperCase()}${triggerType.substring(1)} Suggestion'
          : 'Smart Suggestion');

  factory SuggestionModel.fromJson(Map<String, dynamic> json) {
    return SuggestionModel(
      id: json['id'] ?? '',
      activityId: json['activityId'] ?? '',
      activity: json['activity'] != null
          ? ActivityModel.fromJson(json['activity'])
          : null,
      triggerType: json['triggerType'] ?? '',
      message: json['message'],
      isDismissed: json['isDismissed'] == 1 || json['isDismissed'] == true,
    );
  }
}

/// Day planning step model
class PlanStepModel {
  final int stepNumber;
  final String startTime;
  final String endTime;
  final String type; // departure, travel, activity, meal, return
  final String title;
  final String? description;
  final String? activityId;
  final String? category;
  final String? location;
  final String? imageUrl;
  final double distanceKm;
  final int durationMinutes;
  final double? latitude;
  final double? longitude;
  final String? warning;
  final String? openingTime;
  final String? closingTime;

  PlanStepModel({
    required this.stepNumber,
    required this.startTime,
    required this.endTime,
    required this.type,
    required this.title,
    this.description,
    this.activityId,
    this.category,
    this.location,
    this.imageUrl,
    this.distanceKm = 0.0,
    this.durationMinutes = 0,
    this.latitude,
    this.longitude,
    this.warning,
    this.openingTime,
    this.closingTime,
  });

  factory PlanStepModel.fromJson(Map<String, dynamic> json) {
    return PlanStepModel(
      stepNumber: json['stepNumber'] ?? 0,
      startTime: json['startTime'] ?? '',
      endTime: json['endTime'] ?? '',
      type: json['type'] ?? 'activity',
      title: json['title'] ?? '',
      description: json['description'],
      activityId: json['activityId'],
      category: json['category'],
      location: json['location'],
      imageUrl: json['imageUrl'],
      distanceKm: (json['distanceKm'] ?? 0).toDouble(),
      durationMinutes: json['durationMinutes'] ?? 0,
      latitude: json['latitude']?.toDouble(),
      longitude: json['longitude']?.toDouble(),
      warning: json['warning'],
      openingTime: json['openingTime'],
      closingTime: json['closingTime'],
    );
  }
}

/// Full Day Plan response model
class DayPlanModel {
  final bool success;
  final String message;
  final String dayStartTime;
  final String dayEndTime;
  final int totalActivitiesPlanned;
  final double totalDistanceKm;
  final int totalDurationMinutes;
  final int totalTravelMinutes;
  final List<PlanStepModel> steps;
  final List<String> warnings;
  final List<String> excludedActivities;

  DayPlanModel({
    required this.success,
    required this.message,
    required this.dayStartTime,
    required this.dayEndTime,
    required this.totalActivitiesPlanned,
    required this.totalDistanceKm,
    required this.totalDurationMinutes,
    required this.totalTravelMinutes,
    required this.steps,
    this.warnings = const [],
    this.excludedActivities = const [],
  });

  factory DayPlanModel.fromJson(Map<String, dynamic> json) {
    return DayPlanModel(
      success: json['success'] == true,
      message: json['message'] ?? '',
      dayStartTime: json['dayStartTime'] ?? '',
      dayEndTime: json['dayEndTime'] ?? '',
      totalActivitiesPlanned: json['totalActivitiesPlanned'] ?? 0,
      totalDistanceKm: (json['totalDistanceKm'] ?? 0).toDouble(),
      totalDurationMinutes: json['totalDurationMinutes'] ?? 0,
      totalTravelMinutes: json['totalTravelMinutes'] ?? 0,
      steps: (json['steps'] as List? ?? [])
          .map((s) => PlanStepModel.fromJson(s))
          .toList(),
      warnings: (json['warnings'] as List? ?? []).cast<String>(),
      excludedActivities:
          (json['excludedActivities'] as List? ?? []).cast<String>(),
    );
  }
}

