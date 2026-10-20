import 'package:flutter/foundation.dart' show kIsWeb;
import 'dart:convert';
import 'package:http/http.dart' as http;
import '../api_service.dart';
import '../models/module4_models.dart';

/// API service for Module 4 (Spring Boot backend on port 8080).
/// Uses the same JWT token from the existing Node.js auth system.
class Module4ApiService {
  // For Android Emulator: 10.0.2.2 maps to the host machine's localhost
  static String get baseUrl {
    if (kIsWeb) {
      return 'http://localhost:8080/api/module4';
    }
    return 'http://10.0.2.2:8080/api/module4';
  }

  static Future<Map<String, String>> _authHeaders() async {
    final token = await ApiService.getToken();
    return {
      'Content-Type': 'application/json',
      if (token != null) 'Authorization': 'Bearer $token',
    };
  }

  // ============================================
  // ACTIVITIES
  // ============================================
  static Future<List<ActivityModel>> getActivities() async {
    final response = await http.get(
      Uri.parse('$baseUrl/activities'),
      headers: await _authHeaders(),
    );
    final data = jsonDecode(response.body);
    if (data['success'] == true) {
      return (data['activities'] as List)
          .map((a) => ActivityModel.fromJson(a))
          .toList();
    }
    return [];
  }

  static Future<ActivityModel?> getActivity(String id) async {
    final response = await http.get(
      Uri.parse('$baseUrl/activities/$id'),
      headers: await _authHeaders(),
    );
    final data = jsonDecode(response.body);
    if (data['success'] == true) {
      return ActivityModel.fromJson(data['activity']);
    }
    return null;
  }

  static Future<List<ActivityModel>> getActivitiesByCategory(String category) async {
    final response = await http.get(
      Uri.parse('$baseUrl/activities/category/$category'),
      headers: await _authHeaders(),
    );
    final data = jsonDecode(response.body);
    if (data['success'] == true) {
      return (data['activities'] as List)
          .map((a) => ActivityModel.fromJson(a))
          .toList();
    }
    return [];
  }

  static Future<List<ActivityModel>> searchActivities(String query) async {
    final response = await http.get(
      Uri.parse('$baseUrl/activities/search?q=${Uri.encodeComponent(query)}'),
      headers: await _authHeaders(),
    );
    final data = jsonDecode(response.body);
    if (data['success'] == true) {
      return (data['activities'] as List)
          .map((a) => ActivityModel.fromJson(a))
          .toList();
    }
    return [];
  }

  // ============================================
  // PREFERENCES
  // ============================================
  static Future<UserPreferenceModel> getPreferences() async {
    final response = await http.get(
      Uri.parse('$baseUrl/preferences'),
      headers: await _authHeaders(),
    );
    final data = jsonDecode(response.body);
    if (data['success'] == true) {
      return UserPreferenceModel.fromJson(data['preferences']);
    }
    return UserPreferenceModel();
  }

  static Future<bool> updatePreferences(UserPreferenceModel prefs) async {
    final response = await http.put(
      Uri.parse('$baseUrl/preferences'),
      headers: await _authHeaders(),
      body: jsonEncode(prefs.toJson()),
    );
    final data = jsonDecode(response.body);
    return data['success'] == true;
  }

  // ============================================
  // FAVORITES
  // ============================================
  static Future<List<FavoriteModel>> getFavorites() async {
    final response = await http.get(
      Uri.parse('$baseUrl/favorites'),
      headers: await _authHeaders(),
    );
    final data = jsonDecode(response.body);
    if (data['success'] == true) {
      return (data['favorites'] as List)
          .map((f) => FavoriteModel.fromJson(f))
          .toList();
    }
    return [];
  }

  static Future<bool> addFavorite(String activityId, {String? notes}) async {
    final response = await http.post(
      Uri.parse('$baseUrl/favorites'),
      headers: await _authHeaders(),
      body: jsonEncode({'activityId': activityId, 'notes': notes}),
    );
    final data = jsonDecode(response.body);
    return data['success'] == true;
  }

  static Future<bool> removeFavorite(String favoriteId) async {
    final response = await http.delete(
      Uri.parse('$baseUrl/favorites/$favoriteId'),
      headers: await _authHeaders(),
    );
    final data = jsonDecode(response.body);
    return data['success'] == true;
  }

  static Future<bool> isFavorite(String activityId) async {
    final response = await http.get(
      Uri.parse('$baseUrl/favorites/check/$activityId'),
      headers: await _authHeaders(),
    );
    final data = jsonDecode(response.body);
    return data['isFavorite'] == true;
  }

  // ============================================
  // TRAVEL JOURNALS
  // ============================================
  static Future<List<TravelJournalModel>> getJournals() async {
    final response = await http.get(
      Uri.parse('$baseUrl/journals'),
      headers: await _authHeaders(),
    );
    final data = jsonDecode(response.body);
    if (data['success'] == true) {
      return (data['journals'] as List)
          .map((j) => TravelJournalModel.fromJson(j))
          .toList();
    }
    return [];
  }

  static Future<TravelJournalModel?> getJournal(String id) async {
    final response = await http.get(
      Uri.parse('$baseUrl/journals/$id'),
      headers: await _authHeaders(),
    );
    final data = jsonDecode(response.body);
    if (data['success'] == true) {
      return TravelJournalModel.fromJson(data['journal']);
    }
    return null;
  }

  static Future<TravelJournalModel?> createJournal(Map<String, dynamic> journal) async {
    final response = await http.post(
      Uri.parse('$baseUrl/journals'),
      headers: await _authHeaders(),
      body: jsonEncode(journal),
    );
    final data = jsonDecode(response.body);
    if (data['success'] == true) {
      return TravelJournalModel.fromJson(data['journal']);
    }
    return null;
  }

  static Future<bool> updateJournal(String id, Map<String, dynamic> journal) async {
    final response = await http.put(
      Uri.parse('$baseUrl/journals/$id'),
      headers: await _authHeaders(),
      body: jsonEncode(journal),
    );
    final data = jsonDecode(response.body);
    return data['success'] == true;
  }

  static Future<bool> deleteJournal(String id) async {
    final response = await http.delete(
      Uri.parse('$baseUrl/journals/$id'),
      headers: await _authHeaders(),
    );
    final data = jsonDecode(response.body);
    return data['success'] == true;
  }

  // ============================================
  // MEMORIES
  // ============================================
  static Future<List<MemoryModel>> getMemories(String journalId) async {
    final response = await http.get(
      Uri.parse('$baseUrl/memories/journal/$journalId'),
      headers: await _authHeaders(),
    );
    final data = jsonDecode(response.body);
    if (data['success'] == true) {
      return (data['memories'] as List)
          .map((m) => MemoryModel.fromJson(m))
          .toList();
    }
    return [];
  }

  static Future<MemoryModel?> createMemory(String journalId, Map<String, dynamic> memory) async {
    final response = await http.post(
      Uri.parse('$baseUrl/memories/journal/$journalId'),
      headers: await _authHeaders(),
      body: jsonEncode(memory),
    );
    final data = jsonDecode(response.body);
    if (data['success'] == true) {
      return MemoryModel.fromJson(data['memory']);
    }
    return null;
  }

  static Future<bool> updateMemory(String id, Map<String, dynamic> memory) async {
    final response = await http.put(
      Uri.parse('$baseUrl/memories/$id'),
      headers: await _authHeaders(),
      body: jsonEncode(memory),
    );
    final data = jsonDecode(response.body);
    return data['success'] == true;
  }

  static Future<bool> deleteMemory(String id) async {
    final response = await http.delete(
      Uri.parse('$baseUrl/memories/$id'),
      headers: await _authHeaders(),
    );
    final data = jsonDecode(response.body);
    return data['success'] == true;
  }

  // ============================================
  // EVALUATIONS
  // ============================================
  static Future<List<EvaluationModel>> getUserEvaluations() async {
    final response = await http.get(
      Uri.parse('$baseUrl/evaluations'),
      headers: await _authHeaders(),
    );
    final data = jsonDecode(response.body);
    if (data['success'] == true) {
      return (data['evaluations'] as List)
          .map((e) => EvaluationModel.fromJson(e))
          .toList();
    }
    return [];
  }

  static Future<List<EvaluationModel>> getActivityEvaluations(String activityId) async {
    final response = await http.get(
      Uri.parse('$baseUrl/evaluations/activity/$activityId'),
      headers: await _authHeaders(),
    );
    final data = jsonDecode(response.body);
    if (data['success'] == true) {
      return (data['evaluations'] as List)
          .map((e) => EvaluationModel.fromJson(e))
          .toList();
    }
    return [];
  }

  static Future<bool> createEvaluation(Map<String, dynamic> evaluation) async {
    final response = await http.post(
      Uri.parse('$baseUrl/evaluations'),
      headers: await _authHeaders(),
      body: jsonEncode(evaluation),
    );
    final data = jsonDecode(response.body);
    return data['success'] == true;
  }

  static Future<bool> deleteEvaluation(String id) async {
    final response = await http.delete(
      Uri.parse('$baseUrl/evaluations/$id'),
      headers: await _authHeaders(),
    );
    final data = jsonDecode(response.body);
    return data['success'] == true;
  }

  // ============================================
  // RECOMMENDATIONS
  // ============================================
  static Future<List<RecommendationModel>> getRecommendations() async {
    final response = await http.get(
      Uri.parse('$baseUrl/recommendations'),
      headers: await _authHeaders(),
    );
    final data = jsonDecode(response.body);
    if (data['success'] == true) {
      return (data['recommendations'] as List)
          .map((r) => RecommendationModel.fromJson(r))
          .toList();
    }
    return [];
  }

  static Future<List<RecommendationModel>> refreshRecommendations() async {
    final response = await http.post(
      Uri.parse('$baseUrl/recommendations/refresh'),
      headers: await _authHeaders(),
    );
    final data = jsonDecode(response.body);
    if (data['success'] == true) {
      return (data['recommendations'] as List)
          .map((r) => RecommendationModel.fromJson(r))
          .toList();
    }
    return [];
  }

  // ============================================
  // SUGGESTIONS
  // ============================================
  static Future<List<SuggestionModel>> getActiveSuggestions() async {
    final response = await http.get(
      Uri.parse('$baseUrl/suggestions'),
      headers: await _authHeaders(),
    );
    final data = jsonDecode(response.body);
    if (data['success'] == true) {
      return (data['suggestions'] as List)
          .map((s) => SuggestionModel.fromJson(s))
          .toList();
    }
    return [];
  }

  static Future<List<SuggestionModel>> generateSuggestions(
    String triggerType, {
    Map<String, dynamic>? triggerData,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/suggestions/generate'),
      headers: await _authHeaders(),
      body: jsonEncode({
        'triggerType': triggerType,
        if (triggerData != null) 'triggerData': jsonEncode(triggerData),
      }),
    );
    final data = jsonDecode(response.body);
    if (data['success'] == true) {
      return (data['suggestions'] as List)
          .map((s) => SuggestionModel.fromJson(s))
          .toList();
    }
    return [];
  }

  static Future<bool> dismissSuggestion(String id) async {
    final response = await http.put(
      Uri.parse('$baseUrl/suggestions/$id/dismiss'),
      headers: await _authHeaders(),
    );
    final data = jsonDecode(response.body);
    return data['success'] == true;
  }

  // ============================================
  // ITINERARY / INTELLIGENT DAY PLANNER
  // ============================================
  static Future<DayPlanModel?> generateItineraryPlan({
    required List<String> activityIds,
    String startTime = '09:00',
    String? endTime,
    String startLocationName = 'Hôtel',
    double? startLatitude,
    double? startLongitude,
    String transportMode = 'car',
  }) async {
    final Map<String, dynamic> body = {
      'activityIds': activityIds,
      'startTime': startTime,
      'startLocationName': startLocationName,
      'transportMode': transportMode,
    };
    if (endTime != null && endTime.isNotEmpty) body['endTime'] = endTime;
    if (startLatitude != null) body['startLatitude'] = startLatitude;
    if (startLongitude != null) body['startLongitude'] = startLongitude;

    final response = await http.post(
      Uri.parse('$baseUrl/itinerary/plan'),
      headers: await _authHeaders(),
      body: jsonEncode(body),
    );
    final data = jsonDecode(response.body);
    if (data['success'] == true) {
      return DayPlanModel.fromJson(data);
    }
    return null;
  }
}

