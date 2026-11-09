import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import '../models/module4_models.dart';
import '../services/module4_api_service.dart';
import '../modules/exploration/models/place.dart';
import '../modules/exploration/screens/navigation_screen.dart';
import '../modules/exploration/screens/place_detail_screen.dart';
import '../widgets/custom_bottom_nav_bar.dart';
import 'itinerary_planner_screen.dart';
import '../widgets/safetrip_background.dart';

/// Écran "Mes Itinéraires" : consultation des plannings sauvegardés dans PostgreSQL
class MyItinerariesScreen extends StatefulWidget {
  const MyItinerariesScreen({super.key});

  @override
  State<MyItinerariesScreen> createState() => _MyItinerariesScreenState();
}

class _MyItinerariesScreenState extends State<MyItinerariesScreen> {
  final Color _primaryColor = const Color(0xFF1a2a5e);
  List<DayPlanModel> _plans = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadPlans();
  }

  Future<void> _loadPlans() async {
    setState(() => _isLoading = true);
    try {
      final plans = await Module4ApiService.getSavedPlans();
      if (mounted) {
        setState(() {
          _plans = plans;
          _isLoading = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _deletePlan(String id) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('Supprimer cet itinéraire ?',
            style: TextStyle(fontWeight: FontWeight.bold, fontSize: 17)),
        content: const Text('Cette action retirera définitivement ce planning de vos itinéraires.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Annuler'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.redAccent,
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
            ),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Supprimer'),
          ),
        ],
      ),
    );

    if (confirmed == true) {
      final ok = await Module4ApiService.deleteSavedPlan(id);
      if (ok && mounted) {
        setState(() => _plans.removeWhere((p) => p.id == id));
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Itinéraire supprimé avec succès')),
        );
      }
    }
  }

  Color _getStatusColor(String status) {
    switch (status.toLowerCase()) {
      case 'en cours':
        return const Color(0xFFD97706);
      case 'terminé':
      case 'termine':
        return const Color(0xFF10B981);
      case 'planifié':
      case 'planifie':
      default:
        return const Color(0xFF2563EB);
    }
  }

  Color _getStatusBgColor(String status) {
    switch (status.toLowerCase()) {
      case 'en cours':
        return const Color(0xFFFEF3C7);
      case 'terminé':
      case 'termine':
        return const Color(0xFFD1FAE5);
      case 'planifié':
      case 'planifie':
      default:
        return const Color(0xFFDBEAFE);
    }
  }

  String _formatDuration(int minutes) {
    final h = minutes ~/ 60;
    final m = minutes % 60;
    if (h == 0) return '${m}m';
    if (m == 0) return '${h}h';
    return '${h}h${m.toString().padLeft(2, '0')}';
  }

  String _formatDate(String? rawDate) {
    if (rawDate == null || rawDate.isEmpty) {
      return 'Récemment';
    }
    try {
      final dt = DateTime.parse(rawDate).toLocal();
      return '${dt.day.toString().padLeft(2, '0')}/${dt.month.toString().padLeft(2, '0')}/${dt.year}';
    } catch (_) {
      return rawDate;
    }
  }

  String _formatTimeRange(DayPlanModel plan) {
    final start = plan.dayStartTime.isNotEmpty
        ? plan.dayStartTime
        : (plan.steps.isNotEmpty ? plan.steps.first.startTime : '09:00');
    String end = plan.dayEndTime.isNotEmpty
        ? plan.dayEndTime
        : (plan.steps.isNotEmpty ? plan.steps.last.endTime : '');
    if (end.isEmpty && plan.totalDurationMinutes > 0) {
      final parts = start.split(':');
      final sh = int.tryParse(parts.first) ?? 9;
      final sm = int.tryParse(parts.length > 1 ? parts[1] : '0') ?? 0;
      final totalMin = sh * 60 + sm + plan.totalDurationMinutes;
      final eh = (totalMin ~/ 60) % 24;
      final em = totalMin % 60;
      end = '${eh.toString().padLeft(2, '0')}:${em.toString().padLeft(2, '0')}';
    }
    if (end.isNotEmpty) return '$start - $end';
    return start;
  }

  Future<void> _openPlanDetail(DayPlanModel plan) async {
    await Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => ItineraryDetailScreen(plan: plan),
      ),
    );
    if (mounted) {
      _loadPlans();
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.transparent,
      bottomNavigationBar: const SafeTripBottomNavBar(currentIndex: 0),
      appBar: AppBar(
        title: const Text(
          'Mes Itinéraires',
          style: TextStyle(fontWeight: FontWeight.bold),
        ),
        backgroundColor: Colors.white,
        elevation: 0,
        foregroundColor: _primaryColor,
        actions: [
          IconButton(
            icon: const Icon(Icons.add_road_rounded),
            tooltip: 'Nouveau planning',
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => const ItineraryPlannerScreen()),
              ).then((_) => _loadPlans());
            },
          ),
        ],
      ),
      body: SafeTripBackground(
        child: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _plans.isEmpty
              ? _buildEmptyState()
              : RefreshIndicator(
                  onRefresh: _loadPlans,
                  child: ListView.builder(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
                    itemCount: _plans.length,
                    itemBuilder: (context, index) {
                      final plan = _plans[index];
                      return _buildItineraryCard(plan);
                    },
                  ),
                ),
      ),
    );
  }

  Widget _buildEmptyState() {
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              padding: const EdgeInsets.all(22),
              decoration: BoxDecoration(
                color: _primaryColor.withValues(alpha: 0.08),
                shape: BoxShape.circle,
              ),
              child: Icon(Icons.alt_route_rounded, size: 56, color: _primaryColor),
            ),
            const SizedBox(height: 20),
            Text(
              'Aucun itinéraire enregistré',
              style: TextStyle(
                fontSize: 19,
                fontWeight: FontWeight.bold,
                color: _primaryColor,
              ),
            ),
            const SizedBox(height: 8),
            const Text(
              'Générez un planning intelligent depuis le Day Planner et enregistrez-le pour le retrouver ici.',
              textAlign: TextAlign.center,
              style: TextStyle(color: Color(0xFF64748B), fontSize: 13.5, height: 1.4),
            ),
            const SizedBox(height: 24),
            ElevatedButton.icon(
              style: ElevatedButton.styleFrom(
                backgroundColor: _primaryColor,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 13),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
              icon: const Icon(Icons.add_circle_outline, size: 18),
              label: const Text('Planifier une journée',
                  style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
              onPressed: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => const ItineraryPlannerScreen()),
                ).then((_) => _loadPlans());
              },
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildItineraryCard(DayPlanModel plan) {
    final statusColor = _getStatusColor(plan.status);
    final statusBg = _getStatusBgColor(plan.status);

    return Card(
      margin: const EdgeInsets.only(bottom: 14),
      elevation: 2,
      shadowColor: Colors.black.withValues(alpha: 0.06),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => _openPlanDetail(plan),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Header : Titre + Statut
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Text(
                      plan.title,
                      style: const TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 16,
                        color: Color(0xFF1E293B),
                      ),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: statusBg,
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(color: statusColor.withValues(alpha: 0.3)),
                    ),
                    child: Text(
                      plan.status,
                      style: TextStyle(
                        color: statusColor,
                        fontWeight: FontWeight.bold,
                        fontSize: 11,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),

              // Métriques : Lieux, Distance, Durée, Date
              Row(
                children: [
                  _buildMetricBadge(
                    icon: Icons.place_outlined,
                    label: '${plan.totalActivitiesPlanned} lieux',
                  ),
                  const SizedBox(width: 12),
                  _buildMetricBadge(
                    icon: Icons.straighten_outlined,
                    label: '${plan.totalDistanceKm.toStringAsFixed(1)} km',
                  ),
                  const SizedBox(width: 12),
                  _buildMetricBadge(
                    icon: Icons.schedule_outlined,
                    label: _formatDuration(plan.totalDurationMinutes),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              const Divider(height: 1),
              const SizedBox(height: 10),

              // Footer : Date & Actions
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.calendar_today_outlined, size: 13, color: Color(0xFF94A3B8)),
                      const SizedBox(width: 6),
                      Text(
                        _formatDate(plan.createdAt),
                        style: const TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                      ),
                      if (_formatTimeRange(plan).isNotEmpty) ...[
                        const SizedBox(width: 8),
                        Text(
                          '•  ${_formatTimeRange(plan)}',
                          style: const TextStyle(fontSize: 12, color: Color(0xFF94A3B8)),
                        ),
                      ],
                    ],
                  ),
                  Row(
                    children: [
                      if (plan.id != null)
                        IconButton(
                          icon: const Icon(Icons.delete_outline_rounded, size: 18, color: Colors.redAccent),
                          tooltip: 'Supprimer',
                          padding: EdgeInsets.zero,
                          constraints: const BoxConstraints(),
                          onPressed: () => _deletePlan(plan.id!),
                        ),
                      const SizedBox(width: 10),
                      Icon(Icons.chevron_right_rounded, color: _primaryColor, size: 22),
                    ],
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildMetricBadge({required IconData icon, required String label}) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 14, color: _primaryColor),
        const SizedBox(width: 4),
        Text(
          label,
          style: const TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w600,
            color: Color(0xFF334155),
          ),
        ),
      ],
    );
  }
}

/// Écran de détail d'un itinéraire : Timeline interactive + Navigation séquentielle + Carte
class ItineraryDetailScreen extends StatefulWidget {
  final DayPlanModel plan;

  const ItineraryDetailScreen({super.key, required this.plan});

  @override
  State<ItineraryDetailScreen> createState() => _ItineraryDetailScreenState();
}

class _ItineraryDetailScreenState extends State<ItineraryDetailScreen> {
  final Color _primaryColor = const Color(0xFF1a2a5e);
  late String _status;
  final Set<String> _visitedPlaceIds = <String>{};
  int _currentNavIndex = 0;

  @override
  void initState() {
    super.initState();
    _status = widget.plan.status;
  }

  Color _getStatusColor(String status) {
    switch (status.toLowerCase()) {
      case 'terminé':
      case 'termine':
        return const Color(0xFF10B981);
      case 'en cours':
        return const Color(0xFFF59E0B);
      case 'planifié':
      case 'planifie':
      default:
        return const Color(0xFF3B82F6);
    }
  }

  Color _getStatusBgColor(String status) {
    switch (status.toLowerCase()) {
      case 'terminé':
      case 'termine':
        return const Color(0xFFECFDF5);
      case 'en cours':
        return const Color(0xFFFFFBEB);
      case 'planifié':
      case 'planifie':
      default:
        return const Color(0xFFEFF6FF);
    }
  }

  String _formatTimeRange(DayPlanModel plan) {
    final start = plan.dayStartTime.isNotEmpty
        ? plan.dayStartTime
        : (plan.steps.isNotEmpty ? plan.steps.first.startTime : '09:00');
    String end = plan.dayEndTime.isNotEmpty
        ? plan.dayEndTime
        : (plan.steps.isNotEmpty ? plan.steps.last.endTime : '');
    if (end.isEmpty && plan.totalDurationMinutes > 0) {
      final parts = start.split(':');
      final sh = int.tryParse(parts.first) ?? 9;
      final sm = int.tryParse(parts.length > 1 ? parts[1] : '0') ?? 0;
      final totalMin = sh * 60 + sm + plan.totalDurationMinutes;
      final eh = (totalMin ~/ 60) % 24;
      final em = totalMin % 60;
      end = '${eh.toString().padLeft(2, '0')}:${em.toString().padLeft(2, '0')}';
    }
    if (end.isNotEmpty) return '$start - $end';
    return start;
  }

  List<PlanStepModel> get _navSteps {
    final list = widget.plan.steps
        .where((s) => s.type == 'activity' || (s.activityId != null && s.activityId!.isNotEmpty))
        .toList();
    if (list.isNotEmpty) return list;
    return widget.plan.steps.where((s) => s.type != 'departure' && s.type != 'return').toList();
  }

  Future<void> _startNavigationFlow(int index) async {
    if (index >= _navSteps.length) {
      // Toutes les étapes sont terminées
      setState(() {
        _status = 'Terminé';
      });
      if (widget.plan.id != null) {
        await Module4ApiService.updatePlanStatus(widget.plan.id!, 'Terminé');
      }
      if (mounted) {
        showDialog(
          context: context,
          builder: (ctx) => AlertDialog(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
            title: Row(
              children: const [
                Icon(Icons.emoji_events_rounded, color: Color(0xFFF59E0B), size: 28),
                SizedBox(width: 10),
                Text('Félicitations !', style: TextStyle(fontWeight: FontWeight.bold)),
              ],
            ),
            content: const Text(
              'Toutes les étapes de votre itinéraire sont terminées avec succès !',
              style: TextStyle(fontSize: 14, height: 1.4),
            ),
            actions: [
              ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF00897B),
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                ),
                onPressed: () => Navigator.pop(ctx),
                child: const Text('Super !'),
              ),
            ],
          ),
        );
      }
      return;
    }

    // Passer le statut à "En cours" dès le premier démarrage
    if (_status != 'En cours') {
      setState(() {
        _status = 'En cours';
      });
      if (widget.plan.id != null) {
        await Module4ApiService.updatePlanStatus(widget.plan.id!, 'En cours');
      }
    }

    if (!mounted) return;

    setState(() {
      _currentNavIndex = index;
    });

    final currentStep = _navSteps[index];
    final place = Place(
      id: currentStep.activityId ?? 'step_${currentStep.stepNumber}',
      name: currentStep.title,
      type: currentStep.category ?? 'site_touristique',
      address: currentStep.location ?? currentStep.title,
      latitude: currentStep.latitude ?? 36.8,
      longitude: currentStep.longitude ?? 10.18,
      distance: currentStep.distanceKm,
      rating: 5.0,
    );

    // Lancement de NavigationScreen (mono-destination)
    final navContext = context;
    await Navigator.push(
      navContext,
      MaterialPageRoute(
        builder: (_) => NavigationScreen(
          place: place,
          onNavigationFinished: () {
            // Callback déclenché à la fin de NavigationScreen
          },
        ),
      ),
    );

    if (!mounted) return;

    // Marquer le lieu comme visité
    setState(() {
      _visitedPlaceIds.add(place.id);
    });

    // Dialogue d'arrivée : "Vous êtes arrivé à [lieu]. Donner un avis ?"
    final wantReview = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: Row(
          children: const [
            Icon(Icons.location_on_rounded, color: Color(0xFF00897B), size: 26),
            SizedBox(width: 8),
            Expanded(
              child: Text(
                'Arrivée à destination',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
              ),
            ),
          ],
        ),
        content: Text(
          'Vous êtes arrivé à "${place.name}".\nSouhaitez-vous donner un avis ?',
          style: const TextStyle(fontSize: 14, height: 1.4),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Plus tard', style: TextStyle(color: Colors.grey)),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF00897B),
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
            ),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Donner un avis'),
          ),
        ],
      ),
    );

    if (wantReview == true && mounted) {
      // Ouvre le formulaire d'avis existant (PlaceDetailScreen) avec badge vérifié
      final rating = await PlaceDetailScreen.showReviewDialog(
        context,
        place,
        isVerified: true,
      );

      // Si note >= 4 et lieu pas en favoris: proposer "Ajouter aux favoris ?"
      if (rating != null && rating >= 4 && mounted) {
        bool isFav = false;
        try {
          isFav = await Module4ApiService.isFavorite(place.id);
        } catch (_) {}

        if (!isFav && mounted) {
          final wantFavorite = await showDialog<bool>(
            context: context,
            builder: (ctx) => AlertDialog(
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              title: Row(
                children: const [
                  Icon(Icons.favorite_rounded, color: Colors.pinkAccent, size: 24),
                  SizedBox(width: 8),
                  Text('Ajouter aux favoris ?', style: TextStyle(fontWeight: FontWeight.bold)),
                ],
              ),
              content: Text(
                'Vous avez attribué une note de ${rating.toInt()}★ à "${place.name}".\nSouhaitez-vous l\'enregistrer dans vos favoris ?',
                style: const TextStyle(fontSize: 14, height: 1.4),
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(ctx, false),
                  child: const Text('Non merci', style: TextStyle(color: Colors.grey)),
                ),
                ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.pinkAccent,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                  ),
                  onPressed: () => Navigator.pop(ctx, true),
                  icon: const Icon(Icons.favorite, size: 16),
                  label: const Text('Ajouter aux favoris'),
                ),
              ],
            ),
          );

          if (wantFavorite == true) {
            try {
              await Module4ApiService.addFavorite(
                place.id,
                extra: {
                  'name': place.name,
                  'location': place.address,
                  'category': place.type,
                  'latitude': place.latitude,
                  'longitude': place.longitude,
                },
              );
              if (mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(
                    content: Text('${place.name} ajouté à vos favoris !'),
                    backgroundColor: Colors.pinkAccent,
                  ),
                );
              }
            } catch (_) {}
          }
        }
      }

      // Après le review : naviguer vers PlaceDetailScreen pour voir l'avis et les insights
      if (mounted) {
        await Navigator.push(
          context,
          MaterialPageRoute(
            builder: (_) => PlaceDetailScreen(place: place),
          ),
        );
      }
    }

    // Au retour de PlaceDetailScreen (ou si pas de review), lancer l'étape suivante
    if (mounted) {
      _startNavigationFlow(index + 1);
    }
  }

  @override
  Widget build(BuildContext context) {
    final mapPolyline = widget.plan.routePolyline
        .where((p) => p.length >= 2)
        .map((p) => LatLng(p[0], p[1]))
        .toList();

    return Scaffold(
      backgroundColor: Colors.transparent,
      appBar: AppBar(
        title: Text(
          widget.plan.title,
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 17),
        ),
        backgroundColor: Colors.white,
        elevation: 0,
        foregroundColor: _primaryColor,
      ),
      body: SafeTripBackground(
        child: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // 1. Carte récapitulative
            _buildHeaderCard(_primaryColor),
            const SizedBox(height: 16),

            // 2. Carte OSRM si polyline disponible
            if (mapPolyline.isNotEmpty) ...[
              _buildMapCard(mapPolyline, _primaryColor),
              const SizedBox(height: 16),
            ],

            // 3. Conseils & Résumé intelligent
            if (widget.plan.daySummary != null && widget.plan.daySummary!.isNotEmpty) ...[
              _buildAiSummaryCard(_primaryColor),
              const SizedBox(height: 16),
            ],

            // 4. Timeline étape par étape réutilisée
            _buildTimelineSection(_primaryColor),
            const SizedBox(height: 24),
          ],
        ),
      ),
      ),
      bottomNavigationBar: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            decoration: BoxDecoration(
              color: Colors.white,
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.05),
                  offset: const Offset(0, -2),
                  blurRadius: 8,
                ),
              ],
            ),
            child: SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor: _status == 'Terminé'
                      ? const Color(0xFF10B981)
                      : (_status == 'En cours' ? const Color(0xFFF59E0B) : const Color(0xFF00897B)),
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  elevation: 0,
                ),
                icon: Icon(
                  _status == 'Terminé'
                      ? Icons.check_circle_outline_rounded
                      : (_status == 'En cours' ? Icons.play_arrow_rounded : Icons.navigation_rounded),
                  size: 20,
                ),
                label: Text(
                  _status == 'Terminé'
                      ? 'Itinéraire terminé ✓'
                      : (_status == 'En cours'
                          ? 'Continuer la navigation (Étape ${_currentNavIndex + 1}/${_navSteps.length})'
                          : 'Démarrer la navigation'),
                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                ),
                onPressed: _status == 'Terminé' || _navSteps.isEmpty
                    ? null
                    : () => _startNavigationFlow(_currentNavIndex),
              ),
            ),
          ),
          const SafeTripBottomNavBar(currentIndex: 0),
        ],
      ),
    );
  }

  Widget _buildHeaderCard(Color primaryColor) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: primaryColor,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: primaryColor.withValues(alpha: 0.3),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  widget.plan.title,
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.bold,
                    fontSize: 17,
                  ),
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: _getStatusBgColor(_status),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: _getStatusColor(_status).withValues(alpha: 0.4)),
                ),
                child: Text(
                  _status,
                  style: TextStyle(
                    color: _getStatusColor(_status),
                    fontWeight: FontWeight.bold,
                    fontSize: 12,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              const Icon(Icons.access_time_rounded, size: 14, color: Color(0xFF22D3EE)),
              const SizedBox(width: 6),
              Text(
                _formatTimeRange(widget.plan),
                style: const TextStyle(
                  color: Color(0xFF22D3EE),
                  fontWeight: FontWeight.bold,
                  fontSize: 12.5,
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: _buildSummaryItem(
                  icon: Icons.place,
                  value: '${widget.plan.totalActivitiesPlanned}',
                  label: 'Activités',
                ),
              ),
              Expanded(
                child: _buildSummaryItem(
                  icon: Icons.straighten,
                  value: '${widget.plan.totalDistanceKm.toStringAsFixed(1)} km',
                  label: 'Distance',
                ),
              ),
              Expanded(
                child: _buildSummaryItem(
                  icon: Icons.access_time,
                  value: '${widget.plan.totalDurationMinutes ~/ 60}h${(widget.plan.totalDurationMinutes % 60).toString().padLeft(2, '0')}',
                  label: 'Durée',
                ),
              ),
              Expanded(
                child: _buildSummaryItem(
                  icon: Icons.commute,
                  value: '${widget.plan.totalTravelMinutes} m',
                  label: 'Trajets',
                ),
              ),
            ],
          ),
        ],
      ),
    );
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
                color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13.5)),
        Text(label,
            style: const TextStyle(color: Colors.white60, fontSize: 11)),
      ],
    );
  }

  Widget _buildMapCard(List<LatLng> mapPolyline, Color primaryColor) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 10,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Icon(Icons.map_outlined, color: primaryColor, size: 18),
                    const SizedBox(width: 8),
                    Text(
                      'Carte du parcours',
                      style: TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 14,
                        color: primaryColor,
                      ),
                    ),
                  ],
                ),
                Text(
                  '${widget.plan.totalDistanceKm.toStringAsFixed(1)} km',
                  style: const TextStyle(fontSize: 12, color: Color(0xFF64748B), fontWeight: FontWeight.w600),
                ),
              ],
            ),
          ),
          SizedBox(
            height: 180,
            child: FlutterMap(
              options: MapOptions(
                initialCenter: mapPolyline.isNotEmpty ? mapPolyline.first : const LatLng(36.8, 10.18),
                initialZoom: 10.5,
              ),
              children: [
                TileLayer(
                  urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                  userAgentPackageName: 'com.safetrip.app',
                ),
                PolylineLayer(
                  polylines: [
                    Polyline(
                      points: mapPolyline,
                      strokeWidth: 4.0,
                      color: const Color(0xFF1a2a5e),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAiSummaryCard(Color primaryColor) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: const [
              Icon(Icons.auto_awesome, color: Color(0xFF6366F1), size: 18),
              SizedBox(width: 8),
              Text(
                'Organisation intelligente',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13.5, color: Color(0xFF1E293B)),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            widget.plan.daySummary!,
            style: const TextStyle(fontSize: 12.5, color: Color(0xFF475569), height: 1.4),
          ),
        ],
      ),
    );
  }

  Widget _buildTimelineSection(Color primaryColor) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Chronologie étape par étape',
          style: TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.bold,
            color: Color(0xFF1E293B),
          ),
        ),
        const SizedBox(height: 14),
        ListView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemCount: widget.plan.steps.length,
          itemBuilder: (context, index) {
            final step = widget.plan.steps[index];
            final isLast = index == widget.plan.steps.length - 1;
            return _buildTimelineStep(step, isLast, primaryColor);
          },
        ),
      ],
    );
  }

  Widget _buildTimelineStep(PlanStepModel step, bool isLast, Color primaryColor) {
    Color stepColor;
    IconData stepIcon;

    switch (step.type) {
      case 'departure':
        stepColor = Colors.green;
        stepIcon = Icons.home;
        break;
      case 'return':
        stepColor = primaryColor;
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
        stepColor = primaryColor;
        stepIcon = Icons.place;
    }

    final isTravel = step.type == 'travel';

    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Heure
          SizedBox(
            width: 52,
            child: Padding(
              padding: const EdgeInsets.only(top: 2.0),
              child: Text(
                step.startTime,
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 13,
                  color: isTravel ? Colors.grey : primaryColor,
                ),
              ),
            ),
          ),

          // Ligne & point vertical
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

          // Contenu de l'étape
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
                      margin: EdgeInsets.zero,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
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
                                      fontSize: 14.5,
                                    ),
                                  ),
                                ),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: step.type == 'meal'
                                        ? Colors.orange.shade50
                                        : Colors.blue.shade50,
                                    borderRadius: BorderRadius.circular(6),
                                  ),
                                  child: Text(
                                    '${step.startTime} - ${step.endTime}',
                                    style: TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.bold,
                                      color: step.type == 'meal'
                                          ? Colors.orange.shade800
                                          : Colors.blue.shade800,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            if (step.description != null && step.description!.isNotEmpty) ...[
                              const SizedBox(height: 6),
                              Text(
                                step.description!,
                                style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ],
                            const SizedBox(height: 8),
                            Row(
                              children: [
                                if (step.openingTime != null && step.closingTime != null) ...[
                                  Icon(Icons.schedule, size: 13, color: Colors.grey.shade600),
                                  const SizedBox(width: 4),
                                  Text(
                                    'Ouvert: ${step.openingTime} - ${step.closingTime}',
                                    style: TextStyle(fontSize: 11, color: Colors.grey.shade600),
                                  ),
                                  const SizedBox(width: 12),
                                ],
                                Icon(Icons.hourglass_bottom, size: 13, color: Colors.grey.shade600),
                                const SizedBox(width: 4),
                                Text(
                                  'Durée: ${step.durationMinutes} min',
                                  style: TextStyle(fontSize: 11, color: Colors.grey.shade600),
                                ),
                              ],
                            ),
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
}
