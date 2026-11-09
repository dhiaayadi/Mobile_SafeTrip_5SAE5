import 'package:flutter/foundation.dart' show kIsWeb;
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';
import 'package:image_picker/image_picker.dart';
import '../api_service.dart';
import '../models/module4_models.dart';

/// API service for Module 4 (Node.js/Express backend on port 8083).
/// Uses the same JWT token from the existing Node.js auth system.
class Module4ApiService {
  static String get serverBaseUrl {
    if (kIsWeb) {
      return 'http://localhost:8083';
    }
    return 'http://10.0.2.2:8083';
  }

  // For Android Emulator: 10.0.2.2 maps to the host machine's localhost
  static String get baseUrl => '$serverBaseUrl/api/module4';

  /// Returns full URL for images stored in Node.js backend (e.g., /uploads/memories/...)
  static String formatImageUrl(String? path) {
    if (path == null || path.trim().isEmpty) return '';
    final trimmed = path.trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return trimmed;
    }
    if (trimmed.startsWith('/')) {
      return '$serverBaseUrl$trimmed';
    }
    return '$serverBaseUrl/$trimmed';
  }

  /// Returns direct download URL for memory images
  static String getDownloadUrl(String? photoUrl) {
    if (photoUrl == null || photoUrl.trim().isEmpty) return '';
    final trimmed = photoUrl.trim();
    if (trimmed.contains('/uploads/memories/')) {
      final filename = trimmed.split('/uploads/memories/').last;
      return '$baseUrl/memories/download/$filename';
    }
    return formatImageUrl(trimmed);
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

  static Future<bool> addFavorite(
    String activityId, {
    String? notes,
    Map<String, dynamic>? extra,
  }) async {
    final Map<String, dynamic> body = {
      'activityId': activityId,
      if (notes != null) 'notes': notes,
      if (extra != null) ...extra,
    };
    final response = await http.post(
      Uri.parse('$baseUrl/favorites'),
      headers: await _authHeaders(),
      body: jsonEncode(body),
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

  static Future<bool> removeFavoriteByActivityId(String activityId) async {
    final response = await http.delete(
      Uri.parse('$baseUrl/favorites/activity/$activityId'),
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

  static Future<MemoryModel?> createMemory(
    String journalId,
    Map<String, dynamic> memory, {
    XFile? imageFile,
  }) async {
    if (imageFile != null) {
      final uri = Uri.parse('$baseUrl/memories/journal/$journalId');
      final request = http.MultipartRequest('POST', uri);
      final token = await ApiService.getToken();
      if (token != null && token.isNotEmpty) {
        request.headers['Authorization'] = 'Bearer $token';
      }
      memory.forEach((key, value) {
        if (value != null) {
          request.fields[key] = value.toString();
        }
      });
      final ext = imageFile.name.contains('.')
          ? imageFile.name.split('.').last.toLowerCase()
          : 'jpg';
      final mimeSubtype = (ext == 'png' || ext == 'webp' || ext == 'gif') ? ext : 'jpeg';
      final bytes = await imageFile.readAsBytes();
      request.files.add(http.MultipartFile.fromBytes(
        'image',
        bytes,
        filename: imageFile.name.isNotEmpty
            ? imageFile.name
            : 'memory_${DateTime.now().millisecondsSinceEpoch}.$ext',
        contentType: MediaType('image', mimeSubtype),
      ));
      final streamed = await request.send();
      final res = await http.Response.fromStream(streamed);
      final data = jsonDecode(res.body);
      if (data['success'] == true && data['memory'] != null) {
        return MemoryModel.fromJson(data['memory']);
      }
      return null;
    }

    final response = await http.post(
      Uri.parse('$baseUrl/memories/journal/$journalId'),
      headers: await _authHeaders(),
      body: jsonEncode(memory),
    );
    final data = jsonDecode(response.body);
    if (data['success'] == true && data['memory'] != null) {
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
  // AI REVIEW INSIGHTS (Gemini)
  // ============================================
  static Future<Map<String, dynamic>?> getReviewInsights(
    String placeId, {
    String? name,
    String? location,
    String? category,
    double? rating,
  }) async {
    try {
      final uri = Uri.parse('$baseUrl/reviews/insights/$placeId').replace(
        queryParameters: {
          if (name != null) 'name': name,
          if (location != null) 'location': location,
          if (category != null) 'category': category,
          if (rating != null) 'rating': rating.toString(),
        },
      );
      final response = await http.get(
        uri,
        headers: await _authHeaders(),
      );
      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (data['success'] == true && data['insights'] != null) {
          final map = Map<String, dynamic>.from(data['insights']);
          map['hasEnoughReviews'] = true;
          map['reviewsCount'] = data['reviewsCount'] ?? 1;
          return map;
        } else if (data['hasEnoughReviews'] == false || data['insights'] == null) {
          return {
            'hasEnoughReviews': false,
            'reviewsCount': data['reviewsCount'] ?? 0,
            'message': data['message'] ?? "Pas encore assez d'avis pour générer une analyse",
          };
        }
      }
    } catch (e) {
      // Ignored
    }
    return null;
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
    try {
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
    } catch (e) {
      // Ignored
    }
    return null;
  }

  /// Sauvegarder un planning dans PostgreSQL avec le userId connecté
  static Future<bool> saveItineraryPlan(Map<String, dynamic> planData) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/itinerary/save'),
        headers: await _authHeaders(),
        body: jsonEncode(planData),
      );
      final data = jsonDecode(response.body);
      return data['success'] == true;
    } catch (e) {
      return false;
    }
  }

  /// Récupérer les plannings enregistrés par l'utilisateur connecté
  static Future<List<DayPlanModel>> getSavedPlans() async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/itinerary/saved'),
        headers: await _authHeaders(),
      );
      final data = jsonDecode(response.body);
      if (data['success'] == true && data['plans'] is List) {
        return (data['plans'] as List)
            .map((p) => DayPlanModel.fromJson(p))
            .toList();
      }
    } catch (e) {
      // Ignored
    }
    return [];
  }

  /// Récupérer un planning spécifique par ID
  static Future<DayPlanModel?> getSavedPlanById(String id) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/itinerary/saved/$id'),
        headers: await _authHeaders(),
      );
      final data = jsonDecode(response.body);
      if (data['success'] == true && data['plan'] != null) {
        return DayPlanModel.fromJson(data['plan']);
      }
    } catch (e) {
      // Ignored
    }
    return null;
  }

  /// Mettre à jour le statut d'un planning ("Planifié", "En cours", "Terminé")
  static Future<bool> updatePlanStatus(String id, String status) async {
    try {
      final response = await http.patch(
        Uri.parse('$baseUrl/itinerary/saved/$id/status'),
        headers: await _authHeaders(),
        body: jsonEncode({'status': status}),
      );
      final data = jsonDecode(response.body);
      return data['success'] == true;
    } catch (e) {
      return false;
    }
  }

  /// Supprimer un planning enregistré
  static Future<bool> deleteSavedPlan(String id) async {
    try {
      final response = await http.delete(
        Uri.parse('$baseUrl/itinerary/saved/$id'),
        headers: await _authHeaders(),
      );
      final data = jsonDecode(response.body);
      return data['success'] == true;
    } catch (e) {
      return false;
    }
  }
}

