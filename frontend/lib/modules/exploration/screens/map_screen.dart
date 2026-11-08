import 'dart:async';
import 'dart:math' as math;
import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:geolocator/geolocator.dart';
import 'package:latlong2/latlong.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:android_intent_plus/android_intent.dart';
import '../models/place.dart';
import '../../../services/location_service.dart';
import 'navigation_screen.dart';
import 'route_preview_screen.dart';

/// Écran de carte interactive – Module 2 GPS & Itinéraire
/// Affiche la carte OpenStreetMap, la position réelle et dynamique du voyageur,
/// les marqueurs des lieux et l'itinéraire en ligne droite (polyline).
/// Se met à jour automatiquement en temps réel à chaque déplacement !
class MapScreen extends StatefulWidget {
  final Place place;

  const MapScreen({super.key, required this.place});

  @override
  State<MapScreen> createState() => _MapScreenState();
}

class _MapScreenState extends State<MapScreen> {
  final MapController _mapController = MapController();

  LatLng? _userPosition; // Vraie position GPS actuelle du voyageur
  StreamSubscription<Position>? _positionSubscription;
  bool _isLocating = true;
  double? _realDistanceKm;
  int? _walkMinutes;
  int? _carMinutes;

  @override
  void initState() {
    super.initState();
    _initLiveLocation();
  }

  @override
  void dispose() {
    _positionSubscription?.cancel();
    super.dispose();
  }

  /// Initialise la position GPS et s'abonne aux déplacements en temps réel
  Future<void> _initLiveLocation() async {
    setState(() => _isLocating = true);

    // 1. Récupération immédiate de la position actuelle
    final position = await LocationService.getCurrentPosition(
      timeLimit: const Duration(seconds: 5),
    );

    if (position != null && mounted) {
      _applyNewPosition(position.latitude, position.longitude);
    } else if (mounted) {
      setState(() {
        _isLocating = false;
      });
      _mapController.move(
          LatLng(widget.place.latitude, widget.place.longitude), 14.0);
    }

    // 2. Écoute en continu : chaque fois que l'émulateur ou le téléphone bouge,
    // la nouvelle position est mise à jour automatiquement !
    _positionSubscription = LocationService.getPositionStream().listen(
      (newPos) {
        if (mounted) {
          debugPrint('🔄 Position mise à jour en direct : ${newPos.latitude}, ${newPos.longitude}');
          _applyNewPosition(newPos.latitude, newPos.longitude, moveCamera: false);
        }
      },
      onError: (err) {
        debugPrint('Erreur stream GPS: $err');
      },
    );

    // 3. Affiche automatiquement le bottom sheet
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _showItineraryBottomSheet();
    });
  }

  /// Applique les nouvelles coordonnées GPS reçues (dynamique)
  void _applyNewPosition(double userLat, double userLng, {bool moveCamera = true}) {
    final distKm = _haversineKm(
        userLat, userLng, widget.place.latitude, widget.place.longitude);

    setState(() {
      _userPosition = LatLng(userLat, userLng);
      _realDistanceKm = double.parse(distKm.toStringAsFixed(2));
      _walkMinutes = (distKm * 12).round().clamp(1, 9999);
      _carMinutes = (distKm * 3).round().clamp(1, 9999) + 2;
      _isLocating = false;
    });

    if (moveCamera) {
      final midLat = (userLat + widget.place.latitude) / 2;
      final midLng = (userLng + widget.place.longitude) / 2;
      _mapController.move(LatLng(midLat, midLng), _autoZoom(distKm));
    }
  }

  /// Zoom automatique selon la distance
  double _autoZoom(double distKm) {
    if (distKm < 0.5) return 16.0;
    if (distKm < 2.0) return 14.5;
    if (distKm < 5.0) return 13.0;
    if (distKm < 20.0) return 11.5;
    if (distKm < 100.0) return 9.0;
    return 6.0;
  }

  /// Formule de Haversine pour calculer la distance GPS en km
  double _haversineKm(double lat1, double lng1, double lat2, double lng2) {
    const r = 6371.0;
    final dLat = _toRad(lat2 - lat1);
    final dLng = _toRad(lng2 - lng1);
    final a = math.pow(math.sin(dLat / 2), 2) +
        math.cos(_toRad(lat1)) *
            math.cos(_toRad(lat2)) *
            math.pow(math.sin(dLng / 2), 2);
    return r * 2 * math.asin(math.sqrt(a));
  }

  double _toRad(double deg) => deg * math.pi / 180.0;

  /// Lance l'écran de guidage GPS réel avec turn-by-turn et voix en français (Style GPS réel)
  void _startTurnByTurnNavigation() {
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => NavigationScreen(
          place: widget.place,
          initialPosition: _userPosition,
        ),
      ),
    );
  }

  /// Ouvre la navigation vers la destination dans Chrome.
  /// Utilise OpenStreetMap (OSRM) pour éviter la redirection automatique de
  /// Google Maps web vers l'app native Maps hors-ligne de l'émulateur.
  Future<void> _openGoogleMaps() async {
    final lat = widget.place.latitude;
    final lng = widget.place.longitude;
    final userLat = _userPosition?.latitude;
    final userLng = _userPosition?.longitude;

    // OpenStreetMap itinéraire voiture : ne redirige JAMAIS vers une app native
    // Fonctionne 100% dans Chrome même sans compte Google
    final String navUrl = (userLat != null && userLng != null)
        ? 'https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=$userLat%2C$userLng%3B$lat%2C$lng'
        : 'https://www.openstreetmap.org/?mlat=$lat&mlon=$lng&zoom=15';

    bool opened = false;

    // Stratégie 1 : AndroidIntent → force Chrome (package com.android.chrome)
    try {
      final intent = AndroidIntent(
        action: 'action_view',
        data: navUrl,
        package: 'com.android.chrome',
      );
      await intent.launch();
      opened = true;
      debugPrint('✅ Navigation OpenStreetMap ouverte dans Chrome');
    } catch (e) {
      debugPrint('⚠️ Chrome non disponible: $e');
    }

    // Stratégie 2 : Navigateur par défaut
    if (!opened) {
      try {
        await launchUrl(Uri.parse(navUrl), mode: LaunchMode.externalApplication);
        opened = true;
      } catch (e) {
        debugPrint('⚠️ Erreur navigateur: $e');
      }
    }

    if (!opened && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Navigation non disponible. Utilisez la carte ci-dessus.'),
          backgroundColor: Colors.orange,
          duration: Duration(seconds: 3),
        ),
      );
    }
  }

  /// Bottom sheet avec les informations d'itinéraire
  void _showItineraryBottomSheet() {
    final place = widget.place;
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setSheetState) {
            return Container(
              decoration: const BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
              ),
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 32),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Handle bar
                  Center(
                    child: Container(
                      width: 40,
                      height: 4,
                      decoration: BoxDecoration(
                        color: Colors.grey.shade300,
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),

                  // Nom + catégorie du lieu
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: _categoryColor(place.type).withValues(alpha: 0.12),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Icon(
                          _categoryIcon(place.type),
                          color: _categoryColor(place.type),
                          size: 22,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              place.name,
                              style: const TextStyle(
                                fontWeight: FontWeight.bold,
                                fontSize: 16,
                              ),
                            ),
                            Text(
                              place.address,
                              style: TextStyle(
                                  color: Colors.grey.shade600, fontSize: 12),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),

                  // Informations GPS + distance
                  if (_isLocating)
                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 8),
                      child: Row(
                        children: [
                          SizedBox(
                              width: 16,
                              height: 16,
                              child: CircularProgressIndicator(strokeWidth: 2)),
                          SizedBox(width: 10),
                          Text('Localisation GPS en cours...',
                              style: TextStyle(color: Colors.grey)),
                        ],
                      ),
                    )
                  else
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: Colors.teal.shade50,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Column(
                        children: [
                          // Catégorie + note
                          Row(
                            children: [
                              const Icon(Icons.place_rounded,
                                  size: 16, color: Colors.teal),
                              const SizedBox(width: 6),
                              Text(
                                _categoryLabel(place.type),
                                style: const TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w600,
                                  color: Colors.teal,
                                ),
                              ),
                              const Spacer(),
                              const Icon(Icons.star_rounded,
                                  size: 16, color: Colors.amber),
                              const SizedBox(width: 2),
                              Text(
                                place.rating.toStringAsFixed(1),
                                style: const TextStyle(
                                    fontWeight: FontWeight.bold, fontSize: 13),
                              ),
                            ],
                          ),
                          const Divider(height: 16),

                          // Distance réelle calculée
                          if (_realDistanceKm != null) ...[
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                const Row(
                                  children: [
                                    Icon(Icons.near_me_rounded,
                                        size: 17, color: Colors.teal),
                                    SizedBox(width: 6),
                                    Text('Distance réelle',
                                        style: TextStyle(fontSize: 13)),
                                  ],
                                ),
                                Text(
                                  '${_realDistanceKm!.toStringAsFixed(2)} km',
                                  style: const TextStyle(
                                      fontWeight: FontWeight.bold, fontSize: 13),
                                ),
                              ],
                            ),
                            const Divider(height: 12),
                          ],

                          // À pied
                          if (_walkMinutes != null && _realDistanceKm! < 50)
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                const Row(
                                  children: [
                                    Icon(Icons.directions_walk_rounded,
                                        size: 17, color: Colors.teal),
                                    SizedBox(width: 6),
                                    Text('À pied',
                                        style: TextStyle(fontSize: 13)),
                                  ],
                                ),
                                Text(
                                  '~$_walkMinutes min',
                                  style: const TextStyle(
                                      fontWeight: FontWeight.bold, fontSize: 13),
                                ),
                              ],
                            ),

                          if (_walkMinutes != null && _realDistanceKm! < 50)
                            const Divider(height: 12),

                          // En voiture
                          if (_carMinutes != null)
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                const Row(
                                  children: [
                                    Icon(Icons.directions_car_rounded,
                                        size: 17, color: Colors.teal),
                                    SizedBox(width: 6),
                                    Text('En voiture / taxi',
                                        style: TextStyle(fontSize: 13)),
                                  ],
                                ),
                                Text(
                                  '~$_carMinutes min',
                                  style: const TextStyle(
                                      fontWeight: FontWeight.bold, fontSize: 13),
                                ),
                              ],
                            ),

                          if (_realDistanceKm == null)
                            const Text(
                              'GPS non disponible sur l\'appareil.',
                              style: TextStyle(fontSize: 12, color: Colors.grey),
                              textAlign: TextAlign.center,
                            ),
                        ],
                      ),
                    ),
                  const SizedBox(height: 16),

                  // Coordonnées GPS du lieu
                  Row(
                    children: [
                      const Icon(Icons.gps_fixed_rounded,
                          size: 14, color: Colors.blueGrey),
                      const SizedBox(width: 4),
                      Text(
                        'GPS Lieu : ${widget.place.latitude.toStringAsFixed(4)}, ${widget.place.longitude.toStringAsFixed(4)}',
                        style: TextStyle(
                            fontSize: 11, color: Colors.grey.shade500),
                      ),
                      const Spacer(),
                      if (_userPosition != null)
                        Text(
                          'Moi : ${_userPosition!.latitude.toStringAsFixed(3)}, ${_userPosition!.longitude.toStringAsFixed(3)}',
                          style: TextStyle(
                              fontSize: 11, color: Colors.teal.shade700, fontWeight: FontWeight.w600),
                        ),
                    ],
                  ),
                  const SizedBox(height: 20),

                  // Bouton Démarrer la navigation GPS (Style réel avec guidage vocal)
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF046A52), // Vert navigation
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 16),
                        shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(16)),
                        elevation: 4,
                      ),
                      icon: const Icon(Icons.navigation_rounded, size: 24),
                      label: const Text(
                        'Démarrer (Guidage Vocal)',
                        style:
                            TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                      ),
                      onPressed: () {
                        Navigator.pop(ctx);
                        _startTurnByTurnNavigation();
                      },
                    ),
                  ),
                  const SizedBox(height: 10),

                  // Option secondaire : ouvrir dans le navigateur externe
                  Center(
                    child: TextButton.icon(
                      icon: const Icon(Icons.open_in_browser_rounded, size: 16),
                      label: const Text(
                        'Ouvrir sur le web (OpenStreetMap)',
                        style: TextStyle(fontSize: 12, color: Colors.blueGrey),
                      ),
                      onPressed: () {
                        Navigator.pop(ctx);
                        _openGoogleMaps();
                      },
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final placeLatLng = LatLng(widget.place.latitude, widget.place.longitude);

    return Scaffold(
      appBar: AppBar(
        title: Text(
          widget.place.name,
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
          overflow: TextOverflow.ellipsis,
        ),
        backgroundColor: Colors.white,
        foregroundColor: const Color(0xFF1E293B),
        elevation: 0,
        actions: [
          IconButton(
            tooltip: 'Recentrer',
            icon: const Icon(Icons.my_location_rounded, color: Colors.teal),
            onPressed: () {
              if (_userPosition != null) {
                _mapController.move(_userPosition!, 15.0);
              } else {
                _initLiveLocation();
              }
            },
          ),
          IconButton(
            tooltip: 'Démarrer la navigation',
            icon: const Icon(Icons.navigation_rounded, color: Colors.teal),
            onPressed: _startTurnByTurnNavigation,
          ),
        ],
      ),
      body: Stack(
        children: [
          // ── CARTE ──────────────────────────────────────────────────────────
          FlutterMap(
            mapController: _mapController,
            options: MapOptions(
              initialCenter: placeLatLng,
              initialZoom: 14.0,
            ),
            children: [
              // Tuiles OpenStreetMap
              TileLayer(
                urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                userAgentPackageName: 'com.safetrip.mobile',
              ),

              // Polyline itinéraire entre la position actuelle du voyageur et le lieu
              if (_userPosition != null)
                PolylineLayer(
                  polylines: [
                    Polyline(
                      points: [_userPosition!, placeLatLng],
                      color: Colors.teal,
                      strokeWidth: 4.0,
                    ),
                  ],
                ),

              // Marqueurs
              MarkerLayer(
                markers: [
                  // Marqueur du lieu (destination)
                  Marker(
                    point: placeLatLng,
                    width: 50,
                    height: 60,
                    child: _buildDestinationMarker(),
                  ),

                  // Marqueur position réelle voyageur (dynamique en temps réel)
                  if (_userPosition != null)
                    Marker(
                      point: _userPosition!,
                      width: 44,
                      height: 44,
                      child: _buildUserMarker(),
                    ),
                ],
              ),
            ],
          ),

          // ── INDICATEUR DE CHARGEMENT GPS ──────────────────────────────────
          if (_isLocating)
            Positioned(
              top: 16,
              left: 0,
              right: 0,
              child: Center(
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(20),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.1),
                        blurRadius: 8,
                        offset: const Offset(0, 2),
                      ),
                    ],
                  ),
                  child: const Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      SizedBox(
                        width: 14,
                        height: 14,
                        child: CircularProgressIndicator(
                            strokeWidth: 2, color: Colors.teal),
                      ),
                      SizedBox(width: 8),
                      Text('GPS en direct...',
                          style: TextStyle(fontSize: 13, color: Colors.teal)),
                    ],
                  ),
                ),
              ),
            ),

          // ── BOUTONS FLOTTANTS (Itinéraire + Ma position) ───────────────────
          Positioned(
            bottom: 24,
            left: 20,
            right: 20,
            child: Row(
              children: [
                Expanded(
                  child: ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.teal,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(16)),
                      elevation: 4,
                    ),
                    icon: const Icon(Icons.alt_route_rounded),
                    label: const Text(
                      '🧭 Voir l\'itinéraire',
                      style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                    ),
                    onPressed: () {
                      Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (_) => RoutePreviewScreen(place: widget.place),
                        ),
                      );
                    },
                  ),
                ),
                const SizedBox(width: 10),
                FloatingActionButton(
                  heroTag: 'recenter_fab',
                  mini: false,
                  backgroundColor: Colors.white,
                  foregroundColor: Colors.teal,
                  tooltip: 'Me localiser',
                  onPressed: () {
                    if (_userPosition != null) {
                      _mapController.move(_userPosition!, 15.0);
                    } else {
                      _initLiveLocation();
                    }
                  },
                  child: const Icon(Icons.gps_fixed_rounded),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildDestinationMarker() {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 40,
          height: 40,
          decoration: BoxDecoration(
            color: Colors.teal,
            shape: BoxShape.circle,
            border: Border.all(color: Colors.white, width: 2.5),
            boxShadow: [
              BoxShadow(
                color: Colors.teal.withValues(alpha: 0.4),
                blurRadius: 8,
                offset: const Offset(0, 3),
              ),
            ],
          ),
          child: Icon(
            _categoryIcon(widget.place.type),
            color: Colors.white,
            size: 20,
          ),
        ),
        CustomPaint(
          size: const Size(12, 8),
          painter: _TrianglePainter(color: Colors.teal),
        ),
      ],
    );
  }

  Widget _buildUserMarker() {
    return Container(
      width: 44,
      height: 44,
      decoration: BoxDecoration(
        color: Colors.blue,
        shape: BoxShape.circle,
        border: Border.all(color: Colors.white, width: 3),
        boxShadow: [
          BoxShadow(
            color: Colors.blue.withValues(alpha: 0.4),
            blurRadius: 10,
            spreadRadius: 2,
          ),
        ],
      ),
      child: const Icon(Icons.person_pin_circle_rounded,
          color: Colors.white, size: 24),
    );
  }

  IconData _categoryIcon(String type) {
    switch (type.toLowerCase()) {
      case 'hotel':
        return Icons.hotel_rounded;
      case 'restaurant':
        return Icons.restaurant_rounded;
      case 'pharmacie':
        return Icons.local_pharmacy_rounded;
      case 'hopital':
        return Icons.local_hospital_rounded;
      case 'commissariat':
        return Icons.local_police_rounded;
      case 'site_touristique':
        return Icons.account_balance_rounded;
      case 'commerce':
        return Icons.shopping_bag_rounded;
      default:
        return Icons.place_rounded;
    }
  }

  Color _categoryColor(String type) {
    switch (type.toLowerCase()) {
      case 'hotel':
        return Colors.indigo;
      case 'restaurant':
        return Colors.orange;
      case 'pharmacie':
        return Colors.green;
      case 'hopital':
        return Colors.red;
      case 'commissariat':
        return Colors.blue;
      case 'site_touristique':
        return Colors.purple;
      case 'commerce':
        return Colors.teal;
      default:
        return Colors.blueGrey;
    }
  }

  String _categoryLabel(String type) {
    switch (type.toLowerCase()) {
      case 'hotel':
        return 'Hôtel';
      case 'restaurant':
        return 'Restaurant';
      case 'pharmacie':
        return 'Pharmacie';
      case 'hopital':
        return 'Hôpital / Clinique';
      case 'commissariat':
        return 'Commissariat';
      case 'site_touristique':
        return 'Site Touristique';
      case 'commerce':
        return 'Commerce';
      default:
        return type;
    }
  }
}

/// Peint le triangle (pointe) sous le marqueur de destination
class _TrianglePainter extends CustomPainter {
  final Color color;
  _TrianglePainter({required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()..color = color;
    final path = ui.Path()
      ..moveTo(0, 0)
      ..lineTo(size.width, 0)
      ..lineTo(size.width / 2, size.height)
      ..close();
    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(_TrianglePainter oldDelegate) => oldDelegate.color != color;
}
