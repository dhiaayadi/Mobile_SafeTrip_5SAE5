import 'dart:convert';
import 'package:http/http.dart' as http;

/// Configuration for weather services.
/// The API key is centralized here to avoid hardcoding across multiple files.
class WeatherConfig {
  /// Optional OpenWeatherMap API key. If empty or invalid, the app automatically
  /// uses Open-Meteo (free, live, no-key required, reliable worldwide).
  static String openWeatherMapApiKey = '';
}

/// Weather data model
class WeatherData {
  final double temperature;
  final String condition;
  final bool isRain;
  final double latitude;
  final double longitude;
  final String locationName;
  final int weatherCode;
  final double windSpeed;
  final int humidity;

  WeatherData({
    required this.temperature,
    required this.condition,
    required this.isRain,
    required this.latitude,
    required this.longitude,
    required this.locationName,
    this.weatherCode = 0,
    this.windSpeed = 0.0,
    this.humidity = 0,
  });

  Map<String, dynamic> toJson() => {
        'temperature': temperature,
        'condition': condition,
        'isRain': isRain,
        'latitude': latitude,
        'longitude': longitude,
        'locationName': locationName,
        'temp': temperature,
      };
}

/// Service to fetch real-time weather from open weather APIs.
class WeatherService {
  /// Fetch live weather by GPS coordinates.
  /// Defaults to Tunis (36.8065, 10.1815) if coordinates are not provided.
  static Future<WeatherData> getWeather({
    double latitude = 36.8065,
    double longitude = 10.1815,
    String locationName = 'Tunisie',
  }) async {
    // 1. Try OpenWeatherMap if an API key is configured
    if (WeatherConfig.openWeatherMapApiKey.trim().isNotEmpty) {
      try {
        final owmUrl = Uri.parse(
          'https://api.openweathermap.org/data/2.5/weather?lat=$latitude&lon=$longitude&units=metric&lang=fr&appid=${WeatherConfig.openWeatherMapApiKey.trim()}',
        );
        final res = await http.get(owmUrl).timeout(const Duration(seconds: 4));
        if (res.statusCode == 200) {
          final data = jsonDecode(res.body);
          final temp = (data['main']?['temp'] ?? 20.0).toDouble();
          final weatherList = (data['weather'] as List? ?? []);
          final firstWeather = weatherList.isNotEmpty ? weatherList[0] : {};
          final mainCondition = (firstWeather['main'] ?? '').toString().toLowerCase();
          final description = (firstWeather['description'] ?? 'Beau temps').toString();
          final isRain = mainCondition.contains('rain') ||
              mainCondition.contains('drizzle') ||
              mainCondition.contains('thunderstorm');
          final city = data['name'] ?? locationName;

          return WeatherData(
            temperature: temp,
            condition: description,
            isRain: isRain,
            latitude: latitude,
            longitude: longitude,
            locationName: city,
            windSpeed: (data['wind']?['speed'] ?? 0.0).toDouble(),
            humidity: (data['main']?['humidity'] ?? 50).toInt(),
          );
        }
      } catch (_) {
        // Fallback to Open-Meteo
      }
    }

    // 2. Open-Meteo live API (worldwide, free, reliable, no registration needed)
    try {
      final openMeteoUrl = Uri.parse(
        'https://api.open-meteo.com/v1/forecast?latitude=$latitude&longitude=$longitude&current=temperature_2m,relative_humidity_2m,is_day,precipitation,rain,weather_code,wind_speed_10m',
      );
      final res = await http.get(openMeteoUrl).timeout(const Duration(seconds: 5));
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        final current = data['current'] ?? {};
        final double temp = (current['temperature_2m'] ?? 22.0).toDouble();
        final double rain = (current['rain'] ?? 0.0).toDouble();
        final double precip = (current['precipitation'] ?? 0.0).toDouble();
        final int code = (current['weather_code'] ?? 0).toInt();
        final double wind = (current['wind_speed_10m'] ?? 0.0).toDouble();
        final int humidity = (current['relative_humidity_2m'] ?? 50).toInt();

        final conditionInfo = _parseWmoCode(code);
        final bool isRain = rain > 0.0 || precip > 0.0 || conditionInfo.isRainy;

        return WeatherData(
          temperature: temp,
          condition: conditionInfo.label,
          isRain: isRain,
          latitude: latitude,
          longitude: longitude,
          locationName: locationName,
          weatherCode: code,
          windSpeed: wind,
          humidity: humidity,
        );
      }
    } catch (_) {
      // Graceful fallback
    }

    // Fallback if offline
    return WeatherData(
      temperature: 22.0,
      condition: 'Ensoleillé',
      isRain: false,
      latitude: latitude,
      longitude: longitude,
      locationName: locationName,
    );
  }

  static _WmoInfo _parseWmoCode(int code) {
    switch (code) {
      case 0:
        return _WmoInfo('Ensoleillé / Dégagé', false);
      case 1:
        return _WmoInfo('Généralement ensoleillé', false);
      case 2:
        return _WmoInfo('Partiellement nuageux', false);
      case 3:
        return _WmoInfo('Couvert / Nuageux', false);
      case 45:
      case 48:
        return _WmoInfo('Brumeux / Brouillard', false);
      case 51:
      case 53:
      case 55:
        return _WmoInfo('Bruine légère', true);
      case 61:
      case 63:
      case 65:
        return _WmoInfo('Pluvieux', true);
      case 80:
      case 81:
      case 82:
        return _WmoInfo('Averses de pluie', true);
      case 95:
      case 96:
      case 99:
        return _WmoInfo('Orageux', true);
      default:
        if (code >= 50 && code <= 99) return _WmoInfo('Pluie', true);
        return _WmoInfo('Beau temps', false);
    }
  }
}

class _WmoInfo {
  final String label;
  final bool isRainy;
  _WmoInfo(this.label, this.isRainy);
}
