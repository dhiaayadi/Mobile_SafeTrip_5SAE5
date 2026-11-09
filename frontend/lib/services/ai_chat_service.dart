import 'package:flutter/foundation.dart' show kIsWeb;
import 'dart:convert';
import 'package:http/http.dart' as http;
import '../api_service.dart';

class AIChatService {
  static String get _baseUrl {
    if (kIsWeb) {
      return 'http://localhost:3000/api/ai';
    }
    return 'http://10.0.2.2:3000/api/ai';
  }

  static Future<Map<String, String>> _authHeaders() async {
    final token = await ApiService.getToken();
    return {
      'Content-Type': 'application/json',
      if (token != null) 'Authorization': 'Bearer $token',
    };
  }

  /// Send a message to the AI assistant and get a reply
  static Future<Map<String, dynamic>> sendMessage(String message) async {
    final headers = await _authHeaders();
    final response = await http.post(
      Uri.parse('$_baseUrl/chat'),
      headers: headers,
      body: jsonEncode({'message': message}),
    );
    return jsonDecode(response.body) as Map<String, dynamic>;
  }

  /// Get conversation history
  static Future<List<Map<String, dynamic>>> getHistory() async {
    final headers = await _authHeaders();
    final response = await http.get(
      Uri.parse('$_baseUrl/history'),
      headers: headers,
    );
    final result = jsonDecode(response.body) as Map<String, dynamic>;
    if (result['success'] == true && result['messages'] != null) {
      return List<Map<String, dynamic>>.from(result['messages']);
    }
    return [];
  }

  /// Clear conversation history
  static Future<bool> clearHistory() async {
    final headers = await _authHeaders();
    final response = await http.delete(
      Uri.parse('$_baseUrl/history'),
      headers: headers,
    );
    final result = jsonDecode(response.body) as Map<String, dynamic>;
    return result['success'] == true;
  }
}
