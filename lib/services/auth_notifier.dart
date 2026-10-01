import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:flutter_facebook_auth/flutter_facebook_auth.dart';
import 'package:sign_in_with_apple/sign_in_with_apple.dart';
import 'api_service.dart';

class User {
  final String id;
  final String email;
  final String fullName;
  final String? avatarUrl;
  final String? provider;
  final bool isVerified;
  final String? createdAt;

  User({
    required this.id,
    required this.email,
    required this.fullName,
    this.avatarUrl,
    this.provider,
    required this.isVerified,
    this.createdAt,
  });

  factory User.fromJson(Map<String, dynamic> json) {
    return User(
      id: json['id'] ?? '',
      email: json['email'] ?? '',
      fullName: json['fullName'] ?? '',
      avatarUrl: json['avatarUrl'],
      provider: json['provider'],
      isVerified: json['isVerified'] ?? false,
      createdAt: json['createdAt'],
    );
  }
}

abstract class AuthState {
  User? get user => null;
}

class AuthInitial extends AuthState {}
class AuthLoading extends AuthState {}
class Authenticated extends AuthState {
  @override
  final User user;
  Authenticated(this.user);
}
class Unauthenticated extends AuthState {}
class AuthError extends AuthState {
  final String message;
  AuthError(this.message);
}

final authNotifierProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  return AuthNotifier(ref.read(apiServiceProvider));
});

class AuthNotifier extends StateNotifier<AuthState> {
  final ApiService _apiService;

  AuthNotifier(this._apiService) : super(AuthInitial()) {
    checkAuth();
  }

  Future<void> checkAuth() async {
    state = AuthLoading();
    try {
      final data = await _apiService.checkAuth();
      if (data['authenticated'] == true && data['user'] != null) {
        state = Authenticated(User.fromJson(data['user']));
      } else {
        state = Unauthenticated();
      }
    } catch (e) {
      state = Unauthenticated();
    }
  }

  Future<void> login(String email, String password) async {
    state = AuthLoading();
    try {
      final data = await _apiService.login(email, password);
      if (data['user'] != null) {
        state = Authenticated(User.fromJson(data['user']));
      } else {
        state = AuthError('Erreur de connexion inattendue.');
      }
    } catch (e) {
      state = AuthError(e.toString());
    }
  }

  Future<void> signup(String email, String password, String fullName) async {
    state = AuthLoading();
    try {
      final data = await _apiService.signup(email, password, fullName);
      if (data['user'] != null) {
        state = Authenticated(User.fromJson(data['user']));
      } else {
        state = AuthError('Erreur d\'inscription inattendue.');
      }
    } catch (e) {
      state = AuthError(e.toString());
    }
  }

  Future<void> logout() async {
    state = AuthLoading();
    await _apiService.logout();
    state = Unauthenticated();
  }

  Future<void> loginWithGoogle() async {
    state = AuthLoading();
    try {
      final googleSignIn = GoogleSignIn();
      final googleUser = await googleSignIn.signIn();
      if (googleUser == null) {
        state = Unauthenticated();
        return; // User canceled
      }
      final googleAuth = await googleUser.authentication;
      final accessToken = googleAuth.accessToken;
      if (accessToken == null) throw Exception('Google access token is null');

      final data = await _apiService.socialLogin('google', accessToken: accessToken);
      if (data['user'] != null) {
        state = Authenticated(User.fromJson(data['user']));
      } else {
        state = AuthError('Erreur de connexion via Google.');
      }
    } catch (e) {
      state = AuthError(e.toString());
    }
  }

  Future<void> loginWithFacebook() async {
    state = AuthLoading();
    try {
      final result = await FacebookAuth.instance.login();
      if (result.status == LoginStatus.success) {
        final accessToken = result.accessToken!.token;
        final data = await _apiService.socialLogin('facebook', accessToken: accessToken);
        if (data['user'] != null) {
          state = Authenticated(User.fromJson(data['user']));
        } else {
          state = AuthError('Erreur de connexion via Facebook.');
        }
      } else if (result.status == LoginStatus.cancelled) {
        state = Unauthenticated();
      } else {
        state = AuthError(result.message ?? 'Erreur Facebook');
      }
    } catch (e) {
      state = AuthError(e.toString());
    }
  }

  Future<void> loginWithApple() async {
    state = AuthLoading();
    try {
      final credential = await SignInWithApple.getAppleIDCredential(
        scopes: [
          AppleIDAuthorizationScopes.email,
          AppleIDAuthorizationScopes.fullName,
        ],
      );
      
      final idToken = credential.identityToken;
      if (idToken == null) throw Exception('Apple idToken is null');

      final data = await _apiService.socialLogin('apple', accessToken: idToken);
      if (data['user'] != null) {
        state = Authenticated(User.fromJson(data['user']));
      } else {
        state = AuthError('Erreur de connexion via Apple.');
      }
    } catch (e) {
      state = AuthError(e.toString());
    }
  }
}
