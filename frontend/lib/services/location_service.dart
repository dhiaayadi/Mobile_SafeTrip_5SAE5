import 'package:flutter/foundation.dart';
import 'package:geolocator/geolocator.dart';

/// Service to handle GPS permissions and location fetching using geolocator.
class LocationService {
  /// Default fallback location: Tunis center
  static const double defaultLatitude = 36.8065;
  static const double defaultLongitude = 10.1815;

  /// Check location permission status and request if needed.
  /// Returns a friendly description of permission result.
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

  /// Get current GPS position with timeout. Returns null if unavailable without crashing.
  static Future<Position?> getCurrentPosition({Duration timeLimit = const Duration(seconds: 4)}) async {
    try {
      final perm = await checkAndRequestPermission();
      if (!perm.isGranted) {
        return null;
      }

      // Try last known position first (instant and doesn't block)
      try {
        final lastKnown = await Geolocator.getLastKnownPosition();
        if (lastKnown != null) {
          return lastKnown;
        }
      } catch (_) {}

      return await Geolocator.getCurrentPosition(
        locationSettings: LocationSettings(
          accuracy: LocationAccuracy.low,
          timeLimit: timeLimit,
        ),
      );
    } catch (e) {
      debugPrint('Error getting current GPS position: $e');
      return null;
    }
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
