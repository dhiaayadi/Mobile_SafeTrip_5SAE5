import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import '../models/module4_models.dart';
import '../services/module4_api_service.dart';
import '../services/location_service.dart';
import '../widgets/custom_bottom_nav_bar.dart';
import 'my_itineraries_screen.dart';
import '../widgets/safetrip_background.dart';

class ItineraryPlannerScreen extends StatefulWidget {
  final List<String>? initialSelectedActivityIds;
  final String? initialPlaceId;
  final dynamic initialPlace;

  const ItineraryPlannerScreen({
    super.key,
    this.initialSelectedActivityIds,
    this.initialPlaceId,
    this.initialPlace,
  });

  @override
  State<ItineraryPlannerScreen> createState() => _ItineraryPlannerScreenState();
}

class _ItineraryPlannerScreenState extends State<ItineraryPlannerScreen> {
  final _primaryColor = const Color(0xFF1a2a5e);
  final _accentColor = const Color(0xFF22d3ee);

  List<ActivityModel> _allActivities = [];
  final Set<String> _selectedActivityIds = {};
  bool _isLoadingActivities = true;
  bool _isGenerating = false;
  bool _isSaving = false;
  bool _isSaved = false;

  TimeOfDay _startTime = const TimeOfDay(hour: 9, minute: 0);
  TimeOfDay? _endTime = const TimeOfDay(hour: 18, minute: 0);
  final _startLocationController = TextEditingController(text: 'Hôtel');
  String _transportMode = 'car';
  double? _userLat;
  double? _userLng;

  DayPlanModel? _generatedPlan;

  @override
  void initState() {
    super.initState();
    if (widget.initialSelectedActivityIds != null) {
      _selectedActivityIds.addAll(widget.initialSelectedActivityIds!);
    }
    if (widget.initialPlaceId != null && widget.initialPlaceId!.isNotEmpty) {
      _selectedActivityIds.add(widget.initialPlaceId!);
    }
    if (widget.initialPlace != null && widget.initialPlace.id != null) {
      _selectedActivityIds.add(widget.initialPlace.id.toString());
    }
    _loadData();
  }

  Future<void> _loadData() async {
    try {
      final activities = await Module4ApiService.getActivities();
      if (mounted) {
        setState(() {
          _allActivities = List.from(activities);
          // Si un lieu initial est transmis et n'est pas encore dans la liste, on l'ajoute
          if (widget.initialPlace != null) {
            final p = widget.initialPlace;
            final pid = p.id.toString();
            final exists = _allActivities.any((a) => a.id == pid);
            if (!exists) {
              _allActivities.insert(
                0,
                ActivityModel(
                  id: pid,
                  name: p.name ?? 'Lieu sélectionné',
                  description: (p.description ?? '') as String,
                  category: (p.type ?? 'culture') as String,
                  location: p.address as String?,
                  latitude: p.latitude is double ? p.latitude as double : double.tryParse('${p.latitude}'),
                  longitude: p.longitude is double ? p.longitude as double : double.tryParse('${p.longitude}'),
                  imageUrl: p.imageUrl as String?,
                  averageRating: p.rating is double ? p.rating as double : (double.tryParse('${p.rating}') ?? 0.0),
                  totalReviews: p.reviewsCount is int ? p.reviewsCount as int : (int.tryParse('${p.reviewsCount}') ?? 0),
                  tags: [],
                ),
              );
            }
          }
          _isLoadingActivities = false;
        });
      }
    } catch (_) {
      if (mounted) {
        setState(() => _isLoadingActivities = false);
      }
    }
  }

  Future<void> _useCurrentLocation() async {
    try {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Recherche de votre position GPS...'), duration: Duration(seconds: 1)),
      );
      final position = await LocationService.getCurrentPosition();
      if (position != null && mounted) {
        setState(() {
          _userLat = position.latitude;
          _userLng = position.longitude;
          _startLocationController.text = 'Ma position GPS (${position.latitude.toStringAsFixed(3)}, ${position.longitude.toStringAsFixed(3)})';
        });
      } else if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Position GPS indisponible ou permission refusée.')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Erreur GPS: $e')),
        );
      }
    }
  }

  String _formatTimeOfDay(TimeOfDay tod) {
    final h = tod.hour.toString().padLeft(2, '0');
    final m = tod.minute.toString().padLeft(2, '0');
    return '$h:$m';
  }

  Future<void> _pickStartTime() async {
    final picked = await showTimePicker(
      context: context,
      initialTime: _startTime,
    );
    if (picked != null) {
      setState(() => _startTime = picked);
    }
  }

  Future<void> _pickEndTime() async {
    final picked = await showTimePicker(
      context: context,
      initialTime: _endTime ?? const TimeOfDay(hour: 18, minute: 0),
    );
    if (picked != null) {
      setState(() => _endTime = picked);
    }
  }

  Future<void> _generatePlan() async {
    if (_selectedActivityIds.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Veuillez sélectionner au moins une activité.'),
          backgroundColor: Colors.orange,
        ),
      );
      return;
    }

    setState(() => _isGenerating = true);
    try {
      final plan = await Module4ApiService.generateItineraryPlan(
        activityIds: _selectedActivityIds.toList(),
        startTime: _formatTimeOfDay(_startTime),
        endTime: _endTime != null ? _formatTimeOfDay(_endTime!) : null,
        startLocationName: _startLocationController.text.trim().isNotEmpty
            ? _startLocationController.text.trim()
            : 'Hôtel',
        startLatitude: _userLat,
        startLongitude: _userLng,
        transportMode: _transportMode,
      );

      if (mounted) {
        setState(() {
          _generatedPlan = plan;
          _isGenerating = false;
          _isSaved = false;
        });

        if (plan != null && plan.success) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Planning chronologique généré avec succès !'),
              backgroundColor: Colors.green,
            ),
          );
        }
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isGenerating = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Erreur: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  Future<void> _savePlan() async {
    if (_generatedPlan == null) return;
    setState(() => _isSaving = true);
    try {
      // 1. Géométrie allégée (max ~60-80 points au lieu de milliers) pour éviter le 413 Payload Too Large
      List<List<double>> simplifiedPolyline = [];
      if (_generatedPlan!.routePolyline.isNotEmpty) {
        final rawPoly = _generatedPlan!.routePolyline;
        if (rawPoly.length <= 80) {
          simplifiedPolyline = List.from(rawPoly);
        } else {
          final int step = (rawPoly.length / 75).ceil();
          for (int i = 0; i < rawPoly.length; i += step) {
            simplifiedPolyline.add(rawPoly[i]);
          }
          if (simplifiedPolyline.isEmpty || simplifiedPolyline.last != rawPoly.last) {
            simplifiedPolyline.add(rawPoly.last);
          }
        }
      }

      // 2. Lieux ordonnés avec coordonnées [{id, name, lat, lng}]
      final orderedPlaces = _generatedPlan!.steps
          .where((s) => s.activityId != null && s.activityId!.isNotEmpty)
          .map((s) => {
                'id': s.activityId,
                'name': s.title,
                'latitude': s.latitude,
                'longitude': s.longitude,
                'lat': s.latitude,
                'lng': s.longitude,
              })
          .toList();

      // 3. Étapes concises (heures, durées, résumé)
      final conciseSteps = _generatedPlan!.steps.map((s) => s.toJson()).toList();

      final now = DateTime.now();
      final dateFormatted = '${now.day.toString().padLeft(2, '0')}/${now.month.toString().padLeft(2, '0')}/${now.year}';
      final activitySteps = _generatedPlan!.steps
          .where((s) => s.type == 'activity' || (s.activityId != null && s.activityId!.isNotEmpty))
          .toList();
      final firstPlaceName = activitySteps.isNotEmpty
          ? activitySteps.first.title
          : (_generatedPlan!.steps.length > 1 ? _generatedPlan!.steps[1].title : 'Tunis');
      final dynamicTitle = 'Itinéraire du $dateFormatted - $firstPlaceName (${_generatedPlan!.totalActivitiesPlanned} lieux)';

      final planData = {
        'title': dynamicTitle,
        'date': DateTime.now().toIso8601String(),
        'status': 'Planifié',
        'orderedPlaces': orderedPlaces,
        'placeIds': orderedPlaces.map((p) => p['id']).toList(),
        'totalPlaces': _generatedPlan!.totalActivitiesPlanned,
        'totalActivitiesPlanned': _generatedPlan!.totalActivitiesPlanned,
        'totalDistanceKm': _generatedPlan!.totalDistanceKm,
        'totalDurationMinutes': _generatedPlan!.totalDurationMinutes,
        'totalTravelMinutes': _generatedPlan!.totalTravelMinutes,
        'startLocation': _generatedPlan!.startLocation,
        'startLatitude': _userLat,
        'startLongitude': _userLng,
        'startTime': _generatedPlan!.dayStartTime,
        'dayStartTime': _generatedPlan!.dayStartTime,
        'endTime': _generatedPlan!.dayEndTime,
        'dayEndTime': _generatedPlan!.dayEndTime,
        'transportMode': _generatedPlan!.transportMode,
        'daySummary': _generatedPlan!.daySummary,
        'aiRecommendations': _generatedPlan!.aiRecommendations,
        'steps': conciseSteps,
        'routePolyline': simplifiedPolyline,
      };

      final success = await Module4ApiService.saveItineraryPlan(planData);
      if (mounted) {
        setState(() {
          _isSaving = false;
          _isSaved = success;
        });
        if (success) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Itinéraire enregistré dans Mes Itinéraires'),
              backgroundColor: Colors.green,
              duration: Duration(seconds: 2),
            ),
          );
          // Redirection vers "Mes Itinéraires" après confirmation
          Future.delayed(const Duration(milliseconds: 700), () {
            if (mounted) {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => const MyItinerariesScreen(),
                ),
              );
            }
          });
        } else {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Erreur lors de l\'enregistrement du planning.'),
              backgroundColor: Colors.red,
            ),
          );
        }
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isSaving = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Erreur: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  void _showSavedPlansSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setSheetState) {
            return DraggableScrollableSheet(
              initialChildSize: 0.65,
              minChildSize: 0.4,
              maxChildSize: 0.9,
              expand: false,
              builder: (context, scrollController) {
                return FutureBuilder<List<DayPlanModel>>(
                  future: Module4ApiService.getSavedPlans(),
                  builder: (context, snapshot) {
                    return Column(
                      children: [
                        Container(
                          margin: const EdgeInsets.symmetric(vertical: 10),
                          width: 40,
                          height: 4,
                          decoration: BoxDecoration(
                            color: Colors.grey.shade300,
                            borderRadius: BorderRadius.circular(2),
                          ),
                        ),
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Row(
                                children: [
                                  Icon(Icons.bookmarks_outlined, color: _primaryColor, size: 22),
                                  const SizedBox(width: 8),
                                  const Text(
                                    'Mes plannings enregistrés',
                                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                                  ),
                                ],
                              ),
                              IconButton(
                                icon: const Icon(Icons.close),
                                onPressed: () => Navigator.pop(context),
                              ),
                            ],
                          ),
                        ),
                        const Divider(height: 1),
                        if (snapshot.connectionState == ConnectionState.waiting)
                          const Expanded(child: Center(child: CircularProgressIndicator()))
                        else if (snapshot.hasError)
                          Expanded(child: Center(child: Text('Erreur: ${snapshot.error}')))
                        else if (!snapshot.hasData || snapshot.data!.isEmpty)
                          Expanded(
                            child: Center(
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(Icons.bookmark_border, size: 48, color: Colors.grey.shade400),
                                  const SizedBox(height: 8),
                                  Text(
                                    'Aucun planning enregistré pour le moment',
                                    style: TextStyle(color: Colors.grey.shade600),
                                  ),
                                ],
                              ),
                            ),
                          )
                        else
                          Expanded(
                            child: ListView.separated(
                              controller: scrollController,
                              padding: const EdgeInsets.all(16),
                              itemCount: snapshot.data!.length,
                              separatorBuilder: (context, index) => const SizedBox(height: 10),
                              itemBuilder: (context, index) {
                                final p = snapshot.data![index];
                                return Card(
                                  elevation: 1,
                                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                                  child: ListTile(
                                    leading: CircleAvatar(
                                      backgroundColor: _primaryColor.withValues(alpha: 0.1),
                                      child: Icon(Icons.route, color: _primaryColor),
                                    ),
                                    title: Text(
                                      p.title,
                                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                                    ),
                                    subtitle: Text(
                                      '${p.totalActivitiesPlanned} lieux • ${p.totalDistanceKm} km • ${p.dayStartTime} - ${p.dayEndTime}',
                                      style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                                    ),
                                    trailing: IconButton(
                                      icon: const Icon(Icons.delete_outline, color: Colors.red, size: 20),
                                      tooltip: 'Supprimer ce planning',
                                      onPressed: () async {
                                        if (p.id != null) {
                                          await Module4ApiService.deleteSavedPlan(p.id!);
                                          setSheetState(() {});
                                        }
                                      },
                                    ),
                                    onTap: () {
                                      setState(() {
                                        _generatedPlan = p;
                                        _isSaved = true;
                                      });
                                      Navigator.pop(context);
                                    },
                                  ),
                                );
                              },
                            ),
                          ),
                      ],
                    );
                  },
                );
              },
            );
          },
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      bottomNavigationBar: const SafeTripBottomNavBar(currentIndex: 0),
      appBar: AppBar(
        title: const Text('Planification Intelligente',
            style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
        backgroundColor: Colors.white,
        foregroundColor: _primaryColor,
        elevation: 0,
        actions: [
          IconButton(
            icon: const Icon(Icons.bookmarks_outlined),
            tooltip: 'Mes plannings enregistrés',
            onPressed: _showSavedPlansSheet,
          ),
        ],
      ),
      body: SafeTripBackground(
        child: _isLoadingActivities
          ? const Center(child: CircularProgressIndicator())
          : SingleChildScrollView(
              padding: const EdgeInsets.all(16.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _buildHeaderCard(),
                  const SizedBox(height: 16),
                  _buildConfigCard(),
                  const SizedBox(height: 16),
                  _buildActivitySelectionCard(),
                  const SizedBox(height: 20),
                  ElevatedButton.icon(
                    onPressed: _isGenerating ? null : _generatePlan,
                    icon: _isGenerating
                        ? const SizedBox(
                            width: 20,
                            height: 20,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: Colors.white,
                            ),
                          )
                        : const Icon(Icons.auto_awesome),
                    label: Text(
                      _isGenerating
                          ? 'Calcul de l\'itinéraire...'
                          : 'Générer mon planning chronologique',
                      style: const TextStyle(fontWeight: FontWeight.bold),
                    ),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: _primaryColor,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 16),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                  ),
                  if (_generatedPlan != null) ...[
                    const SizedBox(height: 24),
                    _buildPlanResult(),
                  ],
                ],
              ),
            ),
      ),
    );
  }

  Widget _buildHeaderCard() {
    return Card(
      elevation: 0,
      color: _primaryColor.withValues(alpha: 0.06),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: BorderSide(color: _primaryColor.withValues(alpha: 0.15)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: _primaryColor,
                borderRadius: BorderRadius.circular(12),
              ),
              child: const Icon(Icons.route, color: Colors.white, size: 28),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: const [
                  Text(
                    'Organiseur de Journée',
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                      color: Color(0xFF1a2a5e),
                    ),
                  ),
                  SizedBox(height: 4),
                  Text(
                    'Calcul automatique des horaires, durées de visite et temps de trajet.',
                    style: TextStyle(fontSize: 12, color: Colors.black54),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildConfigCard() {
    return Card(
      elevation: 1,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Paramètres de la journée',
              style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _startLocationController,
              decoration: InputDecoration(
                labelText: 'Point de départ',
                hintText: 'Ex: Hôtel, Aéroport, Centre...',
                prefixIcon: const Icon(Icons.home_outlined),
                suffixIcon: IconButton(
                  icon: const Icon(Icons.my_location, size: 20, color: Colors.blue),
                  tooltip: 'Utiliser ma position GPS',
                  onPressed: _useCurrentLocation,
                ),
                isDense: true,
              ),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: _pickStartTime,
                    icon: const Icon(Icons.alarm, size: 18),
                    label: Text('Début : ${_formatTimeOfDay(_startTime)}'),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: _pickEndTime,
                    icon: const Icon(Icons.timer_outlined, size: 18),
                    label: Text(_endTime != null
                        ? 'Fin : ${_formatTimeOfDay(_endTime!)}'
                        : 'Pas de fin'),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  const Text('Transport : ',
                      style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                  const SizedBox(width: 8),
                  ChoiceChip(
                    label: const Text('Voiture / Taxi'),
                    selected: _transportMode == 'car',
                    onSelected: (val) => setState(() => _transportMode = 'car'),
                  ),
                  const SizedBox(width: 6),
                  ChoiceChip(
                    label: const Text('À pied'),
                    selected: _transportMode == 'walk',
                    onSelected: (val) => setState(() => _transportMode = 'walk'),
                  ),
                  const SizedBox(width: 6),
                  ChoiceChip(
                    label: const Text('Transport'),
                    selected: _transportMode == 'transit',
                    onSelected: (val) => setState(() => _transportMode = 'transit'),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildActivitySelectionCard() {
    return Card(
      elevation: 1,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text(
                    'Activités (${_selectedActivityIds.length})',
                    style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                TextButton(
                  onPressed: () {
                    setState(() {
                      if (_selectedActivityIds.length == _allActivities.length) {
                        _selectedActivityIds.clear();
                      } else {
                        _selectedActivityIds.addAll(_allActivities.map((a) => a.id));
                      }
                    });
                  },
                  child: Text(_selectedActivityIds.length == _allActivities.length
                      ? 'Tout désélectionner'
                      : 'Tout sélectionner'),
                ),
              ],
            ),
            const Divider(),
            ListView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: _allActivities.length,
              itemBuilder: (context, index) {
                final activity = _allActivities[index];
                final isSelected = _selectedActivityIds.contains(activity.id);

                return CheckboxListTile(
                  value: isSelected,
                  activeColor: _primaryColor,
                  dense: true,
                  title: Text(activity.name,
                      style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                  subtitle: Text(
                    '${activity.category.toUpperCase()} • ${activity.location ?? 'Tunisie'}',
                    style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                  ),
                  secondary: CircleAvatar(
                    backgroundColor: _primaryColor.withValues(alpha: 0.1),
                    child: Icon(_getCategoryIcon(activity.category),
                        color: _primaryColor, size: 20),
                  ),
                  onChanged: (bool? checked) {
                    setState(() {
                      if (checked == true) {
                        _selectedActivityIds.add(activity.id);
                      } else {
                        _selectedActivityIds.remove(activity.id);
                      }
                    });
                  },
                );
              },
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildPlanResult() {
    final plan = _generatedPlan!;

    final mapPolyline = plan.routePolyline
        .where((p) => p.length >= 2)
        .map((p) => LatLng(p[0], p[1]))
        .toList();
    final stepPoints = plan.steps
        .where((s) => s.latitude != null && s.longitude != null)
        .map((s) => LatLng(s.latitude!, s.longitude!))
        .toList();
    final allPoints = mapPolyline.isNotEmpty ? mapPolyline : stepPoints;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Summary Card
        Card(
          color: _primaryColor,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          child: Padding(
            padding: const EdgeInsets.all(20.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Text(
                        'Planning de Journée',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                        ),
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: _accentColor,
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Text(
                        '${plan.dayStartTime} - ${plan.dayEndTime}',
                        style: const TextStyle(
                          color: Color(0xFF1a2a5e),
                          fontWeight: FontWeight.bold,
                          fontSize: 11,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                      child: _buildSummaryItem(
                        icon: Icons.place,
                        value: '${plan.totalActivitiesPlanned}',
                        label: 'Activités',
                      ),
                    ),
                    Expanded(
                      child: _buildSummaryItem(
                        icon: Icons.navigation_outlined,
                        value: '${plan.totalDistanceKm} km',
                        label: 'Distance',
                      ),
                    ),
                    Expanded(
                      child: _buildSummaryItem(
                        icon: Icons.access_time,
                        value: '${plan.totalDurationMinutes ~/ 60}h${plan.totalDurationMinutes % 60}m',
                        label: 'Durée',
                      ),
                    ),
                    Expanded(
                      child: _buildSummaryItem(
                        icon: Icons.commute,
                        value: '${plan.totalTravelMinutes} m',
                        label: 'Trajets',
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),

        // Bouton de sauvegarde du planning
        const SizedBox(height: 12),
        ElevatedButton.icon(
          onPressed: _isSaving ? null : _savePlan,
          icon: _isSaving
              ? const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                )
              : Icon(_isSaved ? Icons.check_circle : Icons.bookmark_add_outlined, size: 20),
          label: Text(
            _isSaved ? 'Itinéraire enregistré ✓' : 'Enregistrer ce planning',
            style: const TextStyle(fontWeight: FontWeight.bold),
          ),
          style: ElevatedButton.styleFrom(
            backgroundColor: _isSaved ? Colors.green.shade700 : _primaryColor,
            foregroundColor: Colors.white,
            padding: const EdgeInsets.symmetric(vertical: 13),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          ),
        ),

        // Synthèse & Conseils intelligents de Gemini AI
        if ((plan.daySummary != null && plan.daySummary!.isNotEmpty) ||
            plan.aiRecommendations.isNotEmpty) ...[
          const SizedBox(height: 12),
          Card(
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(14),
              side: BorderSide(color: const Color(0xFF6366F1).withValues(alpha: 0.25)),
            ),
            color: const Color(0xFF6366F1).withValues(alpha: 0.05),
            child: Padding(
              padding: const EdgeInsets.all(14.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(6),
                        decoration: BoxDecoration(
                          color: const Color(0xFF6366F1).withValues(alpha: 0.15),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: const Icon(Icons.auto_awesome, color: Color(0xFF6366F1), size: 18),
                      ),
                      const SizedBox(width: 10),
                      const Expanded(
                        child: Text(
                          'Organisation intelligente',
                          style: TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 14,
                            color: Color(0xFF1a2a5e),
                          ),
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: Colors.grey.shade300),
                        ),
                        child: const Text(
                          'Gemini AI',
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                            color: Color(0xFF6366F1),
                          ),
                        ),
                      ),
                    ],
                  ),
                  if (plan.daySummary != null && plan.daySummary!.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Text(
                      plan.daySummary!,
                      style: const TextStyle(fontSize: 13, height: 1.4, color: Colors.black87),
                    ),
                  ],
                  if (plan.aiRecommendations.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    ...plan.aiRecommendations.map((rec) => Padding(
                          padding: const EdgeInsets.only(bottom: 4.0),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Icon(Icons.check_circle_outline, size: 15, color: Color(0xFF6366F1)),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  rec,
                                  style: const TextStyle(fontSize: 12, color: Colors.black87),
                                ),
                              ),
                            ],
                          ),
                        )),
                  ],
                ],
              ),
            ),
          ),
        ],

        // Warnings / Excluded activities
        if (plan.warnings.isNotEmpty || plan.excludedActivities.isNotEmpty) ...[
          const SizedBox(height: 12),
          Card(
            color: Colors.amber.shade50,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
              side: BorderSide(color: Colors.amber.shade300),
            ),
            child: Padding(
              padding: const EdgeInsets.all(12.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ...plan.warnings.map((w) => Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Icon(Icons.info_outline, color: Colors.amber, size: 18),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(w,
                                style: const TextStyle(
                                    fontSize: 12, color: Colors.brown)),
                          ),
                        ],
                      )),
                  ...plan.excludedActivities.map((e) => Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Icon(Icons.warning_amber, color: Colors.red, size: 18),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text('Exclu : $e',
                                style: const TextStyle(
                                    fontSize: 12, color: Colors.red)),
                          ),
                        ],
                      )),
                ],
              ),
            ),
          ),
        ],

        // Carte du parcours réel avec OSRM
        if (allPoints.isNotEmpty) ...[
          const SizedBox(height: 14),
          Card(
            elevation: 1,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
            clipBehavior: Clip.antiAlias,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(14, 12, 14, 8),
                  child: Row(
                    children: [
                      Icon(Icons.map_outlined, size: 18, color: _primaryColor),
                      const SizedBox(width: 8),
                      const Text(
                        'Carte du parcours réel (OSRM)',
                        style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                      ),
                      const Spacer(),
                      Text(
                        '${plan.totalDistanceKm} km',
                        style: TextStyle(
                          fontSize: 12,
                          color: Colors.grey.shade600,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
                SizedBox(
                  height: 220,
                  child: FlutterMap(
                    options: MapOptions(
                      initialCenter: allPoints.first,
                      initialZoom: 11.0,
                    ),
                    children: [
                      TileLayer(
                        urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                        userAgentPackageName: 'com.safetrip.mobile',
                      ),
                      if (mapPolyline.isNotEmpty)
                        PolylineLayer(
                          polylines: [
                            Polyline(
                              points: mapPolyline,
                              color: _primaryColor,
                              strokeWidth: 4.5,
                            ),
                          ],
                        ),
                      MarkerLayer(
                        markers: _buildMapMarkers(plan),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],

        const SizedBox(height: 20),
        const Text(
          'Chronologie étape par étape',
          style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 12),

        // Timeline steps
        ListView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemCount: plan.steps.length,
          itemBuilder: (context, index) {
            final step = plan.steps[index];
            final isLast = index == plan.steps.length - 1;
            return _buildTimelineStep(step, isLast);
          },
        ),
      ],
    );
  }

  List<Marker> _buildMapMarkers(DayPlanModel plan) {
    final markers = <Marker>[];
    for (final step in plan.steps) {
      if (step.latitude == null || step.longitude == null) continue;
      if (step.type == 'travel') continue;

      final point = LatLng(step.latitude!, step.longitude!);
      final isDeparture = step.type == 'departure';
      final isReturn = step.type == 'return';

      markers.add(
        Marker(
          point: point,
          width: 32,
          height: 32,
          child: Container(
            decoration: BoxDecoration(
              color: isDeparture
                  ? Colors.green
                  : isReturn
                      ? _primaryColor
                      : _primaryColor,
              shape: BoxShape.circle,
              border: Border.all(color: Colors.white, width: 2),
              boxShadow: const [
                BoxShadow(color: Colors.black26, blurRadius: 4, offset: Offset(0, 2)),
              ],
            ),
            child: Center(
              child: isDeparture
                  ? const Icon(Icons.home, size: 16, color: Colors.white)
                  : isReturn
                      ? const Icon(Icons.flag, size: 16, color: Colors.white)
                      : Text(
                          '${step.stepNumber}',
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.bold,
                            fontSize: 12,
                          ),
                        ),
            ),
          ),
        ),
      );
    }
    return markers;
  }

  Widget _buildSummaryItem({
    required IconData icon,
    required String value,
    required String label,
  }) {
    return Column(
      children: [
        Icon(icon, color: Colors.white70, size: 20),
        const SizedBox(height: 4),
        Text(value,
            style: const TextStyle(
                color: Colors.white, fontWeight: FontWeight.bold, fontSize: 14)),
        Text(label,
            style: const TextStyle(color: Colors.white60, fontSize: 11)),
      ],
    );
  }

  Widget _buildTimelineStep(PlanStepModel step, bool isLast) {
    Color stepColor;
    IconData stepIcon;

    switch (step.type) {
      case 'departure':
        stepColor = Colors.green;
        stepIcon = Icons.home;
        break;
      case 'return':
        stepColor = _primaryColor;
        stepIcon = Icons.flag;
        break;
      case 'meal':
        stepColor = Colors.orange;
        stepIcon = Icons.restaurant;
        break;
      case 'travel':
        stepColor = Colors.blueGrey;
        stepIcon = Icons.directions_car;
        break;
      default:
        stepColor = _primaryColor;
        stepIcon = Icons.place;
    }

    final isTravel = step.type == 'travel';

    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Time badge
          SizedBox(
            width: 55,
            child: Padding(
              padding: const EdgeInsets.only(top: 2.0),
              child: Text(
                step.startTime,
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 13,
                  color: isTravel ? Colors.grey : _primaryColor,
                ),
              ),
            ),
          ),

          // Vertical line and circle
          Column(
            children: [
              Container(
                width: isTravel ? 14 : 26,
                height: isTravel ? 14 : 26,
                decoration: BoxDecoration(
                  color: stepColor,
                  shape: BoxShape.circle,
                ),
                child: isTravel
                    ? null
                    : Icon(stepIcon, size: 14, color: Colors.white),
              ),
              if (!isLast)
                Expanded(
                  child: Container(
                    width: 2,
                    color: Colors.grey.shade300,
                  ),
                ),
            ],
          ),
          const SizedBox(width: 14),

          // Step details
          Expanded(
            child: Padding(
              padding: EdgeInsets.only(bottom: isTravel ? 12.0 : 20.0),
              child: isTravel
                  ? Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                      decoration: BoxDecoration(
                        color: Colors.grey.shade100,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Row(
                        children: [
                          Icon(Icons.arrow_downward, size: 14, color: Colors.grey.shade600),
                          const SizedBox(width: 6),
                          Expanded(
                            child: Text(
                              '${step.title} (${step.durationMinutes} min, ${step.distanceKm} km)',
                              style: TextStyle(
                                fontSize: 12,
                                color: Colors.grey.shade700,
                                fontStyle: FontStyle.italic,
                              ),
                            ),
                          ),
                        ],
                      ),
                    )
                  : Card(
                      elevation: 1,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Padding(
                        padding: const EdgeInsets.all(12.0),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Expanded(
                                  child: Text(
                                    step.title,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.bold,
                                      fontSize: 14,
                                    ),
                                  ),
                                ),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: stepColor.withValues(alpha: 0.1),
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  child: Text(
                                    '${step.startTime} - ${step.endTime}',
                                    style: TextStyle(
                                      color: stepColor,
                                      fontWeight: FontWeight.bold,
                                      fontSize: 11,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            if (step.description != null && step.description!.isNotEmpty) ...[
                              const SizedBox(height: 4),
                              Text(
                                step.description!,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(fontSize: 12, color: Colors.grey.shade700),
                              ),
                            ],
                            if (step.openingTime != null && step.closingTime != null) ...[
                              const SizedBox(height: 6),
                              Row(
                                children: [
                                  Icon(Icons.schedule, size: 13, color: Colors.grey.shade500),
                                  const SizedBox(width: 4),
                                  Text(
                                    'Ouvert : ${step.openingTime} - ${step.closingTime}',
                                    style: TextStyle(fontSize: 11, color: Colors.grey.shade600),
                                  ),
                                  const SizedBox(width: 10),
                                  Icon(Icons.hourglass_bottom, size: 13, color: Colors.grey.shade500),
                                  const SizedBox(width: 4),
                                  Text(
                                    'Durée : ${step.durationMinutes} min',
                                    style: TextStyle(fontSize: 11, color: Colors.grey.shade600),
                                  ),
                                ],
                              ),
                            ],
                            if (step.warning != null) ...[
                              const SizedBox(height: 6),
                              Container(
                                padding: const EdgeInsets.all(6),
                                decoration: BoxDecoration(
                                  color: Colors.amber.shade100,
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                child: Text(
                                  step.warning!,
                                  style: TextStyle(
                                    fontSize: 11,
                                    color: Colors.amber.shade900,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                            ],
                          ],
                        ),
                      ),
                    ),
            ),
          ),
        ],
      ),
    );
  }

  IconData _getCategoryIcon(String category) {
    switch (category.toLowerCase()) {
      case 'culture':
      case 'museum':
        return Icons.museum;
      case 'restaurant':
      case 'food':
        return Icons.restaurant;
      case 'nature':
      case 'beach':
        return Icons.park;
      case 'sport':
        return Icons.sports_tennis;
      case 'shopping':
        return Icons.shopping_bag;
      default:
        return Icons.place;
    }
  }

  @override
  void dispose() {
    _startLocationController.dispose();
    super.dispose();
  }
}
