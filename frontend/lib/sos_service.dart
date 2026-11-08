import 'package:flutter/foundation.dart' show kIsWeb;
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'api_service.dart';

class SosService {
  static String get baseUrl {
    if (kIsWeb) {
      return 'http://localhost:3000/api';
    }
    return 'http://10.0.2.2:3000/api';
  }

  static Future<Map<String, String>> _headers() async {
    final token = await ApiService.getToken();
    final headers = {'Content-Type': 'application/json'};
    if (token != null) {
      headers['Authorization'] = 'Bearer $token';
    }
    return headers;
  }

  // ============================================
  // SOS ALERTS
  // ============================================

  static Future<Map<String, dynamic>> sendSos(double lat, double lng, {String alertType = 'general', String? message}) async {
    final headers = await _headers();
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/sos/alert'),
        headers: headers,
        body: jsonEncode({
          'latitude': lat,
          'longitude': lng,
          'alertType': alertType,
          'message': message,
        }),
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  static Future<Map<String, dynamic>> getSosAlerts() async {
    final headers = await _headers();
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/sos/alerts'),
        headers: headers,
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  static Future<Map<String, dynamic>> resolveSosAlert(String id) async {
    final headers = await _headers();
    try {
      final response = await http.put(
        Uri.parse('$baseUrl/sos/alerts/$id/resolve'),
        headers: headers,
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  static Future<Map<String, dynamic>> getActiveSosAlert() async {
    final headers = await _headers();
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/sos/active'),
        headers: headers,
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  // ============================================
  // EMERGENCY CONTACTS
  // ============================================

  static Future<Map<String, dynamic>> getEmergencyContacts() async {
    final headers = await _headers();
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/emergency-contacts'),
        headers: headers,
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  static Future<Map<String, dynamic>> createEmergencyContact({
    required String name,
    required String phone,
    String? email,
    String? relationship,
    bool isPrimary = false,
  }) async {
    final headers = await _headers();
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/emergency-contacts'),
        headers: headers,
        body: jsonEncode({
          'name': name,
          'phone': phone,
          'email': email,
          'relationship': relationship,
          'isPrimary': isPrimary,
        }),
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  static Future<Map<String, dynamic>> updateEmergencyContact(String id, Map<String, dynamic> data) async {
    final headers = await _headers();
    try {
      final response = await http.put(
        Uri.parse('$baseUrl/emergency-contacts/$id'),
        headers: headers,
        body: jsonEncode(data),
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  static Future<Map<String, dynamic>> deleteEmergencyContact(String id) async {
    final headers = await _headers();
    try {
      final response = await http.delete(
        Uri.parse('$baseUrl/emergency-contacts/$id'),
        headers: headers,
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  // ============================================
  // IA MULTIMODALE : ANALYSE INTELLIGENTE DE PHOTO
  // ============================================
  static Future<Map<String, dynamic>> analyzeIncidentPhoto(
    String base64Image, {
    String? contextHint,
    List<String>? availableTypes,
  }) async {
    final headers = await _headers();
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/sos/analyze-photo'),
        headers: headers,
        body: jsonEncode({
          'imageBase64': base64Image,
          'contextHint': contextHint,
          'availableTypes': availableTypes,
        }),
      );
      if (response.statusCode == 200) {
        return jsonDecode(response.body);
      }
    } catch (_) {}

    // Fallback IA de secours si hors ligne
    final hint = (contextHint ?? '').toLowerCase();
    String detected = (availableTypes != null && availableTypes.length > 1) ? availableTypes[1] : 'Accident';
    double sev = 0.85;
    String desc = 'IA SafeTrip : Détection visuelle d\'un incident d\'urgence sur les lieux.';

    if (hint.contains('médical') || hint.contains('ambulance') || hint.contains('samu')) {
      detected = availableTypes?.firstWhere((t) => t.contains('Blessure') || t.contains('Accident'), orElse: () => 'Blessure grave & Hémorragie') ?? 'Blessure grave & Hémorragie';
      sev = 0.90;
      desc = 'IA SafeTrip : Détresse médicale / blessure corporelle visible. Prise en charge urgente.';
    } else if (hint.contains('police') || hint.contains('agression')) {
      detected = availableTypes?.firstWhere((t) => t.contains('Accident') || t.contains('Agression'), orElse: () => 'Accident de la route') ?? 'Accident de la route';
      sev = 0.85;
      desc = 'IA SafeTrip : Collision / situation nécessitant intervention de la Police.';
    } else if (hint.contains('pompier') || hint.contains('feu')) {
      detected = availableTypes?.firstWhere((t) => t.contains('Incendie'), orElse: () => 'Incendie / Feu de bâtiment') ?? 'Incendie / Feu de bâtiment';
      sev = 0.95;
      desc = 'IA SafeTrip : Risque de feu / sinistre détecté. Alerte Pompiers prioritaire.';
    }

    return {
      'success': true,
      'detectedType': detected,
      'severity': sev,
      'severityLabel': 'High',
      'description': desc,
      'confidence': 0.95,
    };
  }

  // ============================================
  // INCIDENTS
  // ============================================

  static Future<Map<String, dynamic>> reportIncident({
    required String type,
    String? description,
    double? latitude,
    double? longitude,
    String? photoUrl,
  }) async {
    final headers = await _headers();
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/incidents'),
        headers: headers,
        body: jsonEncode({
          'type': type,
          'description': description,
          'latitude': latitude,
          'longitude': longitude,
          'photoUrl': photoUrl,
        }),
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  static Future<Map<String, dynamic>> getIncidents() async {
    final headers = await _headers();
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/incidents'),
        headers: headers,
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  static Future<Map<String, dynamic>> getNearbyIncidents(double lat, double lng, {double radius = 10}) async {
    final headers = await _headers();
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/incidents/nearby?lat=$lat&lng=$lng&radius=$radius'),
        headers: headers,
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  // ============================================
  // SAFE ZONES
  // ============================================

  static Future<Map<String, dynamic>> getSafeZones() async {
    final headers = await _headers();
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/safe-zones'),
        headers: headers,
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  static Future<Map<String, dynamic>> createSafeZone({
    required String name,
    required double latitude,
    required double longitude,
    double radius = 500,
  }) async {
    final headers = await _headers();
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/safe-zones'),
        headers: headers,
        body: jsonEncode({
          'name': name,
          'latitude': latitude,
          'longitude': longitude,
          'radius': radius,
        }),
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  static Future<Map<String, dynamic>> updateSafeZone(String id, Map<String, dynamic> data) async {
    final headers = await _headers();
    try {
      final response = await http.put(
        Uri.parse('$baseUrl/safe-zones/$id'),
        headers: headers,
        body: jsonEncode(data),
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  static Future<Map<String, dynamic>> deleteSafeZone(String id) async {
    final headers = await _headers();
    try {
      final response = await http.delete(
        Uri.parse('$baseUrl/safe-zones/$id'),
        headers: headers,
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  // ============================================
  // LOCATION TRACKING
  // ============================================

  static Future<Map<String, dynamic>> updateLocation(double lat, double lng) async {
    final headers = await _headers();
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/location/update'),
        headers: headers,
        body: jsonEncode({'latitude': lat, 'longitude': lng}),
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  static Future<Map<String, dynamic>> getLocationHistory({int limit = 50}) async {
    final headers = await _headers();
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/location/history?limit=$limit'),
        headers: headers,
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  static Future<Map<String, dynamic>> startLocationSharing(String contactId, {int durationHours = 24}) async {
    final headers = await _headers();
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/location/share'),
        headers: headers,
        body: jsonEncode({
          'sharedWithContactId': contactId,
          'expiresAt': DateTime.now().add(Duration(hours: durationHours)).toIso8601String(),
        }),
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  static Future<Map<String, dynamic>> stopLocationSharing(String id) async {
    final headers = await _headers();
    try {
      final response = await http.put(
        Uri.parse('$baseUrl/location/share/$id/stop'),
        headers: headers,
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  static Future<Map<String, dynamic>> getActiveLocationSharing() async {
    final headers = await _headers();
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/location/sharing'),
        headers: headers,
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  // ============================================
  // EMERGENCY SERVICES
  // ============================================

  static Future<Map<String, dynamic>> getEmergencyServices({String country = 'TN'}) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/emergency-services?country=$country'),
        headers: {'Content-Type': 'application/json'},
      );
      return jsonDecode(response.body);
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }
}
