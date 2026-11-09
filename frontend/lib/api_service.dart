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

  static Future<void> saveUser(Map<String, dynamic> user) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('user_data', jsonEncode(user));
  }

  static Future<Map<String, dynamic>?> getUser() async {
    final prefs = await SharedPreferences.getInstance();
    final data = prefs.getString('user_data');
    if (data == null || data.isEmpty) return null;
    try {
      return jsonDecode(data) as Map<String, dynamic>;
    } catch (_) {
      return null;
    }
  }

  static Future<void> clearToken() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('auth_token');
    await prefs.remove('user_data');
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
    final result = jsonDecode(response.body) as Map<String, dynamic>;
    if (result['success'] == true) {
      if (result['token'] != null) await saveToken(result['token']);
      if (result['user'] != null) await saveUser(result['user'] as Map<String, dynamic>);
    }
    return result;
  }

  static Future<Map<String, dynamic>> signup(String fullName, String email, String password) async {
    final response = await http.post(
      Uri.parse('$baseUrl/signup'),
      headers: _headers(null),
      body: jsonEncode({'fullName': fullName, 'email': email, 'password': password}),
    );
    final result = jsonDecode(response.body) as Map<String, dynamic>;
    if (result['success'] == true) {
      if (result['token'] != null) await saveToken(result['token']);
      if (result['user'] != null) await saveUser(result['user'] as Map<String, dynamic>);
    }
    return result;
  }

  static Future<Map<String, dynamic>> socialLogin(String provider, String email, String fullName) async {
    final response = await http.post(
      Uri.parse('$baseUrl/social-login'),
      headers: _headers(null),
      body: jsonEncode({'provider': provider, 'email': email, 'fullName': fullName}),
    );
    final result = jsonDecode(response.body) as Map<String, dynamic>;
    if (result['success'] == true) {
      if (result['token'] != null) await saveToken(result['token']);
      if (result['user'] != null) await saveUser(result['user'] as Map<String, dynamic>);
    }
    return result;
  }

  static Future<Map<String, dynamic>> forgotPassword(String email) async {
    final response = await http.post(
      Uri.parse('$baseUrl/forgot-password'),
      headers: _headers(null),
      body: jsonEncode({'email': email}),
    );
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> resetPassword(String email, String code, String newPassword) async {
    final response = await http.post(
      Uri.parse('$baseUrl/reset-password'),
      headers: _headers(null),
      body: jsonEncode({
        'email': email,
        'code': code,
        'newPassword': newPassword,
      }),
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
      final result = jsonDecode(response.body) as Map<String, dynamic>;
      if (result['authenticated'] != true) {
        await clearToken();
      } else if (result['user'] != null) {
        await saveUser(result['user'] as Map<String, dynamic>);
      }
      return result;
    } catch (e) {
      return {'authenticated': false};
    }
  }

  static Future<Map<String, dynamic>> getMe() async {
    final token = await getToken();
    final response = await http.get(
      Uri.parse('$baseUrl/me'),
      headers: _headers(token),
    );
    final result = jsonDecode(response.body) as Map<String, dynamic>;
    if (result['success'] == true && result['user'] != null) {
      await saveUser(result['user'] as Map<String, dynamic>);
    }
    return result;
  }

  static Future<Map<String, dynamic>> updateProfile(String fullName, {String? phone}) async {
    final token = await getToken();
    final body = <String, dynamic>{'fullName': fullName};
    if (phone != null) body['phone'] = phone;

    final response = await http.put(
      Uri.parse('$baseUrl/profile'),
      headers: _headers(token),
      body: jsonEncode(body),
    );
    final result = jsonDecode(response.body) as Map<String, dynamic>;
    if (result['success'] == true) {
      if (result['user'] != null) {
        await saveUser(result['user'] as Map<String, dynamic>);
      } else {
        final existing = await getUser() ?? {};
        existing['fullName'] = fullName;
        existing['full_name'] = fullName;
        if (phone != null) existing['phone'] = phone;
        await saveUser(existing);
      }
    }
    return result;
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
