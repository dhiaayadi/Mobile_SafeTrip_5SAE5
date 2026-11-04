import 'dart:convert';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:latlong2/latlong.dart';
import '../../../../services/location_service.dart';
import '../models/place.dart';
import 'navigation_screen.dart';

/// Modèle d'étape légère pour la prévisualisation de l'itinéraire
class PreviewStep {
  final String instructionFr;
  final String distanceLabel;
  final IconData icon;

  const PreviewStep({
    required this.instructionFr,
    required this.distanceLabel,
    required this.icon,
  });
}

/// Écran de prévisualisation de l'itinéraire (liste des étapes + bouton Démarrer)
/// Ressemble à la capture Google Maps : Voiture / Piéton / Modes + liste des étapes
class RoutePreviewScreen extends StatefulWidget {
  final Place place;

  const RoutePreviewScreen({super.key, required this.place});

  @override
  State<RoutePreviewScreen> createState() => _RoutePreviewScreenState();
}

class _RoutePreviewScreenState extends State<RoutePreviewScreen> {
  LatLng? _userPosition;
  List<PreviewStep> _steps = [];
  double _totalDistanceKm = 0;
  int _carMinutes = 0;
  int _walkMinutes = 0;
  bool _isLoading = true;
  int _selectedMode = 0; // 0=voiture, 1=vélo, 2=marche

  @override
  void initState() {
    super.initState();
    _loadRoute();
  }

  Future<void> _loadRoute() async {
    setState(() => _isLoading = true);

    final pos = await LocationService.getCurrentPosition();
    final userLat = pos?.latitude ?? 36.8905;
    final userLng = pos?.longitude ?? 10.3084;

    if (mounted) {
      setState(() {
        _userPosition = LatLng(userLat, userLng);
      });
    }

    final destLat = widget.place.latitude;
    final destLng = widget.place.longitude;

    final url = Uri.parse(
      'https://router.project-osrm.org/route/v1/driving/'
      '$userLng,$userLat;$destLng,$destLat'
      '?overview=false&steps=true',
    );

    try {
      final response = await http.get(url).timeout(const Duration(seconds: 7));
      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (data['routes'] != null && (data['routes'] as List).isNotEmpty) {
          final route = data['routes'][0];
          final distM = (route['distance'] as num).toDouble();
          final durS = (route['duration'] as num).toDouble();
          final stepsRaw = route['legs'][0]['steps'] as List;

          final parsed = _parseSteps(stepsRaw, destLat, destLng);

          if (mounted) {
            setState(() {
              _steps = parsed;
              _totalDistanceKm = distM / 1000.0;
              _carMinutes = (durS / 60.0).round().clamp(1, 999);
              _walkMinutes = (_totalDistanceKm * 12).round().clamp(1, 999);
              _isLoading = false;
            });
          }
          return;
        }
      }
    } catch (e) {
      debugPrint('OSRM preview error: $e');
    }

    // Fallback
    final distKm = _haversine(userLat, userLng, destLat, destLng);
    if (mounted) {
      setState(() {
        _totalDistanceKm = distKm;
        _carMinutes = (distKm * 3).round().clamp(1, 999) + 2;
        _walkMinutes = (distKm * 12).round().clamp(1, 999);
        _steps = _fallbackSteps(distKm);
        _isLoading = false;
      });
    }
  }

  List<PreviewStep> _parseSteps(List stepsJson, double destLat, double destLng) {
    final result = <PreviewStep>[];

    for (int i = 0; i < stepsJson.length; i++) {
      final s = stepsJson[i];
      final maneuver = s['maneuver'] ?? {};
      final type = maneuver['type'] as String? ?? 'turn';
      final modifier = maneuver['modifier'] as String?;
      final street = s['name'] as String? ?? '';
      final dist = (s['distance'] as num?)?.toDouble() ?? 0.0;

      if (dist < 5 && type != 'arrive' && type != 'depart') continue;

      result.add(PreviewStep(
        instructionFr: _toFr(type, modifier, street, dist),
        distanceLabel: _formatDist(dist),
        icon: _iconFor(type, modifier),
      ));
    }

    if (result.isEmpty) {
      result.addAll(_fallbackSteps(_totalDistanceKm));
    }

    return result;
  }

  List<PreviewStep> _fallbackSteps(double distKm) {
    return [
      PreviewStep(
        instructionFr: 'Votre position',
        distanceLabel: '',
        icon: Icons.my_location_rounded,
      ),
      PreviewStep(
        instructionFr: 'Prendre la direction sud-est',
        distanceLabel: '60 mètres',
        icon: Icons.arrow_upward_rounded,
      ),
      PreviewStep(
        instructionFr: 'Tourner à droite',
        distanceLabel: '800 mètres',
        icon: Icons.turn_right_rounded,
      ),
      PreviewStep(
        instructionFr: 'Continuer vers ${widget.place.name}',
        distanceLabel: '${(distKm * 0.7).toStringAsFixed(1)} km',
        icon: Icons.straight_rounded,
      ),
      PreviewStep(
        instructionFr: 'Vous êtes arrivé à destination : ${widget.place.name}',
        distanceLabel: '',
        icon: Icons.flag_rounded,
      ),
    ];
  }

  String _toFr(String type, String? modifier, String street, double dist) {
    final s = (street.isNotEmpty && street.toLowerCase() != 'unnamed road')
        ? ' sur $street'
        : '';
    switch (type) {
      case 'depart':
        return 'Votre position';
      case 'arrive':
        return 'Vous êtes arrivé à destination : ${widget.place.name}';
      case 'turn':
        if (modifier == 'right') return 'Tourner à droite$s';
        if (modifier == 'left') return 'Tourner à gauche$s';
        if (modifier == 'slight right') return 'Prendre légèrement à droite$s';
        if (modifier == 'slight left') return 'Prendre légèrement à gauche$s';
        if (modifier == 'sharp right') return 'Prendre complètement à droite$s';
        if (modifier == 'sharp left') return 'Prendre complètement à gauche$s';
        return 'Tourner$s';
      case 'roundabout':
      case 'rotary':
        return 'Au rond-point, prendre la sortie$s';
      case 'fork':
        if (modifier == 'right') return 'Prendre la bretelle vers${s.isEmpty ? " la droite" : s}';
        return 'Prendre la bretelle$s';
      case 'merge':
        return 'Prendre vers${s.isEmpty ? " la voie" : s} légèrement à droite';
      case 'off ramp':
      case 'on ramp':
        return 'Prendre la sortie en direction$s';
      case 'continue':
      case 'new name':
      default:
        return 'Continuer$s';
    }
  }

  String _formatDist(double meters) {
    if (meters <= 0) return '';
    if (meters < 1000) return '${meters.round()} mètres';
    return '${(meters / 1000).toStringAsFixed(1)} kilomètres';
  }

  IconData _iconFor(String type, String? modifier) {
    if (type == 'arrive') return Icons.flag_rounded;
    if (type == 'depart') return Icons.my_location_rounded;
    if (type == 'roundabout' || type == 'rotary') return Icons.roundabout_right_rounded;
    if (type == 'fork' || type == 'off ramp' || type == 'on ramp') return Icons.turn_slight_right_rounded;
    if (modifier == 'right' || modifier == 'sharp right') return Icons.turn_right_rounded;
    if (modifier == 'left' || modifier == 'sharp left') return Icons.turn_left_rounded;
    if (modifier == 'slight right') return Icons.turn_slight_right_rounded;
    if (modifier == 'slight left') return Icons.turn_slight_left_rounded;
    return Icons.arrow_upward_rounded;
  }

  double _haversine(double lat1, double lon1, double lat2, double lon2) {
    const r = 6371.0;
    final dLat = (lat2 - lat1) * math.pi / 180;
    final dLon = (lon2 - lon1) * math.pi / 180;
    final a = math.sin(dLat / 2) * math.sin(dLat / 2) +
        math.cos(lat1 * math.pi / 180) *
            math.cos(lat2 * math.pi / 180) *
            math.sin(dLon / 2) *
            math.sin(dLon / 2);
    return r * 2 * math.asin(math.sqrt(a));
  }

  void _startNavigation() {
    Navigator.pushReplacement(
      context,
      MaterialPageRoute(
        builder: (_) => NavigationScreen(
          place: widget.place,
          initialPosition: _userPosition,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final distLabel = _totalDistanceKm < 1
        ? '${(_totalDistanceKm * 1000).round()} m'
        : '${_totalDistanceKm.toStringAsFixed(1)} km';

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded, color: Colors.black87),
          onPressed: () => Navigator.pop(context),
        ),
        title: Text(
          widget.place.name,
          style: const TextStyle(
            color: Colors.black87,
            fontSize: 16,
            fontWeight: FontWeight.bold,
          ),
          overflow: TextOverflow.ellipsis,
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.tune_rounded, color: Colors.black54),
            onPressed: () {},
          ),
          IconButton(
            icon: const Icon(Icons.ios_share_rounded, color: Colors.black54),
            onPressed: () {},
          ),
          IconButton(
            icon: const Icon(Icons.close_rounded, color: Colors.black54),
            onPressed: () => Navigator.pop(context),
          ),
        ],
      ),
      body: Column(
        children: [
          // ── En-tête "Voiture" avec modes de transport ──
          Container(
            color: Colors.white,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Padding(
                  padding: EdgeInsets.fromLTRB(20, 4, 20, 0),
                  child: Text(
                    'Voiture',
                    style: TextStyle(
                      fontSize: 22,
                      fontWeight: FontWeight.bold,
                      color: Colors.black87,
                    ),
                  ),
                ),

                // Modes de transport (tabs)
                Padding(
                  padding: const EdgeInsets.fromLTRB(12, 8, 12, 0),
                  child: SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: [
                        _buildModeTab(
                          icon: Icons.directions_car_rounded,
                          label: _isLoading ? '...' : '$_carMinutes min',
                          index: 0,
                          color: Colors.teal,
                        ),
                        _buildModeTab(
                          icon: Icons.directions_bike_rounded,
                          label: _isLoading ? '...' : '${(_carMinutes * 1.2).round()} min',
                          index: 1,
                          color: Colors.blue,
                        ),
                        _buildModeTab(
                          icon: Icons.directions_bus_rounded,
                          label: '—',
                          index: 2,
                          color: Colors.orange,
                        ),
                        _buildModeTab(
                          icon: Icons.directions_walk_rounded,
                          label: _isLoading ? '...' : '${_walkMinutes ~/ 60} h ${_walkMinutes % 60}',
                          index: 3,
                          color: Colors.green,
                        ),
                        _buildModeTab(
                          icon: Icons.flight_rounded,
                          label: '—',
                          index: 4,
                          color: Colors.purple,
                        ),
                      ],
                    ),
                  ),
                ),

                const Divider(height: 1, thickness: 1, color: Color(0xFFE5E7EB)),
              ],
            ),
          ),

          // ── Liste des étapes ──
          Expanded(
            child: _isLoading
                ? const Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        CircularProgressIndicator(color: Colors.teal),
                        SizedBox(height: 16),
                        Text(
                          'Calcul de l\'itinéraire...',
                          style: TextStyle(color: Colors.grey, fontSize: 14),
                        ),
                      ],
                    ),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.only(bottom: 16),
                    itemCount: _steps.length,
                    itemBuilder: (context, index) {
                      final step = _steps[index];
                      final isFirst = index == 0;
                      final isLast = index == _steps.length - 1;

                      return _buildStepTile(step, isFirst, isLast, index);
                    },
                  ),
          ),

          // ── Bandeau inférieur : distance + boutons ──
          Container(
            decoration: const BoxDecoration(
              color: Colors.white,
              boxShadow: [
                BoxShadow(color: Colors.black12, blurRadius: 8, offset: Offset(0, -2)),
              ],
            ),
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
            child: SafeArea(
              top: false,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  // Distance totale
                  if (!_isLoading)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const Icon(Icons.route_rounded, color: Colors.teal, size: 18),
                          const SizedBox(width: 6),
                          Text(
                            '$distLabel · $_carMinutes min en voiture',
                            style: const TextStyle(
                              color: Colors.black54,
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ),

                  // Boutons d'action
                  Row(
                    children: [
                      // Démarrer
                      Expanded(
                        flex: 3,
                        child: ElevatedButton.icon(
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF00897B),
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 15),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(28),
                            ),
                            elevation: 0,
                          ),
                          icon: const Icon(Icons.navigation_rounded, size: 20),
                          label: const Text(
                            'Démarrer',
                            style: TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 15,
                            ),
                          ),
                          onPressed: _startNavigation,
                        ),
                      ),
                      const SizedBox(width: 10),

                      // Ajouter des étapes
                      Expanded(
                        flex: 2,
                        child: OutlinedButton.icon(
                          style: OutlinedButton.styleFrom(
                            foregroundColor: const Color(0xFF00897B),
                            side: const BorderSide(color: Color(0xFF00897B), width: 1.5),
                            padding: const EdgeInsets.symmetric(vertical: 15),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(28),
                            ),
                          ),
                          icon: const Icon(Icons.add_location_alt_rounded, size: 18),
                          label: const Text(
                            'Ajouter des étapes',
                            style: TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 12,
                            ),
                          ),
                          onPressed: () {
                            // Démarre la navigation et ouvre la recherche sur le trajet
                            _startNavigation();
                          },
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildModeTab({
    required IconData icon,
    required String label,
    required int index,
    required Color color,
  }) {
    final isSelected = _selectedMode == index;
    final isDisabled = label == '—';

    return GestureDetector(
      onTap: isDisabled ? null : () => setState(() => _selectedMode = index),
      child: Container(
        margin: const EdgeInsets.only(right: 4),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
        decoration: BoxDecoration(
          border: Border(
            bottom: BorderSide(
              color: isSelected ? color : Colors.transparent,
              width: 3,
            ),
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              icon,
              size: 18,
              color: isDisabled
                  ? Colors.grey.shade300
                  : isSelected
                      ? color
                      : Colors.black54,
            ),
            const SizedBox(width: 6),
            Text(
              label,
              style: TextStyle(
                fontSize: 13,
                fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                color: isDisabled
                    ? Colors.grey.shade300
                    : isSelected
                        ? color
                        : Colors.black54,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStepTile(PreviewStep step, bool isFirst, bool isLast, int index) {
    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Colonne indicateur (icône + ligne verticale)
          SizedBox(
            width: 56,
            child: Column(
              children: [
                const SizedBox(height: 16),
                Container(
                  width: 36,
                  height: 36,
                  decoration: BoxDecoration(
                    color: isFirst
                        ? Colors.blue.shade100
                        : isLast
                            ? Colors.red.shade100
                            : Colors.grey.shade100,
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    step.icon,
                    size: 18,
                    color: isFirst
                        ? Colors.blue
                        : isLast
                            ? Colors.red
                            : Colors.black54,
                  ),
                ),
                if (!isLast)
                  Expanded(
                    child: Container(
                      width: 2,
                      color: Colors.grey.shade200,
                      margin: const EdgeInsets.symmetric(vertical: 4),
                    ),
                  ),
              ],
            ),
          ),

          // Contenu de l'étape
          Expanded(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(8, 14, 16, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    step.instructionFr,
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: isFirst || isLast
                          ? FontWeight.bold
                          : FontWeight.w500,
                      color: Colors.black87,
                      height: 1.3,
                    ),
                  ),
                  if (step.distanceLabel.isNotEmpty) ...[
                    const SizedBox(height: 6),
                    Text(
                      step.distanceLabel,
                      style: TextStyle(
                        fontSize: 12,
                        color: Colors.grey.shade500,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                  const SizedBox(height: 14),
                  if (!isLast)
                    Divider(height: 1, color: Colors.grey.shade100),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

