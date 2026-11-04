import 'package:flutter/foundation.dart' show kIsWeb;
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class ApiService {
  // Adresse IP de l'ordinateur sur le réseau Wi-Fi local (pour tester sur téléphone)
  // For Android Emulator: 10.0.2.2 maps to the host machine's localhost
  static String get baseUrl {
    if (kIsWeb) {
      return 'http://localhost:3000/api/auth';
    }
    return 'http://10.0.2.2:3000/api/auth';
  } 

  static Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('auth_token');
  }

  static Future<void> saveToken(String token) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('auth_token', token);
  }

  static Future<void> clearToken() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('auth_token');
  }

  static Map<String, String> _headers(String? token) {
    final headers = {'Content-Type': 'application/json'};
    if (token != null) {
      headers['Authorization'] = 'Bearer $token';
    }
    return headers;
  }

  static Future<Map<String, dynamic>> login(String email, String password) async {
    final response = await http.post(
      Uri.parse('$baseUrl/login'),
      headers: _headers(null),
      body: jsonEncode({'email': email, 'password': password}),
    );
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> signup(String fullName, String email, String password) async {
    final response = await http.post(
      Uri.parse('$baseUrl/signup'),
      headers: _headers(null),
      body: jsonEncode({'fullName': fullName, 'email': email, 'password': password}),
    );
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> socialLogin(String provider, String email, String fullName) async {
    final response = await http.post(
      Uri.parse('$baseUrl/social-login'),
      headers: _headers(null),
      body: jsonEncode({'provider': provider, 'email': email, 'fullName': fullName}),
    );
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> forgotPassword(String email) async {
    final response = await http.post(
      Uri.parse('$baseUrl/forgot-password'),
      headers: _headers(null),
      body: jsonEncode({'email': email}),
    );
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> checkAuth() async {
    final token = await getToken();
    if (token == null) return {'authenticated': false};

    try {
      final response = await http.get(
        Uri.parse('$baseUrl/check'),
        headers: _headers(token),
      ).timeout(const Duration(seconds: 5));
      final result = jsonDecode(response.body);
      // If the server says token is invalid/expired, clear it immediately
      // so it is never reused on the next launch.
      if (result['authenticated'] != true) {
        await clearToken();
      }
      return result;
    } catch (e) {
      // Network error / timeout: treat as unauthenticated so the
      // splash screen is never blocked when the backend is unreachable.
      // Do NOT clear the token here — backend may just be temporarily down;
      // the user may still be legitimately logged in.
      return {'authenticated': false};
    }
  }

  static Future<Map<String, dynamic>> getMe() async {
    final token = await getToken();
    final response = await http.get(
      Uri.parse('$baseUrl/me'),
      headers: _headers(token),
    );
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> updateProfile(String fullName) async {
    final token = await getToken();
    final response = await http.put(
      Uri.parse('$baseUrl/profile'),
      headers: _headers(token),
      body: jsonEncode({'fullName': fullName}),
    );
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> changePassword(String currentPassword, String newPassword) async {
    final token = await getToken();
    final response = await http.post(
      Uri.parse('$baseUrl/change-password'),
      headers: _headers(token),
      body: jsonEncode({'currentPassword': currentPassword, 'newPassword': newPassword}),
    );
    return jsonDecode(response.body);
  }

  static Future<void> logout() async {
    final token = await getToken();
    if (token != null) {
      try {
        await http.post(
          Uri.parse('$baseUrl/logout'),
          headers: _headers(token),
        );
      } catch (_) {}
    }
    await clearToken();
  }
}
