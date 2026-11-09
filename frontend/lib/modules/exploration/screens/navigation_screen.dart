import 'dart:async';
import 'dart:convert';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_tts/flutter_tts.dart';
import 'package:geolocator/geolocator.dart';
import 'package:http/http.dart' as http;
import 'package:latlong2/latlong.dart';
import '../../../../services/location_service.dart';
import '../models/place.dart';

/// Modèle d'étape de navigation (Turn-by-turn)
class NavStep {
  final String instructionFr;
  final String subInstructionFr;
  final String streetName;
  final double distanceMeters;
  final IconData icon;
  final LatLng location;

  NavStep({
    required this.instructionFr,
    required this.subInstructionFr,
    required this.streetName,
    required this.distanceMeters,
    required this.icon,
    required this.location,
  });
}

/// Modèle de Point d'Intérêt (POI) autour de soi et sur le trajet
class RoutePoi {
  final String id;
  final String name;
  final String category; // 'gas', 'restaurant', 'cafe', 'grocery', 'rest_area', 'hotel'
  final String address;
  final double rating;
  final String status;
  final Color statusColor;
  final String detourTime;
  final double distanceKm;
  final LatLng location;

  RoutePoi({
    required this.id,
    required this.name,
    required this.category,
    required this.address,
    required this.rating,
    required this.status,
    required this.statusColor,
    required this.detourTime,
    required this.distanceKm,
    required this.location,
  });

  RoutePoi copyWith({
    String? detourTime,
    double? distanceKm,
  }) {
    return RoutePoi(
      id: id,
      name: name,
      category: category,
      address: address,
      rating: rating,
      status: status,
      statusColor: statusColor,
      detourTime: detourTime ?? this.detourTime,
      distanceKm: distanceKm ?? this.distanceKm,
      location: location,
    );
  }
}

/// Base riche de lieux réels en Tunisie couvrant toutes les zones (Marsa, Gammarth, Carthage, Sidi Bou Saïd, Lac, Tunis Centre, Médina)
final List<RoutePoi> kMasterTunisiaPois = [
  // ── ZONE LA MARSA / GAMMARTH (Nord) ─────────────────────────────────────────
  // Stations
  RoutePoi(
    id: 'gas_marsa_1',
    name: 'TotalEnergies La Marsa',
    category: 'gas',
    address: 'Avenue Habib Bourguiba, La Marsa',
    rating: 4.5,
    status: 'Ouvert · 24h/24',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+1 min',
    distanceKm: 0.8,
    location: const LatLng(36.8820, 10.3150),
  ),
  RoutePoi(
    id: 'gas_gammarth_1',
    name: 'Shell Gammarth Express',
    category: 'gas',
    address: 'Route Express de Gammarth',
    rating: 4.6,
    status: 'Ouvert · 24h/24',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+2 min',
    distanceKm: 2.1,
    location: const LatLng(36.8950, 10.2980),
  ),
  RoutePoi(
    id: 'gas_gammarth_2',
    name: 'Agil Route de Gammarth',
    category: 'gas',
    address: 'Route Touristique de Gammarth',
    rating: 4.4,
    status: 'Ouvert · 24h/24',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+2 min',
    distanceKm: 2.7,
    location: const LatLng(36.9080, 10.2850),
  ),
  RoutePoi(
    id: 'gas_carthage_1',
    name: 'Ola Energy Carthage',
    category: 'gas',
    address: 'Avenue Habib Bourguiba, Carthage',
    rating: 4.3,
    status: 'Ouvert · 24h/24',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+3 min',
    distanceKm: 2.2,
    location: const LatLng(36.8520, 10.3250),
  ),

  // Restaurants La Marsa / Gammarth
  RoutePoi(
    id: 'rest_marsa_1',
    name: 'Le Golfe La Marsa',
    category: 'restaurant',
    address: '5 Rue El Arbi Zarrouk, La Marsa Plage',
    rating: 4.7,
    status: 'Ouvert · Ferme à 23:30',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+2 min',
    distanceKm: 1.4,
    location: const LatLng(36.8830, 10.3340),
  ),
  RoutePoi(
    id: 'rest_gammarth_1',
    name: 'The Cliff Gammarth',
    category: 'restaurant',
    address: 'Avenue de la Corniche, Gammarth',
    rating: 4.8,
    status: 'Ouvert · Ferme à 00:00',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+3 min',
    distanceKm: 2.8,
    location: const LatLng(36.9120, 10.2950),
  ),
  RoutePoi(
    id: 'rest_gammarth_2',
    name: 'Le Grand Bleu Gammarth',
    category: 'restaurant',
    address: 'Zone Touristique Cap Gammarth',
    rating: 4.6,
    status: 'Ouvert · Ferme à 23:30',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+3 min',
    distanceKm: 3.2,
    location: const LatLng(36.9200, 10.2850),
  ),
  RoutePoi(
    id: 'rest_marsa_2',
    name: 'Restaurant L\'Albatros',
    category: 'restaurant',
    address: 'Les Côtes de Carthage, Route de Gammarth',
    rating: 4.6,
    status: 'Ouvert · Ferme à 23:00',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+1 min',
    distanceKm: 1.9,
    location: const LatLng(36.8850, 10.3180),
  ),
  RoutePoi(
    id: 'rest_marsa_3',
    name: 'Restaurant La Tour Blanche',
    category: 'restaurant',
    address: 'Boulevard du 14 Janvier, La Marsa',
    rating: 4.5,
    status: 'Ouvert · Ferme à 23:00',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+2 min',
    distanceKm: 1.6,
    location: const LatLng(36.8790, 10.3290),
  ),

  // Cafés La Marsa / Sidi Bou Saïd
  RoutePoi(
    id: 'cafe_sidi_1',
    name: 'Café des Délices',
    category: 'cafe',
    address: 'Rue Sidi Chabaane, Sidi Bou Saïd',
    rating: 4.8,
    status: 'Ouvert · Ferme à 00:00',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+3 min',
    distanceKm: 2.8,
    location: const LatLng(36.8715, 10.3475),
  ),
  RoutePoi(
    id: 'cafe_sidi_2',
    name: 'Café des Nattes',
    category: 'cafe',
    address: 'Place du Village, Sidi Bou Saïd',
    rating: 4.7,
    status: 'Ouvert · Ferme à 23:30',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+3 min',
    distanceKm: 2.7,
    location: const LatLng(36.8700, 10.3420),
  ),
  RoutePoi(
    id: 'cafe_marsa_1',
    name: 'Cosmitto Coffee La Marsa',
    category: 'cafe',
    address: 'Avenue Taieb Mhiri, La Marsa',
    rating: 4.5,
    status: 'Ouvert · Ferme à 22:30',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+1 min',
    distanceKm: 1.1,
    location: const LatLng(36.8810, 10.3200),
  ),
  RoutePoi(
    id: 'cafe_marsa_2',
    name: 'Le Saf-Saf',
    category: 'cafe',
    address: 'Place du Saf-Saf, La Marsa',
    rating: 4.6,
    status: 'Ouvert · Ferme à 23:00',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+2 min',
    distanceKm: 1.5,
    location: const LatLng(36.8780, 10.3270),
  ),

  // Supérettes La Marsa / Gammarth
  RoutePoi(
    id: 'groc_marsa_1',
    name: 'Carrefour Market La Marsa',
    category: 'grocery',
    address: 'Avenue Habib Bourguiba, La Marsa',
    rating: 4.4,
    status: 'Ouvert · Ferme à 21:30',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+1 min',
    distanceKm: 0.9,
    location: const LatLng(36.8840, 10.3210),
  ),
  RoutePoi(
    id: 'groc_marsa_2',
    name: 'Monoprix La Marsa Plage',
    category: 'grocery',
    address: 'Rue Ali Belhaouane, La Marsa',
    rating: 4.3,
    status: 'Ouvert · Ferme à 21:00',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+2 min',
    distanceKm: 1.3,
    location: const LatLng(36.8815, 10.3280),
  ),
  RoutePoi(
    id: 'groc_gammarth_1',
    name: 'Magasin Général Gammarth',
    category: 'grocery',
    address: 'Route Touristique de Gammarth',
    rating: 4.2,
    status: 'Ouvert · Ferme à 21:00',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+2 min',
    distanceKm: 2.5,
    location: const LatLng(36.9020, 10.2880),
  ),

  // Aires de repos La Marsa / Gammarth
  RoutePoi(
    id: 'resta_marsa_1',
    name: 'Aire de repos La Marsa Plage',
    category: 'rest_area',
    address: 'Esplanade de La Marsa, Tunis',
    rating: 4.7,
    status: 'Ouvert · 24h/24',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+2 min',
    distanceKm: 1.3,
    location: const LatLng(36.8850, 10.3320),
  ),
  RoutePoi(
    id: 'resta_gammarth_1',
    name: 'Corniche de Gammarth',
    category: 'rest_area',
    address: 'Route Panoramique de Gammarth',
    rating: 4.8,
    status: 'Ouvert · 24h/24',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+3 min',
    distanceKm: 3.1,
    location: const LatLng(36.9150, 10.2910),
  ),

  // Hôtels La Marsa / Gammarth
  RoutePoi(
    id: 'hotel_residence_1',
    name: 'The Residence Tunis',
    category: 'hotel',
    address: 'Les Côtes de Carthage, La Marsa',
    rating: 4.8,
    status: 'Ouvert · 24h/24',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+0 min',
    distanceKm: 2.6,
    location: const LatLng(36.8778, 10.3242),
  ),
  RoutePoi(
    id: 'hotel_gammarth_1',
    name: 'Mövenpick Hotel Gammarth',
    category: 'hotel',
    address: 'Avenue Taieb Mhiri, Gammarth',
    rating: 4.7,
    status: 'Ouvert · 24h/24',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+3 min',
    distanceKm: 2.9,
    location: const LatLng(36.9050, 10.2910),
  ),
  RoutePoi(
    id: 'hotel_gammarth_2',
    name: 'Four Seasons Hotel Tunis',
    category: 'hotel',
    address: 'Zone Touristique Cap Gammarth',
    rating: 4.9,
    status: 'Ouvert · 24h/24',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+4 min',
    distanceKm: 3.5,
    location: const LatLng(36.9180, 10.2800),
  ),

  // ── ZONE LAC 1 & LAC 2 / LA SOUKRA ─────────────────────────────────────────
  RoutePoi(
    id: 'gas_lac_1',
    name: 'Agil Les Berges du Lac',
    category: 'gas',
    address: 'Rue du Lac de Côme, Tunis',
    rating: 4.4,
    status: 'Ouvert · 24h/24',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+5 min',
    distanceKm: 6.8,
    location: const LatLng(36.8370, 10.2390),
  ),
  RoutePoi(
    id: 'gas_lac_2',
    name: 'TotalEnergies Lac 2',
    category: 'gas',
    address: 'Avenue de la Bourse, Les Berges du Lac 2',
    rating: 4.5,
    status: 'Ouvert · 24h/24',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+4 min',
    distanceKm: 5.2,
    location: const LatLng(36.8450, 10.2650),
  ),
  RoutePoi(
    id: 'rest_lac_1',
    name: 'La Salle à Manger',
    category: 'restaurant',
    address: 'Rue du Lac Victoria, Les Berges du Lac',
    rating: 4.6,
    status: 'Ouvert · Ferme à 23:00',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+5 min',
    distanceKm: 6.6,
    location: const LatLng(36.8320, 10.2350),
  ),
  RoutePoi(
    id: 'rest_lac_2',
    name: 'Restaurant Le Zink Lac 2',
    category: 'restaurant',
    address: 'Rue de la Bourse, Les Berges du Lac 2',
    rating: 4.5,
    status: 'Ouvert · Ferme à 23:30',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+4 min',
    distanceKm: 5.1,
    location: const LatLng(36.8440, 10.2680),
  ),
  RoutePoi(
    id: 'groc_lac_1',
    name: 'Tunisia Mall',
    category: 'grocery',
    address: 'Rue de l\'Île de Zembretta, Les Berges du Lac 2',
    rating: 4.5,
    status: 'Ferme bientôt · 21:00 · Ouvre à 08:00 mar.',
    statusColor: const Color(0xFFFBBF24),
    detourTime: '+4 min',
    distanceKm: 4.9,
    location: const LatLng(36.8480, 10.2730),
  ),
  RoutePoi(
    id: 'cafe_lac_1',
    name: '716 Les Berges du Lac 2',
    category: 'cafe',
    address: 'Promenade du Lac 2, Tunis',
    rating: 4.6,
    status: 'Ouvert · Ferme à 00:00',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+4 min',
    distanceKm: 5.0,
    location: const LatLng(36.8460, 10.2710),
  ),

  // ── ZONE TUNIS CENTRE / MÉDINA (Sud) ───────────────────────────────────────
  RoutePoi(
    id: 'gas_centre_1',
    name: 'Total Avenue Habib Bourguiba',
    category: 'gas',
    address: 'Avenue Habib Bourguiba, Tunis',
    rating: 4.2,
    status: 'Ouvert · 24h/24',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+8 min',
    distanceKm: 14.2,
    location: const LatLng(36.8005, 10.1850),
  ),
  RoutePoi(
    id: 'rest_medina_1',
    name: 'Dar El Jeld',
    category: 'restaurant',
    address: '5 Rue Dar El Jeld, La Médina de Tunis',
    rating: 4.9,
    status: 'Ouvert · Ferme à 23:00',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+8 min',
    distanceKm: 14.8,
    location: const LatLng(36.7990, 10.1690),
  ),
  RoutePoi(
    id: 'rest_medina_2',
    name: 'Fondouk El Attarine',
    category: 'restaurant',
    address: '9 bis Souk El Attarine, Médina de Tunis',
    rating: 4.8,
    status: 'Ouvert · Ferme à 22:00',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+8 min',
    distanceKm: 14.6,
    location: const LatLng(36.7975, 10.1710),
  ),
  RoutePoi(
    id: 'rest_centre_1',
    name: 'Restaurant Chez Slah',
    category: 'restaurant',
    address: '14 Rue Pierre de Coubertin, Tunis Centre',
    rating: 4.6,
    status: 'Ouvert · Ferme à 22:30',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+7 min',
    distanceKm: 14.0,
    location: const LatLng(36.8010, 10.1780),
  ),
  RoutePoi(
    id: 'cafe_centre_1',
    name: 'Café de Paris',
    category: 'cafe',
    address: 'Avenue Habib Bourguiba, Tunis Centre',
    rating: 4.4,
    status: 'Ouvert · Ferme à 23:00',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+7 min',
    distanceKm: 14.1,
    location: const LatLng(36.7998, 10.1810),
  ),
  RoutePoi(
    id: 'hotel_centre_1',
    name: 'Hôtel Africa Tunis',
    category: 'hotel',
    address: '50 Avenue Habib Bourguiba, Tunis Centre',
    rating: 4.6,
    status: 'Ouvert · 24h/24',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+8 min',
    distanceKm: 14.3,
    location: const LatLng(36.7992, 10.1804),
  ),
  RoutePoi(
    id: 'groc_ariana_1',
    name: 'Géant Tunis City',
    category: 'grocery',
    address: 'Parking lot, Cebalat Ben Ammar',
    rating: 4.6,
    status: 'Ouvert · Ferme à 22:00',
    statusColor: const Color(0xFF4ADE80),
    detourTime: '+8 min',
    distanceKm: 10.5,
    location: const LatLng(36.8970, 10.1250),
  ),
];

/// Fonction géométrique : vérifie si un lieu est STRICTEMENT sur le trajet actuel
List<RoutePoi> filterPoisOnSpecificRoute({
  required List<RoutePoi> allPois,
  required LatLng start,
  required LatLng dest,
  required List<LatLng> routePoints,
  required List<NavStep> steps,
  double maxCorridorKm = 2.2, // Couloir max de 2.2 km le long du trajet
}) {
  final dDirect = haversineDistanceKm(start.latitude, start.longitude, dest.latitude, dest.longitude);

  final List<RoutePoi> onRoute = [];

  for (final poi in allPois) {
    // 1. Distance perpendiculaire minimale par rapport aux points de l'itinéraire
    final minDistToPolyline = minDistanceToPolyline(poi.location, routePoints.isNotEmpty ? routePoints : [start, dest]);

    // 2. Distance totale en passant par ce lieu
    final dStartPoi = haversineDistanceKm(start.latitude, start.longitude, poi.location.latitude, poi.location.longitude);
    final dPoiDest = haversineDistanceKm(poi.location.latitude, poi.location.longitude, dest.latitude, dest.longitude);
    final totalDetourDist = (dStartPoi + dPoiDest) - dDirect;

    // Condition stricte : Le lieu doit être dans le couloir de la route ET ne pas faire un détour démesuré
    final maxAllowedDetour = math.max(2.5, dDirect * 0.45);

    if (minDistToPolyline <= maxCorridorKm && totalDetourDist <= maxAllowedDetour) {
      // Calcul du temps de détour précis en minutes
      final detourMinutes = math.max(1, (minDistToPolyline * 2 * 1.6).round());
      final updatedPoi = poi.copyWith(
        detourTime: '+$detourMinutes min',
        distanceKm: double.parse(dStartPoi.toStringAsFixed(1)),
      );
      onRoute.add(updatedPoi);
    }
  }

  // Si une catégorie manque sur un trajet très court, on enrichit avec des points situés sur les vraies rues du trajet
  if (onRoute.length < 4 && steps.isNotEmpty) {
    for (int i = 0; i < steps.length && onRoute.length < 8; i++) {
      final step = steps[i];
      final street = step.streetName;
      if (street.isNotEmpty && street != 'Voie principale') {
        onRoute.add(
          RoutePoi(
            id: 'dyn_${step.location.latitude}_$i',
            name: 'Café & Restaurant $street',
            category: (i % 2 == 0) ? 'restaurant' : 'cafe',
            address: street,
            rating: 4.6,
            status: 'Ouvert · Ferme à 23:00',
            statusColor: const Color(0xFF4ADE80),
            detourTime: '+1 min',
            distanceKm: double.parse(haversineDistanceKm(start.latitude, start.longitude, step.location.latitude, step.location.longitude).toStringAsFixed(1)),
            location: step.location,
          ),
        );
      }
    }
  }

  // Tri par distance croissante le long de la route (du plus proche au plus éloigné)
  onRoute.sort((a, b) => a.distanceKm.compareTo(b.distanceKm));

  return onRoute;
}

double minDistanceToPolyline(LatLng pt, List<LatLng> polyline) {
  if (polyline.isEmpty) return double.infinity;
  double minD = double.infinity;
  for (final p in polyline) {
    final d = haversineDistanceKm(pt.latitude, pt.longitude, p.latitude, p.longitude);
    if (d < minD) minD = d;
  }
  return minD;
}

double haversineDistanceKm(double lat1, double lon1, double lat2, double lon2) {
  const r = 6371.0;
  final dLat = (lat2 - lat1) * math.pi / 180.0;
  final dLon = (lon2 - lon1) * math.pi / 180.0;
  final a = math.sin(dLat / 2) * math.sin(dLat / 2) +
      math.cos(lat1 * math.pi / 180.0) *
          math.cos(lat2 * math.pi / 180.0) *
          math.sin(dLon / 2) *
          math.sin(dLon / 2);
  return r * 2 * math.asin(math.sqrt(a));
}

/// Écran de Navigation GPS en direct avec guidage vocal en français (Style GPS réel)
class NavigationScreen extends StatefulWidget {
  final Place place;
  final LatLng? initialPosition;
  final VoidCallback? onNavigationFinished;

  const NavigationScreen({
    super.key,
    required this.place,
    this.initialPosition,
    this.onNavigationFinished,
  });

  @override
  State<NavigationScreen> createState() => _NavigationScreenState();
}

class _NavigationScreenState extends State<NavigationScreen> {
  final MapController _mapController = MapController();
  final FlutterTts _flutterTts = FlutterTts();

  LatLng? _currentPosition;
  double _currentHeading = 0.0;
  double _currentZoom = 16.5;
  StreamSubscription<Position>? _positionSubscription;

  List<LatLng> _routePoints = [];
  List<NavStep> _steps = [];
  int _currentStepIndex = 0;

  // Options d'affichage et navigation
  bool _isDarkMode = false; // Mode Clair par défaut pour voir tous les noms de rues avec une clarté totale !
  bool _showSurroundingPois = true;
  RoutePoi? _selectedPoiOnMap;

  // Lieux filtrés strictement sur le trajet actuel
  List<RoutePoi> _poisStrictlyOnRoute = [];

  // Arrêts ajoutés sur le trajet
  final List<RoutePoi> _addedStops = [];

  // Signalements sur la route
  final List<HazardReport> _reportedHazards = [];

  bool _isLoadingRoute = true;
  bool _isVoiceMuted = false;
  double _remainingDistanceKm = 0.0;
  int _remainingMinutes = 0;
  String _estimatedArrivalTime = '';

  @override
  void initState() {
    super.initState();
    _currentPosition = widget.initialPosition;
    _initTts();
    _initLiveTrackingAndRoute();
  }

  @override
  void dispose() {
    _positionSubscription?.cancel();
    _flutterTts.stop();
    super.dispose();
  }

  Future<void> _initTts() async {
    try {
      await _flutterTts.setLanguage("fr-FR");
      await _flutterTts.setSpeechRate(0.48);
      await _flutterTts.setVolume(1.0);
      await _flutterTts.setPitch(1.0);
    } catch (e) {
      debugPrint('⚠️ Erreur initialisation TTS: $e');
    }
  }

  Future<void> _speakInstruction(String text) async {
    if (_isVoiceMuted || text.isEmpty) return;
    try {
      await _flutterTts.stop();
      await _flutterTts.speak(text);
    } catch (e) {
      debugPrint('⚠️ Erreur lecture vocale: $e');
    }
  }

  Future<void> _initLiveTrackingAndRoute() async {
    if (_currentPosition == null) {
      final pos = await LocationService.getCurrentPosition();
      if (pos != null && mounted) {
        setState(() {
          _currentPosition = LatLng(pos.latitude, pos.longitude);
        });
      } else {
        _currentPosition = const LatLng(36.8905, 10.3084);
      }
    }

    await _fetchRoute();

    _positionSubscription = LocationService.getPositionStream().listen((pos) {
      if (!mounted) return;
      final newPos = LatLng(pos.latitude, pos.longitude);

      if (_currentPosition != null) {
        final heading = _calculateBearing(_currentPosition!, newPos);
        if (heading != 0) _currentHeading = heading;
      }

      setState(() {
        _currentPosition = newPos;
        _updateProgress();
      });

      _mapController.move(newPos, _currentZoom);
    });
  }

  Future<void> _fetchRoute() async {
    if (_currentPosition == null) return;
    setState(() => _isLoadingRoute = true);

    final start = _currentPosition!;
    final dest = LatLng(widget.place.latitude, widget.place.longitude);

    final url = Uri.parse(
      'https://router.project-osrm.org/route/v1/driving/'
      '${start.longitude},${start.latitude};${dest.longitude},${dest.latitude}'
      '?overview=full&geometries=geojson&steps=true',
    );

    try {
      final response = await http.get(url).timeout(const Duration(seconds: 6));
      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (data['routes'] != null && (data['routes'] as List).isNotEmpty) {
          final route = data['routes'][0];
          final geometry = route['geometry'];
          final coordinates = geometry['coordinates'] as List;

          final points = coordinates.map<LatLng>((coord) {
            return LatLng(
              (coord[1] as num).toDouble(),
              (coord[0] as num).toDouble(),
            );
          }).toList();

          final totalDistanceMeters = (route['distance'] as num).toDouble();
          final totalDurationSeconds = (route['duration'] as num).toDouble();

          final parsedSteps = _parseOsrmSteps(route['legs'][0]['steps'] as List);

          // Filtrage dynamique des POIs UNIQUEMENT sur ce trajet spécifique !
          final filtered = filterPoisOnSpecificRoute(
            allPois: kMasterTunisiaPois,
            start: start,
            dest: dest,
            routePoints: points,
            steps: parsedSteps,
          );

          if (mounted) {
            setState(() {
              _routePoints = points;
              _steps = parsedSteps;
              _poisStrictlyOnRoute = filtered;
              _remainingDistanceKm = totalDistanceMeters / 1000.0;
              _remainingMinutes = (totalDurationSeconds / 60.0).round().clamp(1, 999);
              _calculateEta();
              _isLoadingRoute = false;
            });

            if (_steps.isNotEmpty) {
              _speakInstruction(_steps.first.instructionFr);
            }

            _mapController.move(start, _currentZoom);
            return;
          }
        }
      }
    } catch (e) {
      debugPrint('⚠️ Erreur récupération route OSRM: $e');
    }

    _buildFallbackRoute(start, dest);
  }

  List<NavStep> _parseOsrmSteps(List stepsJson) {
    final List<NavStep> result = [];

    for (int i = 0; i < stepsJson.length; i++) {
      final s = stepsJson[i];
      final maneuver = s['maneuver'] ?? {};
      final type = maneuver['type'] as String? ?? 'turn';
      final modifier = maneuver['modifier'] as String?;
      final street = s['name'] as String? ?? '';
      final dist = (s['distance'] as num?)?.toDouble() ?? 0.0;
      final locationCoord = maneuver['location'] as List? ?? [0, 0];
      final loc = LatLng(
        (locationCoord[1] as num).toDouble(),
        (locationCoord[0] as num).toDouble(),
      );

      final nextStreet = (i + 1 < stepsJson.length)
          ? (stepsJson[i + 1]['name'] as String? ?? '')
          : '';

      final instruction = _translateToFrench(type, modifier, street, dist);
      final subInstruction = (nextStreet.isNotEmpty && nextStreet != street)
          ? 'Puis vers $nextStreet'
          : (modifier != null ? 'Puis continuer' : '');

      final icon = _getManeuverIcon(type, modifier);

      result.add(NavStep(
        instructionFr: instruction,
        subInstructionFr: subInstruction,
        streetName: street.isNotEmpty ? street : 'Voie principale',
        distanceMeters: dist,
        icon: icon,
        location: loc,
      ));
    }

    if (result.isEmpty) {
      result.add(NavStep(
        instructionFr: 'Prendre la direction sud-est vers ${widget.place.name}',
        subInstructionFr: 'Puis continuer tout droit',
        streetName: 'Direction ${widget.place.name}',
        distanceMeters: haversineDistanceKm(
              _currentPosition!.latitude,
              _currentPosition!.longitude,
              widget.place.latitude,
              widget.place.longitude,
            ) *
            1000,
        icon: Icons.navigation_rounded,
        location: _currentPosition!,
      ));
    }

    return result;
  }

  void _buildFallbackRoute(LatLng start, LatLng dest) {
    final distKm = haversineDistanceKm(
        start.latitude, start.longitude, dest.latitude, dest.longitude);

    final points = <LatLng>[
      start,
      LatLng(start.latitude + (dest.latitude - start.latitude) * 0.25,
          start.longitude + (dest.longitude - start.longitude) * 0.20),
      LatLng(start.latitude + (dest.latitude - start.latitude) * 0.50,
          start.longitude + (dest.longitude - start.longitude) * 0.60),
      LatLng(start.latitude + (dest.latitude - start.latitude) * 0.75,
          start.longitude + (dest.longitude - start.longitude) * 0.85),
      dest,
    ];

    final fallbackSteps = [
      NavStep(
        instructionFr: 'Prendre la direction sud-est sur نهج قابس',
        subInstructionFr: 'Puis vers نهج الكويت',
        streetName: 'نهج قابس',
        distanceMeters: distKm * 300,
        icon: Icons.arrow_upward_rounded,
        location: start,
      ),
      NavStep(
        instructionFr: 'Tourner à gauche sur نهج الكويت',
        subInstructionFr: 'Puis continuer sur Cheikh Taieb Sayala',
        streetName: 'نهج الكويت',
        distanceMeters: distKm * 400,
        icon: Icons.turn_left_rounded,
        location: points[1],
      ),
      NavStep(
        instructionFr: 'Continuer tout droit vers ${widget.place.name}',
        subInstructionFr: 'Dans 500m, arrivée',
        streetName: widget.place.name,
        distanceMeters: distKm * 300,
        icon: Icons.straight_rounded,
        location: points[3],
      ),
      NavStep(
        instructionFr: 'Vous êtes arrivé à destination',
        subInstructionFr: widget.place.name,
        streetName: widget.place.name,
        distanceMeters: 0,
        icon: Icons.flag_rounded,
        location: dest,
      ),
    ];

    final filtered = filterPoisOnSpecificRoute(
      allPois: kMasterTunisiaPois,
      start: start,
      dest: dest,
      routePoints: points,
      steps: fallbackSteps,
    );

    if (mounted) {
      setState(() {
        _routePoints = points;
        _steps = fallbackSteps;
        _poisStrictlyOnRoute = filtered;
        _remainingDistanceKm = double.parse(distKm.toStringAsFixed(1));
        _remainingMinutes = (distKm * 2.5).round().clamp(2, 999);
        _calculateEta();
        _isLoadingRoute = false;
      });

      _speakInstruction(_steps.first.instructionFr);
      _mapController.move(start, _currentZoom);
    }
  }

  String _translateToFrench(
      String type, String? modifier, String street, double distMeters) {
    String action;
    final streetLabel = (street.isNotEmpty && street.toLowerCase() != 'unnamed road')
        ? ' sur $street'
        : '';

    switch (type) {
      case 'depart':
        action = 'Prendre la direction sud-est$streetLabel';
        break;
      case 'turn':
        if (modifier == 'right') {
          action = 'Tourner à droite$streetLabel';
        } else if (modifier == 'left') {
          action = 'Tourner à gauche$streetLabel';
        } else if (modifier == 'slight right') {
          action = 'Prendre légèrement à droite$streetLabel';
        } else if (modifier == 'slight left') {
          action = 'Prendre légèrement à gauche$streetLabel';
        } else if (modifier == 'sharp right') {
          action = 'Tourner franchement à droite$streetLabel';
        } else if (modifier == 'sharp left') {
          action = 'Tourner franchement à gauche$streetLabel';
        } else {
          action = 'Tourner$streetLabel';
        }
        break;
      case 'roundabout':
      case 'rotary':
        action = 'Au rond-point, prendre la sortie$streetLabel';
        break;
      case 'arrive':
        action = 'Vous êtes arrivé à destination : ${widget.place.name}';
        break;
      case 'continue':
      case 'new name':
      default:
        action = 'Continuer$streetLabel';
        break;
    }
    return action;
  }

  IconData _getManeuverIcon(String type, String? modifier) {
    if (type == 'arrive') return Icons.flag_rounded;
    if (type == 'roundabout' || type == 'rotary') return Icons.roundabout_right_rounded;
    if (modifier == 'right' || modifier == 'sharp right') return Icons.turn_right_rounded;
    if (modifier == 'left' || modifier == 'sharp left') return Icons.turn_left_rounded;
    if (modifier == 'slight right') return Icons.turn_slight_right_rounded;
    if (modifier == 'slight left') return Icons.turn_slight_left_rounded;
    return Icons.arrow_upward_rounded;
  }

  void _updateProgress() {
    if (_steps.isEmpty || _currentPosition == null) return;

    final currentStep = _steps[_currentStepIndex];
    final distToStep = haversineDistanceKm(
          _currentPosition!.latitude,
          _currentPosition!.longitude,
          currentStep.location.latitude,
          currentStep.location.longitude,
        ) *
        1000;

    if (distToStep < 35 && _currentStepIndex < _steps.length - 1) {
      setState(() {
        _currentStepIndex++;
      });
      _speakInstruction(_steps[_currentStepIndex].instructionFr);
    }
  }

  void _calculateEta() {
    final now = DateTime.now().add(Duration(minutes: _remainingMinutes));
    final hours = now.hour.toString().padLeft(2, '0');
    final minutes = now.minute.toString().padLeft(2, '0');
    _estimatedArrivalTime = '$hours:$minutes';
  }

  double _calculateBearing(LatLng from, LatLng to) {
    final lat1 = from.latitude * math.pi / 180;
    final lon1 = from.longitude * math.pi / 180;
    final lat2 = to.latitude * math.pi / 180;
    final lon2 = to.longitude * math.pi / 180;

    final dLon = lon2 - lon1;
    final y = math.sin(dLon) * math.cos(lat2);
    final x = math.cos(lat1) * math.sin(lat2) -
        math.sin(lat1) * math.cos(lat2) * math.cos(dLon);

    final brng = math.atan2(y, x);
    return (brng * 180 / math.pi + 360) % 360;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // MODALE SIGNALER UN INCIDENT (Triangle jaune)
  // ───────────────────────────────────────────────────────────────────────────
  void _openReportHazardModal() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => ReportHazardSheet(
        onReport: (hazard) {
          setState(() {
            _reportedHazards.add(hazard);
          });
          _speakInstruction('Signalement enregistré : ${hazard.title}');
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Row(
                children: [
                  Icon(hazard.icon, color: Colors.white, size: 18),
                  const SizedBox(width: 8),
                  Text('Signalement : ${hazard.title}'),
                ],
              ),
              backgroundColor: const Color(0xFF1E222D),
              duration: const Duration(seconds: 3),
            ),
          );
        },
        currentPosition: _currentPosition ?? const LatLng(36.8905, 10.3084),
      ),
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // MODALE RECHERCHER SUR LE TRAJET (Uniquement les lieux sur le trajet actuel)
  // ───────────────────────────────────────────────────────────────────────────
  void _openSearchOnRouteModal() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) {
        return SearchOnRouteSheet(
          userPosition: _currentPosition ?? const LatLng(36.8905, 10.3084),
          destination: LatLng(widget.place.latitude, widget.place.longitude),
          destinationName: widget.place.name,
          routePois: _poisStrictlyOnRoute,
          onSelectPoi: (poi) {
            setState(() {
              _addedStops.add(poi);
              _remainingMinutes += 3;
              _calculateEta();
            });

            _speakInstruction('Arrêt ajouté : ${poi.name}');

            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text('Arrêt ajouté sur le trajet : ${poi.name} (${poi.detourTime})'),
                backgroundColor: const Color(0xFF046A52),
                duration: const Duration(seconds: 3),
              ),
            );

            _mapController.move(poi.location, 16.5);
          },
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final currentStep = _steps.isNotEmpty
        ? _steps[_currentStepIndex]
        : NavStep(
            instructionFr: 'Calcul de l\'itinéraire...',
            subInstructionFr: 'Patientez un instant',
            streetName: widget.place.name,
            distanceMeters: 0,
            icon: Icons.navigation_rounded,
            location: _currentPosition ?? const LatLng(36.8905, 10.3084),
          );

    return Scaffold(
      backgroundColor: _isDarkMode ? const Color(0xFF131927) : const Color(0xFFF1F5F9),
      body: Stack(
        children: [
          // ── 1. CARTE INTERACTIVE (Zoom, Pan, Rotation, Noms des rues visibles à 100%) ──
          FlutterMap(
            mapController: _mapController,
            options: MapOptions(
              initialCenter: _currentPosition ??
                  LatLng(widget.place.latitude, widget.place.longitude),
              initialZoom: _currentZoom,
              minZoom: 3.0,
              maxZoom: 19.0,
              interactionOptions: const InteractionOptions(
                flags: InteractiveFlag.all,
              ),
              onPositionChanged: (pos, hasGesture) {
                if (pos.zoom != null) _currentZoom = pos.zoom!;
              },
            ),
            children: [
              TileLayer(
                urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                userAgentPackageName: 'com.example.safetrip_mobile',
                tileBuilder: (context, tileWidget, tile) {
                  if (!_isDarkMode) {
                    return tileWidget; // Mode clair : noms de rues nets et détaillés !
                  }
                  return ColorFiltered(
                    colorFilter: const ColorFilter.matrix(<double>[
                      -0.78, 0, 0, 0, 220,
                      0, -0.78, 0, 0, 225,
                      0, 0, -0.72, 0, 240,
                      0, 0, 0, 1, 0,
                    ]),
                    child: tileWidget,
                  );
                },
              ),

              // Tracé routier lumineux
              if (_routePoints.isNotEmpty)
                PolylineLayer(
                  polylines: [
                    Polyline(
                      points: _routePoints,
                      strokeWidth: 9.0,
                      color: _isDarkMode
                          ? const Color(0xFF003D5C)
                          : const Color(0xFF0284C7).withOpacity(0.5),
                    ),
                    Polyline(
                      points: _routePoints,
                      strokeWidth: 6.0,
                      color: const Color(0xFF00B4D8),
                    ),
                  ],
                ),

              // Marqueurs : Voiture + Lieux strictement sur ce trajet + Destination
              MarkerLayer(
                markers: [
                  // Marqueur Destination finale
                  Marker(
                    point: LatLng(widget.place.latitude, widget.place.longitude),
                    width: 48,
                    height: 48,
                    child: Container(
                      decoration: BoxDecoration(
                        color: Colors.redAccent,
                        shape: BoxShape.circle,
                        boxShadow: [
                          BoxShadow(
                            color: Colors.red.withOpacity(0.5),
                            blurRadius: 10,
                            spreadRadius: 2,
                          ),
                        ],
                      ),
                      child: const Icon(
                        Icons.location_on_rounded,
                        color: Colors.white,
                        size: 30,
                      ),
                    ),
                  ),

                  // Arrêts ajoutés
                  for (final stop in _addedStops)
                    Marker(
                      point: stop.location,
                      width: 44,
                      height: 44,
                      child: Container(
                        decoration: BoxDecoration(
                          color: const Color(0xFFF59E0B),
                          shape: BoxShape.circle,
                          border: Border.all(color: Colors.white, width: 2),
                          boxShadow: const [
                            BoxShadow(color: Colors.black45, blurRadius: 6),
                          ],
                        ),
                        child: Icon(
                          _getIconForCategory(stop.category),
                          color: Colors.white,
                          size: 22,
                        ),
                      ),
                    ),

                  // Signalements d'incidents sur la route
                  for (final hazard in _reportedHazards)
                    Marker(
                      point: hazard.location,
                      width: 44,
                      height: 44,
                      child: Container(
                        decoration: BoxDecoration(
                          color: hazard.bgColor,
                          shape: BoxShape.circle,
                          border: Border.all(color: Colors.white, width: 2.5),
                          boxShadow: [
                            BoxShadow(
                              color: hazard.bgColor.withOpacity(0.5),
                              blurRadius: 10,
                              spreadRadius: 2,
                            ),
                          ],
                        ),
                        child: Icon(
                          hazard.icon,
                          color: Colors.white,
                          size: 22,
                        ),
                      ),
                    ),

                  // Lieux sur le trajet actuel (POIs)
                  if (_showSurroundingPois)
                    for (final poi in _poisStrictlyOnRoute)
                      Marker(
                        point: poi.location,
                        width: 36,
                        height: 36,
                        child: GestureDetector(
                          onTap: () {
                            setState(() {
                              _selectedPoiOnMap = poi;
                            });
                          },
                          child: Container(
                            decoration: BoxDecoration(
                              color: _getCategoryColor(poi.category),
                              shape: BoxShape.circle,
                              border: Border.all(color: Colors.white, width: 1.5),
                              boxShadow: const [
                                BoxShadow(color: Colors.black38, blurRadius: 4),
                              ],
                            ),
                            child: Icon(
                              _getIconForCategory(poi.category),
                              color: Colors.white,
                              size: 18,
                            ),
                          ),
                        ),
                      ),

                  // Véhicule GPS
                  if (_currentPosition != null)
                    Marker(
                      point: _currentPosition!,
                      width: 150,
                      height: 120,
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: _isDarkMode
                                  ? const Color(0xFF2C3246)
                                  : Colors.white,
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(
                                color: _isDarkMode
                                    ? const Color(0xFF4A5568)
                                    : const Color(0xFFCBD5E1),
                                width: 1.2,
                              ),
                              boxShadow: const [
                                BoxShadow(
                                  color: Colors.black26,
                                  blurRadius: 6,
                                ),
                              ],
                            ),
                            child: Text(
                              currentStep.streetName,
                              style: TextStyle(
                                color: _isDarkMode ? Colors.white : const Color(0xFF1E293B),
                                fontSize: 11,
                                fontWeight: FontWeight.bold,
                              ),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Transform.rotate(
                            angle: _currentHeading * math.pi / 180,
                            child: Stack(
                              alignment: Alignment.center,
                              children: [
                                Container(
                                  width: 44,
                                  height: 44,
                                  decoration: BoxDecoration(
                                    shape: BoxShape.circle,
                                    boxShadow: [
                                      BoxShadow(
                                        color: const Color(0xFF00E5FF)
                                            .withOpacity(0.6),
                                        blurRadius: 16,
                                        spreadRadius: 4,
                                      ),
                                    ],
                                  ),
                                ),
                                Container(
                                  width: 32,
                                  height: 48,
                                  decoration: BoxDecoration(
                                    color: Colors.white,
                                    borderRadius: BorderRadius.circular(9),
                                    border: Border.all(
                                      color: const Color(0xFF1E293B),
                                      width: 2,
                                    ),
                                    boxShadow: const [
                                      BoxShadow(
                                        color: Colors.black45,
                                        blurRadius: 4,
                                      ),
                                    ],
                                  ),
                                  child: Column(
                                    children: [
                                      Container(
                                        margin: const EdgeInsets.only(top: 8),
                                        height: 8,
                                        width: 22,
                                        decoration: BoxDecoration(
                                          color: const Color(0xFF38BDF8),
                                          borderRadius:
                                              BorderRadius.circular(3),
                                        ),
                                      ),
                                      const Spacer(),
                                      Container(
                                        margin: const EdgeInsets.only(bottom: 6),
                                        height: 6,
                                        width: 20,
                                        decoration: BoxDecoration(
                                          color: const Color(0xFF0284C7),
                                          borderRadius:
                                              BorderRadius.circular(2),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                ],
              ),
            ],
          ),

          // ── 2. BANNIÈRE SUPÉRIEURE VERT FONCÉ ──
          PositionBar(
            instruction: currentStep.instructionFr,
            subInstruction: currentStep.subInstructionFr,
            icon: currentStep.icon,
          ),

          // ── 3. BOUTONS FLOTTANTS SUR LA DROITE ──
          Positioned(
            right: 16,
            top: 170,
            child: Column(
              children: [
                _buildCircularButton(
                  icon: Icons.explore_rounded,
                  color: Colors.redAccent,
                  onTap: () {
                    _mapController.rotate(0.0);
                  },
                ),
                const SizedBox(height: 10),
                _buildCircularButton(
                  icon: Icons.search_rounded,
                  color: const Color(0xFF00E5FF),
                  onTap: _openSearchOnRouteModal,
                ),
                const SizedBox(height: 10),
                _buildCircularButton(
                  icon: _isDarkMode ? Icons.wb_sunny_rounded : Icons.nightlight_round,
                  color: _isDarkMode ? Colors.amber : Colors.indigo,
                  onTap: () {
                    setState(() {
                      _isDarkMode = !_isDarkMode;
                    });
                  },
                ),
                const SizedBox(height: 10),
                _buildCircularButton(
                  icon: _showSurroundingPois ? Icons.visibility_rounded : Icons.visibility_off_rounded,
                  color: _showSurroundingPois ? Colors.tealAccent : Colors.grey,
                  onTap: () {
                    setState(() {
                      _showSurroundingPois = !_showSurroundingPois;
                    });
                  },
                ),
                const SizedBox(height: 10),
                _buildCircularButton(
                  icon: _isVoiceMuted
                      ? Icons.volume_off_rounded
                      : Icons.volume_up_rounded,
                  color: _isVoiceMuted ? Colors.grey : const Color(0xFF00E5FF),
                  onTap: () {
                    setState(() {
                      _isVoiceMuted = !_isVoiceMuted;
                    });
                    if (!_isVoiceMuted) {
                      _speakInstruction(currentStep.instructionFr);
                    }
                  },
                ),
                const SizedBox(height: 10),
                _buildCircularButton(
                  icon: Icons.add_rounded,
                  onTap: () {
                    setState(() {
                      _currentZoom = (_currentZoom + 1.0).clamp(3.0, 19.0);
                    });
                    _mapController.move(_mapController.camera.center, _currentZoom);
                  },
                ),
                const SizedBox(height: 10),
                _buildCircularButton(
                  icon: Icons.remove_rounded,
                  onTap: () {
                    setState(() {
                      _currentZoom = (_currentZoom - 1.0).clamp(3.0, 19.0);
                    });
                    _mapController.move(_mapController.camera.center, _currentZoom);
                  },
                ),
                const SizedBox(height: 10),
                // Bouton Signaler (triangle jaune ⚠️)
                GestureDetector(
                  onTap: _openReportHazardModal,
                  child: Container(
                    width: 48,
                    height: 48,
                    decoration: BoxDecoration(
                      color: const Color(0xFF1A1F2C).withOpacity(0.92),
                      shape: BoxShape.circle,
                      border: Border.all(color: const Color(0xFFF59E0B), width: 2),
                      boxShadow: const [
                        BoxShadow(
                          color: Colors.black38,
                          blurRadius: 6,
                          offset: Offset(0, 2),
                        ),
                      ],
                    ),
                    child: const Icon(
                      Icons.warning_amber_rounded,
                      color: Color(0xFFF59E0B),
                      size: 24,
                    ),
                  ),
                ),
              ],
            ),
          ),

          // ── 4. POPUP DU LIEU SÉLECTIONNÉ ──
          if (_selectedPoiOnMap != null)
            Positioned(
              left: 20,
              right: 20,
              bottom: 125,
              child: Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: const Color(0xFF1E222D),
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: const Color(0xFF3B82F6), width: 1.5),
                  boxShadow: const [
                    BoxShadow(color: Colors.black54, blurRadius: 10, offset: Offset(0, 3)),
                  ],
                ),
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: _getCategoryColor(_selectedPoiOnMap!.category),
                        shape: BoxShape.circle,
                      ),
                      child: Icon(
                        _getIconForCategory(_selectedPoiOnMap!.category),
                        color: Colors.white,
                        size: 20,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            _selectedPoiOnMap!.name,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 14,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          Text(
                            '${_selectedPoiOnMap!.address} · ${_selectedPoiOnMap!.detourTime}',
                            style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 11),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                      ),
                    ),
                    ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF046A52),
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      onPressed: () {
                        final poi = _selectedPoiOnMap!;
                        setState(() {
                          _addedStops.add(poi);
                          _selectedPoiOnMap = null;
                        });
                        _speakInstruction('Arrêt ajouté : ${poi.name}');
                      },
                      child: const Text('Ajouter', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                    ),
                    IconButton(
                      icon: const Icon(Icons.close_rounded, color: Colors.grey, size: 20),
                      onPressed: () => setState(() => _selectedPoiOnMap = null),
                    ),
                  ],
                ),
              ),
            ),

          // ── 5. BOUTON RECENTRER ──
          Positioned(
            left: 16,
            bottom: 120,
            child: ElevatedButton.icon(
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF1E222D),
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(22),
                  side: const BorderSide(color: Color(0xFF374151)),
                ),
                elevation: 4,
              ),
              icon: const Icon(Icons.navigation_rounded, size: 16),
              label: const Text(
                'Recentrer',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
              ),
              onPressed: () {
                if (_currentPosition != null) {
                  _mapController.move(_currentPosition!, 17.0);
                }
              },
            ),
          ),

          // ── 6. BANDEAU INFÉRIEUR ──
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
              decoration: const BoxDecoration(
                color: Color(0xFF11141D),
                borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black54,
                    blurRadius: 16,
                    offset: Offset(0, -3),
                  ),
                ],
              ),
              child: SafeArea(
                top: false,
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Row(
                            children: [
                              Text(
                                '$_remainingMinutes min',
                                style: const TextStyle(
                                  color: Color(0xFF4ADE80),
                                  fontSize: 24,
                                  fontWeight: FontWeight.w900,
                                ),
                              ),
                              const SizedBox(width: 8),
                              const Icon(
                                Icons.eco_rounded,
                                color: Color(0xFF4ADE80),
                                size: 20,
                              ),
                            ],
                          ),
                          const SizedBox(height: 2),
                          Text(
                            '${_remainingDistanceKm.toStringAsFixed(1)} km · $_estimatedArrivalTime',
                            style: const TextStyle(
                              color: Color(0xFF94A3B8),
                              fontSize: 14,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Container(
                      margin: const EdgeInsets.only(right: 12),
                      decoration: const BoxDecoration(
                        color: Color(0xFF1E222D),
                        shape: BoxShape.circle,
                      ),
                      child: IconButton(
                        icon: const Icon(
                          Icons.auto_awesome_rounded,
                          color: Color(0xFF38BDF8),
                        ),
                        onPressed: () {
                          _speakInstruction(currentStep.instructionFr);
                        },
                      ),
                    ),
                    ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFFEF4444),
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(
                            horizontal: 24, vertical: 14),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(22),
                        ),
                        elevation: 0,
                      ),
                      child: const Text(
                        'Quitter',
                        style: TextStyle(
                          fontWeight: FontWeight.bold,
                          fontSize: 15,
                        ),
                      ),
                      onPressed: () {
                        _flutterTts.stop();
                        Navigator.pop(context);
                        widget.onNavigationFinished?.call();
                      },
                    ),
                  ],
                ),
              ),
            ),
          ),

          if (_isLoadingRoute)
            Container(
              color: Colors.black45,
              child: const Center(
                child: CircularProgressIndicator(color: Color(0xFF00E5FF)),
              ),
            ),
        ],
      ),
    );
  }

  IconData _getIconForCategory(String category) {
    switch (category) {
      case 'gas':
        return Icons.local_gas_station_rounded;
      case 'restaurant':
        return Icons.restaurant_rounded;
      case 'cafe':
        return Icons.local_cafe_rounded;
      case 'grocery':
        return Icons.shopping_cart_rounded;
      case 'rest_area':
        return Icons.wc_rounded;
      case 'hotel':
        return Icons.hotel_rounded;
      default:
        return Icons.place_rounded;
    }
  }

  Color _getCategoryColor(String category) {
    switch (category) {
      case 'gas':
        return const Color(0xFF3B82F6);
      case 'restaurant':
        return const Color(0xFFEF4444);
      case 'cafe':
        return const Color(0xFF8B5CF6);
      case 'grocery':
        return const Color(0xFF10B981);
      case 'rest_area':
        return const Color(0xFF06B6D4);
      case 'hotel':
        return const Color(0xFFF59E0B);
      default:
        return Colors.teal;
    }
  }

  Widget _buildCircularButton({
    required IconData icon,
    Color color = Colors.white,
    required VoidCallback onTap,
  }) {
    return Container(
      decoration: BoxDecoration(
        color: const Color(0xFF1A1F2C).withOpacity(0.92),
        shape: BoxShape.circle,
        border: Border.all(color: const Color(0xFF334155), width: 1),
        boxShadow: const [
          BoxShadow(
            color: Colors.black38,
            blurRadius: 6,
            offset: Offset(0, 2),
          ),
        ],
      ),
      child: IconButton(
        icon: Icon(icon, color: color, size: 22),
        onPressed: onTap,
      ),
    );
  }
}

/// Widget Bannière supérieure verte d'instructions
class PositionBar extends StatelessWidget {
  final String instruction;
  final String subInstruction;
  final IconData icon;

  const PositionBar({
    super.key,
    required this.instruction,
    required this.subInstruction,
    required this.icon,
  });

  @override
  Widget build(BuildContext context) {
    return Positioned(
      top: 0,
      left: 0,
      right: 0,
      child: SafeArea(
        bottom: false,
        child: Container(
          margin: const EdgeInsets.all(12),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          decoration: BoxDecoration(
            color: const Color(0xFF046A52),
            borderRadius: BorderRadius.circular(18),
            boxShadow: const [
              BoxShadow(
                color: Colors.black45,
                blurRadius: 10,
                offset: Offset(0, 4),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                children: [
                  Icon(icon, color: Colors.white, size: 36),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Text(
                      instruction,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                        height: 1.2,
                      ),
                    ),
                  ),
                ],
              ),
              if (subInstruction.isNotEmpty) ...[
                const SizedBox(height: 8),
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: const Color(0xFF034E3C),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Text(
                    subInstruction,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// FEUILLE MODALE : RECHERCHER SUR LE TRAJET (Filtrée dynamiquement sur ce trajet)
// ─────────────────────────────────────────────────────────────────────────────
class SearchOnRouteSheet extends StatefulWidget {
  final LatLng userPosition;
  final LatLng destination;
  final String destinationName;
  final List<RoutePoi> routePois;
  final Function(RoutePoi) onSelectPoi;

  const SearchOnRouteSheet({
    super.key,
    required this.userPosition,
    required this.destination,
    required this.destinationName,
    required this.routePois,
    required this.onSelectPoi,
  });

  @override
  State<SearchOnRouteSheet> createState() => _SearchOnRouteSheetState();
}

class _SearchOnRouteSheetState extends State<SearchOnRouteSheet> {
  final TextEditingController _searchCtrl = TextEditingController();
  String? _selectedCategory;
  String _searchQuery = '';

  @override
  Widget build(BuildContext context) {
    // Lieux filtrés strictement sur le trajet de la destination sélectionnée
    List<RoutePoi> filteredPois = [];

    if (_searchQuery.trim().isNotEmpty) {
      filteredPois = widget.routePois.where((p) {
        return p.name.toLowerCase().contains(_searchQuery.toLowerCase()) ||
            p.address.toLowerCase().contains(_searchQuery.toLowerCase());
      }).toList();
    } else if (_selectedCategory != null) {
      filteredPois =
          widget.routePois.where((p) => p.category == _selectedCategory).toList();
    }

    return Container(
      height: MediaQuery.of(context).size.height * 0.88,
      decoration: const BoxDecoration(
        color: Color(0xFF16181F),
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Center(
            child: Container(
              margin: const EdgeInsets.only(top: 10, bottom: 8),
              width: 38,
              height: 4,
              decoration: BoxDecoration(
                color: Colors.white24,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          ),

          // ── BARRE DE RECHERCHE ──
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            child: Row(
              children: [
                IconButton(
                  icon: const Icon(Icons.arrow_back_ios_new_rounded,
                      color: Colors.white, size: 20),
                  onPressed: () {
                    Navigator.pop(context);
                  },
                ),
                Expanded(
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14),
                    height: 48,
                    decoration: BoxDecoration(
                      color: const Color(0xFF242731),
                      borderRadius: BorderRadius.circular(24),
                      border: Border.all(color: const Color(0xFF383C4A)),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _searchCtrl,
                            style: const TextStyle(
                                color: Colors.white, fontSize: 15),
                            decoration: InputDecoration(
                              hintText: 'Rechercher vers ${widget.destinationName}',
                              hintStyle: const TextStyle(
                                  color: Color(0xFF8E95A5), fontSize: 14),
                              border: InputBorder.none,
                              isDense: true,
                            ),
                            onChanged: (val) {
                              setState(() {
                                _searchQuery = val;
                                _selectedCategory = null;
                              });
                            },
                          ),
                        ),
                        if (_searchQuery.isNotEmpty)
                          IconButton(
                            icon: const Icon(Icons.clear_rounded,
                                color: Colors.grey, size: 18),
                            onPressed: () {
                              _searchCtrl.clear();
                              setState(() {
                                _searchQuery = '';
                              });
                            },
                          ),
                        const Icon(Icons.mic_rounded,
                            color: Colors.white70, size: 22),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Sous-titre indicatif de la destination
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 4),
            child: Row(
              children: [
                const Icon(Icons.alt_route_rounded, size: 14, color: Color(0xFF10B981)),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    'Lieux trouvés le long du trajet vers ${widget.destinationName}',
                    style: const TextStyle(color: Color(0xFF10B981), fontSize: 12, fontWeight: FontWeight.w600),
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 6),

          // ── GRILLE DES 6 CATÉGORIES ──
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              children: [
                _buildCategoryCard(
                  title: 'Stations-service',
                  icon: Icons.local_gas_station_rounded,
                  categoryKey: 'gas',
                ),
                const SizedBox(width: 8),
                _buildCategoryCard(
                  title: 'Restaurants',
                  icon: Icons.restaurant_rounded,
                  categoryKey: 'restaurant',
                ),
                const SizedBox(width: 8),
                _buildCategoryCard(
                  title: 'Cafés',
                  icon: Icons.local_cafe_rounded,
                  categoryKey: 'cafe',
                ),
              ],
            ),
          ),
          const SizedBox(height: 8),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              children: [
                _buildCategoryCard(
                  title: 'Supérettes',
                  icon: Icons.shopping_cart_rounded,
                  categoryKey: 'grocery',
                ),
                const SizedBox(width: 8),
                _buildCategoryCard(
                  title: 'Aires de repos',
                  icon: Icons.wc_rounded,
                  categoryKey: 'rest_area',
                ),
                const SizedBox(width: 8),
                _buildCategoryCard(
                  title: 'Hôtels',
                  icon: Icons.hotel_rounded,
                  categoryKey: 'hotel',
                ),
              ],
            ),
          ),

          const SizedBox(height: 16),
          const Divider(color: Color(0xFF262A36), height: 1),

          // ── RÉSULTATS DYNAMIQUES DU TRAJET OU SECTION RÉCENT ──
          Expanded(
            child: _selectedCategory != null || _searchQuery.isNotEmpty
                ? _buildCategoryResultsList(filteredPois)
                : _buildRecentSection(widget.routePois),
          ),
        ],
      ),
    );
  }

  Widget _buildCategoryCard({
    required String title,
    required IconData icon,
    required String categoryKey,
  }) {
    final isSelected = _selectedCategory == categoryKey;

    return Expanded(
      child: GestureDetector(
        onTap: () {
          setState(() {
            _selectedCategory = isSelected ? null : categoryKey;
            _searchQuery = '';
            _searchCtrl.clear();
          });
        },
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 4),
          decoration: BoxDecoration(
            color: isSelected ? const Color(0xFF046A52) : const Color(0xFF222631),
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: isSelected ? const Color(0xFF10B981) : const Color(0xFF2D3242),
              width: 1.2,
            ),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, color: Colors.white, size: 24),
              const SizedBox(height: 6),
              Text(
                title,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                ),
                textAlign: TextAlign.center,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildRecentSection(List<RoutePoi> poisOnRoute) {
    // Si aucun lieu sur le trajet, message clair
    if (poisOnRoute.isEmpty) {
      return Center(
        child: Text(
          'Recherche en cours sur le trajet vers ${widget.destinationName}...',
          style: const TextStyle(color: Colors.grey, fontSize: 13),
        ),
      );
    }

    // Afficher les premiers lieux que le voyageur va croiser sur sa route
    final samplePois = poisOnRoute.take(4).toList();

    return ListView(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'Sur votre route (${widget.destinationName})',
              style: const TextStyle(
                color: Colors.white,
                fontSize: 14,
                fontWeight: FontWeight.bold,
              ),
            ),
            const Icon(Icons.near_me_rounded, color: Color(0xFF10B981), size: 18),
          ],
        ),
        const SizedBox(height: 12),

        for (final p in samplePois)
          _buildRecentItem(
            poi: p,
          ),
      ],
    );
  }

  Widget _buildRecentItem({required RoutePoi poi}) {
    return InkWell(
      onTap: () {
        widget.onSelectPoi(poi);
        Navigator.pop(context);
      },
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 10),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              margin: const EdgeInsets.only(top: 2),
              padding: const EdgeInsets.all(8),
              decoration: const BoxDecoration(
                color: Color(0xFF262A36),
                shape: BoxShape.circle,
              ),
              child: Icon(_getCategoryIcon(poi.category),
                  color: const Color(0xFF00E5FF), size: 20),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    poi.name,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 15,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    poi.address,
                    style: const TextStyle(
                      color: Color(0xFF94A3B8),
                      fontSize: 12,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    '${poi.status} · ${poi.detourTime}',
                    style: TextStyle(
                      color: poi.statusColor,
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF046A52),
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                minimumSize: Size.zero,
                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
              onPressed: () {
                widget.onSelectPoi(poi);
                Navigator.pop(context);
              },
              child: const Text('Ajouter', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildCategoryResultsList(List<RoutePoi> pois) {
    if (pois.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.search_off_rounded, color: Colors.grey, size: 48),
            const SizedBox(height: 12),
            Text(
              'Aucun endroit de cette catégorie sur le trajet vers ${widget.destinationName}',
              style: const TextStyle(color: Colors.grey, fontSize: 13),
              textAlign: TextAlign.center,
            ),
          ],
        ),
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: pois.length,
      separatorBuilder: (_, __) =>
          const Divider(color: Color(0xFF262A36), height: 16),
      itemBuilder: (context, index) {
        final poi = pois[index];
        return InkWell(
          onTap: () {
            widget.onSelectPoi(poi);
            Navigator.pop(context);
          },
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFF262A36),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Icon(
                  _getCategoryIcon(poi.category),
                  color: const Color(0xFF00E5FF),
                  size: 24,
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      poi.name,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 15,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      poi.address,
                      style: const TextStyle(
                        color: Color(0xFF94A3B8),
                        fontSize: 12,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 2),
                    Row(
                      children: [
                        Text(
                          poi.status,
                          style: TextStyle(
                            color: poi.statusColor,
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(width: 8),
                        const Icon(Icons.star_rounded,
                            color: Colors.amber, size: 14),
                        const SizedBox(width: 2),
                        Text(
                          poi.rating.toString(),
                          style: const TextStyle(
                            color: Colors.white70,
                            fontSize: 11,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    poi.detourTime,
                    style: const TextStyle(
                      color: Color(0xFF4ADE80),
                      fontSize: 12,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 4),
                  ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF046A52),
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(
                          horizontal: 10, vertical: 6),
                      minimumSize: Size.zero,
                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                      elevation: 0,
                    ),
                    onPressed: () {
                      widget.onSelectPoi(poi);
                      Navigator.pop(context);
                    },
                    child: const Text(
                      'Ajouter',
                      style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold),
                    ),
                  ),
                ],
              ),
            ],
          ),
        );
      },
    );
  }

  IconData _getCategoryIcon(String cat) {
    switch (cat) {
      case 'gas':
        return Icons.local_gas_station_rounded;
      case 'restaurant':
        return Icons.restaurant_rounded;
      case 'cafe':
        return Icons.local_cafe_rounded;
      case 'grocery':
        return Icons.shopping_cart_rounded;
      case 'rest_area':
        return Icons.wc_rounded;
      case 'hotel':
        return Icons.hotel_rounded;
      default:
        return Icons.place_rounded;
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// MODÈLE SIGNALEMENT D'INCIDENT
// ─────────────────────────────────────────────────────────────────────────────
class HazardReport {
  final String id;
  final String title;
  final IconData icon;
  final Color bgColor;
  final LatLng location;
  final DateTime timestamp;

  HazardReport({
    required this.id,
    required this.title,
    required this.icon,
    required this.bgColor,
    required this.location,
    required this.timestamp,
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// FEUILLE MODALE : SIGNALER UN INCIDENT (⚠️)
// ─────────────────────────────────────────────────────────────────────────────
class ReportHazardSheet extends StatelessWidget {
  final Function(HazardReport) onReport;
  final LatLng currentPosition;

  const ReportHazardSheet({
    super.key,
    required this.onReport,
    required this.currentPosition,
  });

  static const List<Map<String, dynamic>> _hazardItems = [
    {
      'title': 'Envoyer des\ncommentaires',
      'icon': Icons.auto_awesome_rounded,
      'bgColor': Color(0xFF1E222D),
      'borderGradient': true,
    },
    {
      'title': 'Accident',
      'icon': Icons.car_crash_rounded,
      'bgColor': Color(0xFFEF4444),
      'borderGradient': false,
    },
    {
      'title': 'Ralentissement',
      'icon': Icons.traffic_rounded,
      'bgColor': Color(0xFFEF4444),
      'borderGradient': false,
    },
    {
      'title': 'Police',
      'icon': Icons.local_police_rounded,
      'bgColor': Color(0xFF3B82F6),
      'borderGradient': false,
    },
    {
      'title': 'Travaux',
      'icon': Icons.construction_rounded,
      'bgColor': Color(0xFFF59E0B),
      'borderGradient': false,
    },
    {
      'title': 'Voie fermée',
      'icon': Icons.block_rounded,
      'bgColor': Color(0xFFF59E0B),
      'borderGradient': false,
    },
    {
      'title': 'Objet sur route',
      'icon': Icons.warning_rounded,
      'bgColor': Color(0xFFF59E0B),
      'borderGradient': false,
    },
  ];

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: Color(0xFF16181F),
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 32),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Poignée
          Center(
            child: Container(
              width: 40,
              height: 4,
              decoration: BoxDecoration(
                color: Colors.white24,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          ),
          const SizedBox(height: 16),

          // En-tête
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: const [
                  Text(
                    'Signaler',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 22,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  SizedBox(height: 4),
                  Text(
                    'N\'appuyez qu\'une fois en sécurité',
                    style: TextStyle(color: Color(0xFF94A3B8), fontSize: 13),
                  ),
                ],
              ),
              GestureDetector(
                onTap: () => Navigator.pop(context),
                child: Container(
                  padding: const EdgeInsets.all(8),
                  decoration: const BoxDecoration(
                    color: Color(0xFF2C313E),
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(Icons.close_rounded, color: Colors.white, size: 20),
                ),
              ),
            ],
          ),

          const SizedBox(height: 24),

          // Grille 2 colonnes
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              mainAxisSpacing: 12,
              crossAxisSpacing: 12,
              childAspectRatio: 1.6,
            ),
            itemCount: _hazardItems.length,
            itemBuilder: (context, index) {
              final item = _hazardItems[index];
              final bool hasGradientBorder = item['borderGradient'] as bool;
              final Color bgColor = item['bgColor'] as Color;
              final IconData icon = item['icon'] as IconData;
              final String title = item['title'] as String;

              final cardContent = GestureDetector(
                onTap: () {
                  final hazard = HazardReport(
                    id: '${DateTime.now().millisecondsSinceEpoch}_$index',
                    title: title.replaceAll('\n', ' '),
                    icon: icon,
                    bgColor: hasGradientBorder ? const Color(0xFF3B82F6) : bgColor,
                    location: currentPosition,
                    timestamp: DateTime.now(),
                  );
                  Navigator.pop(context);
                  onReport(hazard);
                },
                child: Container(
                  decoration: BoxDecoration(
                    color: const Color(0xFF1E222D),
                    borderRadius: BorderRadius.circular(18),
                    border: hasGradientBorder
                        ? null
                        : Border.all(color: const Color(0xFF2D3242), width: 1),
                  ),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Container(
                        width: 44,
                        height: 44,
                        decoration: BoxDecoration(
                          color: hasGradientBorder ? Colors.black : bgColor,
                          shape: BoxShape.circle,
                        ),
                        child: Icon(
                          icon,
                          color: hasGradientBorder ? const Color(0xFF38BDF8) : Colors.white,
                          size: 24,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        title,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 12,
                          fontWeight: FontWeight.bold,
                        ),
                        textAlign: TextAlign.center,
                        maxLines: 2,
                      ),
                    ],
                  ),
                ),
              );

              if (hasGradientBorder) {
                return Container(
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [
                        Color(0xFFEF4444),
                        Color(0xFF8B5CF6),
                        Color(0xFF3B82F6),
                        Color(0xFF10B981),
                      ],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    borderRadius: BorderRadius.circular(19),
                  ),
                  padding: const EdgeInsets.all(2),
                  child: cardContent,
                );
              }

              return cardContent;
            },
          ),
        ],
      ),
    );
  }
}
