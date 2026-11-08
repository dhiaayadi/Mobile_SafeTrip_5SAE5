import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:firebase_auth/firebase_auth.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class AuthService {
  static final FirebaseAuth _auth = FirebaseAuth.instance;
  static final GoogleSignIn _googleSignIn = GoogleSignIn();

  // For Android Emulator: 10.0.2.2 maps to the host machine's localhost
  static String get baseUrl {
    if (kIsWeb) {
      return 'http://localhost:3000/api/auth';
    }
    return 'http://10.0.2.2:3000/api/auth';
  }

  static Future<Map<String, dynamic>> signInWithGoogle() async {
    try {
      User? user;
      if (kIsWeb) {
        final GoogleAuthProvider googleProvider = GoogleAuthProvider();
        final UserCredential userCredential = await _auth.signInWithPopup(googleProvider);
        user = userCredential.user;
      } else {
        final GoogleSignInAccount? googleUser = await _googleSignIn.signIn();
        if (googleUser == null) return {'success': false, 'message': 'Connexion annulée'};
        final GoogleSignInAuthentication googleAuth = await googleUser.authentication;
        final AuthCredential credential = GoogleAuthProvider.credential(
          accessToken: googleAuth.accessToken,
          idToken: googleAuth.idToken,
        );
        final UserCredential userCredential = await _auth.signInWithCredential(credential);
        user = userCredential.user;
      }
      if (user != null) return await _sendToBackend(user, 'google');
      return {'success': false, 'message': 'Erreur Firebase'};
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  static Future<Map<String, dynamic>> signInWithFacebook() async {
    try {
      User? user;
      if (kIsWeb) {
        final FacebookAuthProvider facebookProvider = FacebookAuthProvider();
        final UserCredential userCredential = await _auth.signInWithPopup(facebookProvider);
        user = userCredential.user;
      } else {
        return {'success': false, 'message': 'Mode mobile Facebook à configurer avec SDK'};
      }
      if (user != null) return await _sendToBackend(user, 'facebook');
      return {'success': false, 'message': 'Erreur Firebase'};
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  static Future<Map<String, dynamic>> signInWithApple() async {
    try {
      User? user;
      if (kIsWeb) {
        final OAuthProvider appleProvider = OAuthProvider('apple.com');
        final UserCredential userCredential = await _auth.signInWithPopup(appleProvider);
        user = userCredential.user;
      } else {
        return {'success': false, 'message': 'Mode mobile Apple à configurer avec SDK'};
      }
      if (user != null) return await _sendToBackend(user, 'apple');
      return {'success': false, 'message': 'Erreur Firebase'};
    } catch (e) {
      return {'success': false, 'message': e.toString()};
    }
  }

  static Future<Map<String, dynamic>> _sendToBackend(User user, String provider) async {
    final String safeEmail = user.email ?? '${user.uid}@$provider.com';
    
    final response = await http.post(
      Uri.parse('$baseUrl/social-login'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'provider': provider,
        'email': safeEmail,
        'fullName': user.displayName ?? 'Utilisateur $provider',
        'firebaseUid': user.uid,
      }),
    );
    final result = jsonDecode(response.body);
    if (result['success'] == true) {
      final prefs = await SharedPreferences.getInstance();
      if (result['token'] != null) {
        await prefs.setString('auth_token', result['token']);
      }
      final userData = result['user'] ?? {
        'fullName': user.displayName ?? 'Utilisateur $provider',
        'full_name': user.displayName ?? 'Utilisateur $provider',
        'email': safeEmail,
      };
      await prefs.setString('user_data', jsonEncode(userData));
      return {'success': true, 'message': 'Connecté avec $provider'};
    } else {
      return {'success': false, 'message': result['message'] ?? 'Erreur backend'};
    }
  }
}
