import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:geolocator/geolocator.dart';
import 'package:geolocator_android/geolocator_android.dart';

/// Service to handle real GPS location fetching using geolocator.
class LocationService {
  /// Default fallback location in case GPS is completely disabled and denied
  static const double defaultLatitude = 36.8065;
  static const double defaultLongitude = 10.1815;

  /// Check location permission status and request if needed.
  static Future<LocationPermissionResult> checkAndRequestPermission() async {
    try {
      bool serviceEnabled = await Geolocator.isLocationServiceEnabled();
      if (!serviceEnabled) {
        return LocationPermissionResult(
          isGranted: false,
          isServiceDisabled: true,
          message: 'Le service de localisation (GPS) est désactivé sur votre appareil.',
        );
      }

      LocationPermission permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
        if (permission == LocationPermission.denied) {
          return LocationPermissionResult(
            isGranted: false,
            message: 'Permission de localisation refusée.',
          );
        }
      }

      if (permission == LocationPermission.deniedForever) {
        return LocationPermissionResult(
          isGranted: false,
          isDeniedForever: true,
          message: 'Permission de localisation définitivement refusée.',
        );
      }

      return LocationPermissionResult(
        isGranted: true,
        message: 'Permission de localisation accordée.',
      );
    } catch (e) {
      debugPrint('Location permission error: $e');
      return LocationPermissionResult(
        isGranted: false,
        message: 'Erreur lors de la vérification de la localisation: $e',
      );
    }
  }

  /// Récupère la VRAIE position GPS actuelle et en direct du périphérique (téléphone ou émulateur).
  /// Tente en premier un appel direct avec timeout court, puis fallback sur IP si sur PC/Émulateur.
  static Future<Position?> getCurrentPosition({Duration timeLimit = const Duration(seconds: 4)}) async {
    try {
      final perm = await checkAndRequestPermission();
      if (!perm.isGranted) {
        final lastKnown = await Geolocator.getLastKnownPosition();
        if (lastKnown != null) return lastKnown;
        return _fallbackPosition();
      }

      // 1. Tenter d'obtenir la position fraîche directe de l'émulateur
      try {
        final position = await Geolocator.getCurrentPosition(
          locationSettings: const LocationSettings(
            accuracy: LocationAccuracy.best,
            timeLimit: Duration(seconds: 4),
          ),
        );
        debugPrint('📍 GPS Émulateur capturé en direct: ${position.latitude}, ${position.longitude}');
        return position;
      } catch (innerError) {
        debugPrint('⚠️ getCurrentPosition direct timeout: $innerError, essai avec AndroidSettings forceLocationManager');
      }

      // 2. Tenter avec AndroidSettings forceLocationManager
      try {
        final position = await Geolocator.getCurrentPosition(
          locationSettings: AndroidSettings(
            accuracy: LocationAccuracy.medium,
            timeLimit: const Duration(seconds: 3),
            forceLocationManager: true,
          ),
        );
        debugPrint('📍 GPS AndroidSettings capturé: ${position.latitude}, ${position.longitude}');
        return position;
      } catch (_) {}

      // 3. Tenter la dernière position connue stockée par Android
      try {
        final lastKnown = await Geolocator.getLastKnownPosition();
        if (lastKnown != null) {
          debugPrint('📍 GPS (Dernière connue): ${lastKnown.latitude}, ${lastKnown.longitude}');
          return lastKnown;
        }
      } catch (_) {}

      // 3. Fallback sur la géolocalisation IP automatique (si sur émulateur connecté à Internet)
      final ipPos = await _getIpGeolocation();
      if (ipPos != null) {
        debugPrint('🌐 Position réelle récupérée automatiquement via IP: ${ipPos.latitude}, ${ipPos.longitude}');
        return ipPos;
      }

      return _fallbackPosition();
    } catch (e) {
      debugPrint('⚠️ getCurrentPosition error: $e');
      final ipPos = await _getIpGeolocation();
      return ipPos ?? _fallbackPosition();
    }
  }

  /// Détecte automatiquement la position géographique réelle de votre connexion Internet
  /// Très utile sur émulateur où le capteur GPS matériel n'existe pas !
  static Future<Position?> _getIpGeolocation() async {
    try {
      final response = await http
          .get(Uri.parse('https://ipapi.co/json/'))
          .timeout(const Duration(seconds: 3));
      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        final lat = (data['latitude'] as num?)?.toDouble();
        final lng = (data['longitude'] as num?)?.toDouble();
        if (lat != null && lng != null) {
          return Position(
            latitude: lat,
            longitude: lng,
            timestamp: DateTime.now(),
            accuracy: 50.0,
            altitude: 0.0,
            altitudeAccuracy: 0.0,
            heading: 0.0,
            headingAccuracy: 0.0,
            speed: 0.0,
            speedAccuracy: 0.0,
          );
        }
      }
    } catch (e) {
      debugPrint('ℹ️ IP Geolocation fallback non disponible: $e');
    }
    return null;
  }

  /// Fournit une position par défaut si l'émulateur ne répond pas
  static Position _fallbackPosition() {
    return Position(
      latitude: defaultLatitude,
      longitude: defaultLongitude,
      timestamp: DateTime.now(),
      accuracy: 10.0,
      altitude: 0.0,
      altitudeAccuracy: 0.0,
      heading: 0.0,
      headingAccuracy: 0.0,
      speed: 0.0,
      speedAccuracy: 0.0,
    );
  }

  /// Écoute le flux GPS de l'émulateur/appareil en direct
  static Stream<Position> getPositionStream({
    LocationAccuracy accuracy = LocationAccuracy.medium,
    int distanceFilter = 0, // 0 = notifie immédiatement à chaque changement dans l'émulateur
  }) {
    return Geolocator.getPositionStream(
      locationSettings: AndroidSettings(
        accuracy: accuracy,
        distanceFilter: distanceFilter,
        intervalDuration: const Duration(seconds: 1), // Vérifie chaque seconde
        forceLocationManager: true, // Crucial pour capter Extended Controls sur émulateur
      ),
    );
  }

  /// Calculate distance between two GPS coordinates in kilometers.
  static double getDistanceKm(
    double startLatitude,
    double startLongitude,
    double endLatitude,
    double endLongitude,
  ) {
    try {
      final distanceInMeters = Geolocator.distanceBetween(
        startLatitude,
        startLongitude,
        endLatitude,
        endLongitude,
      );
      return distanceInMeters / 1000.0;
    } catch (_) {
      return 0.0;
    }
  }

  /// Calcule et formate le temps d'arrivée estimé
  /// en fonction de la distance en km
  static String formatEstimatedTime(double distanceKm) {
    if (distanceKm <= 0) return '0 min';

    // Voiture (~45 km/h en ville avec feux/ralentissements + 2 min d'amorce)
    final carMinutes = (distanceKm / 45 * 60).round().clamp(1, 9999) + (distanceKm > 1 ? 2 : 0);
    
    // À pied (~4.5 km/h)
    final walkMinutes = (distanceKm / 4.5 * 60).round().clamp(1, 9999);

    if (distanceKm <= 1.5) {
      return '$walkMinutes min à pied • $carMinutes min en voiture';
    } else if (carMinutes >= 60) {
      final hours = carMinutes ~/ 60;
      final mins = carMinutes % 60;
      return '$hours h ${mins > 0 ? '$mins min' : ''} en voiture';
    } else {
      return '$carMinutes min en voiture ($walkMinutes min à pied)';
    }
  }
}

class LocationPermissionResult {
  final bool isGranted;
  final bool isServiceDisabled;
  final bool isDeniedForever;
  final String message;

  LocationPermissionResult({
    required this.isGranted,
    this.isServiceDisabled = false,
    this.isDeniedForever = false,
    required this.message,
  });
}
