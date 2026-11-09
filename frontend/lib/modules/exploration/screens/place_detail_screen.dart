import 'dart:async';
import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:latlong2/latlong.dart';
import '../../../../services/location_service.dart';
import '../../../../services/module4_api_service.dart';
import '../../../../models/module4_models.dart';
import '../../../../api_service.dart';
import '../models/place.dart';
import '../models/review.dart';
import '../services/place_service.dart';
import 'edit_place_screen.dart';
import 'navigation_screen.dart';
import 'route_preview_screen.dart';
import '../../../../screens/itinerary_planner_screen.dart';
import '../../../../widgets/custom_bottom_nav_bar.dart';
import '../../../widgets/safetrip_background.dart';

/// Ã‰cran complet de dÃ©tail d'un lieu avec consultation, modification, suppression et ajout d'avis
class PlaceDetailScreen extends StatefulWidget {
  final Place place;

  const PlaceDetailScreen({super.key, required this.place});

  @override
  State<PlaceDetailScreen> createState() => _PlaceDetailScreenState();

  /// Formulaire d'avis officiel rÃ©utilisable dans toute l'application
  static Future<double?> showReviewDialog(
    BuildContext context,
    Place place, {
    bool isVerified = false,
  }) async {
    int rating = 5;
    final commentController = TextEditingController();

    final result = await showDialog<double>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (context, setDialogState) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          title: const Text(
            'Donner un avis',
            style: TextStyle(fontWeight: FontWeight.bold),
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (isVerified) ...[
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  margin: const EdgeInsets.only(bottom: 12),
                  decoration: BoxDecoration(
                    color: const Color(0xFFECFDF5),
                    borderRadius: BorderRadius.circular(6),
                    border: Border.all(color: const Color(0xFF10B981).withValues(alpha: 0.3)),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: const [
                      Icon(Icons.verified_rounded, size: 14, color: Color(0xFF10B981)),
                      SizedBox(width: 4),
                      Text(
                        'Avis vÃ©rifiÃ© aprÃ¨s visite rÃ©elle',
                        style: TextStyle(
                          fontSize: 11,
                          color: Color(0xFF047857),
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              const Text(
                'Votre note (1 Ã  5 Ã©toiles) :',
                style: TextStyle(fontWeight: FontWeight.w500, fontSize: 13),
              ),
              const SizedBox(height: 8),
              Center(
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(5, (index) {
                      return IconButton(
                        padding: const EdgeInsets.symmetric(horizontal: 4),
                        constraints: const BoxConstraints(),
                        iconSize: 32,
                        icon: Icon(
                          index < rating ? Icons.star_rounded : Icons.star_outline_rounded,
                          color: Colors.amber,
                          size: 32,
                        ),
                        onPressed: () {
                          setDialogState(() => rating = index + 1);
                        },
                      );
                    }),
                  ),
                ),
              ),
              const SizedBox(height: 16),
              TextField(
                controller: commentController,
                maxLines: 3,
                decoration: InputDecoration(
                  labelText: 'Votre commentaire (optionnel)',
                  hintText: 'Partagez votre expÃ©rience...',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(10),
                  ),
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx, null),
              child: const Text('Annuler', style: TextStyle(color: Colors.grey)),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF1E293B),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
              onPressed: () async {
                final nav = Navigator.of(ctx);
                final scaffoldMessenger = ScaffoldMessenger.of(context);
                final commentText = commentController.text.trim();

                String authorName = 'Voyageur';
                String userId = 'user_anonymous';
                try {
                  final cached = await ApiService.getUser();
                  if (cached != null) {
                    final cName = cached['fullName'] ?? cached['full_name'];
                    if (cName != null && cName.toString().trim().isNotEmpty) {
                      authorName = cName.toString().trim();
                    }
                    if (cached['id'] != null) {
                      userId = cached['id'].toString().trim();
                    }
                  }
                  final me = await ApiService.getMe();
                  final userObj = me['user'] ?? me;
                  final rName = userObj['fullName'] ?? userObj['full_name'];
                  if (rName != null && rName.toString().trim().isNotEmpty) {
                    authorName = rName.toString().trim();
                  }
                  if (userObj['id'] != null) {
                    userId = userObj['id'].toString().trim();
                  }
                } catch (_) {}

                // 1. Enregistrer dans backend-module2 (recalcule moyenne & nb avis)
                try {
                  final rev = Review(
                    id: '',
                    placeId: place.id,
                    userId: userId,
                    authorName: authorName,
                    rating: rating.toDouble(),
                    safetyLevel: 'tres_sur',
                    visitDate: DateTime.now(),
                    comment: commentText,
                    recommends: rating >= 4,
                    createdAt: DateTime.now(),
                    isVerified: isVerified,
                  );
                  await PlaceService().addReview(rev);
                } catch (_) {}

                // 2. Synchroniser dans Module 4 pour IA Insights
                try {
                  await Module4ApiService.createEvaluation({
                    'activityId': place.id,
                    'rating': rating,
                    'comment': commentText,
                    'name': place.name,
                    'location': place.address,
                    'category': place.type,
                    'latitude': place.latitude,
                    'longitude': place.longitude,
                    'isVerified': isVerified,
                  });
                } catch (_) {}

                nav.pop(rating.toDouble());

                scaffoldMessenger.showSnackBar(
                  const SnackBar(
                    content: Text('Votre avis a bien Ã©tÃ© enregistrÃ© !'),
                    backgroundColor: Colors.green,
                  ),
                );
              },
              child: const Text('Publier'),
            ),
          ],
        ),
      ),
    );

    return result;
  }
}

class _PlaceDetailScreenState extends State<PlaceDetailScreen> {
  final PlaceService _placeService = PlaceService();
  late Place _currentPlace;
  List<Review> _reviews = [];
  bool _isLoadingReviews = true;
  double? _liveDistanceKm;
  StreamSubscription<Position>? _gpsSubscription;
  bool _isFavorite = false;
  bool _isFavLoading = false;
  Map<String, dynamic>? _aiInsights;
  bool _isLoadingInsights = true;

  @override
  void initState() {
    super.initState();
    _currentPlace = widget.place;
    _liveDistanceKm = widget.place.distance > 0 ? widget.place.distance : null;
    _checkFavorite();
    _loadReviews();
    _initLiveLocation();
  }

  Future<void> _loadAiInsights() async {
    // Si 0 avis rÃ©el, ne pas appeler Gemini ni afficher l'analyse
    if (_reviews.isEmpty) {
      if (mounted) {
        setState(() {
          _aiInsights = null;
          _isLoadingInsights = false;
        });
      }
      return;
    }

    try {
      final insights = await Module4ApiService.getReviewInsights(
        _currentPlace.id,
        name: _currentPlace.name,
        location: _currentPlace.address,
        category: _currentPlace.type,
        rating: _currentPlace.rating,
      );
      if (mounted) {
        setState(() {
          _aiInsights = insights;
          _isLoadingInsights = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _isLoadingInsights = false);
    }
  }

  @override
  void dispose() {
    _gpsSubscription?.cancel();
    super.dispose();
  }

  /// RÃ©cupÃ¨re la position en direct et s'abonne aux mouvements
  Future<void> _initLiveLocation() async {
    final pos = await LocationService.getCurrentPosition();
    if (pos != null && mounted) {
      _recalculateDistance(pos.latitude, pos.longitude);
    }

    _gpsSubscription = LocationService.getPositionStream(
      accuracy: LocationAccuracy.medium,
      distanceFilter: 10,
    ).listen((newPos) {
      if (mounted) {
        _recalculateDistance(newPos.latitude, newPos.longitude);
      }
    });
  }

  void _recalculateDistance(double userLat, double userLng) {
    final d = LocationService.getDistanceKm(
      userLat,
      userLng,
      _currentPlace.latitude,
      _currentPlace.longitude,
    );
    setState(() {
      _liveDistanceKm = double.parse(d.toStringAsFixed(2));
    });
  }

  Future<void> _checkFavorite() async {
    try {
      final isFav = await Module4ApiService.isFavorite(_currentPlace.id);
      if (mounted) setState(() => _isFavorite = isFav);
    } catch (_) {}
  }

  Future<void> _toggleFavorite() async {
    setState(() => _isFavLoading = true);
    try {
      if (_isFavorite) {
        // DÃ©jÃ  en favoris : ouvrir directement le dialogue d'action pour planifier ou continuer
        _showFavoriteSuccessDialog(alreadyInFavorites: true);
      } else {
        final ok = await Module4ApiService.addFavorite(
          _currentPlace.id,
          notes: _currentPlace.name,
          extra: {
            'name': _currentPlace.name,
            'description': _currentPlace.description,
            'category': _currentPlace.type,
            'location': _currentPlace.address,
            'latitude': _currentPlace.latitude,
            'longitude': _currentPlace.longitude,
          },
        );
        if (ok && mounted) {
          setState(() => _isFavorite = true);
          _showFavoriteSuccessDialog(alreadyInFavorites: false);
        }
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Erreur: $e'), backgroundColor: Colors.red),
        );
      }
    } finally {
      if (mounted) setState(() => _isFavLoading = false);
    }
  }

  void _showFavoriteSuccessDialog({bool alreadyInFavorites = false}) {
    showDialog(
      context: context,
      barrierDismissible: true,
      builder: (dialogCtx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
        contentPadding: const EdgeInsets.fromLTRB(20, 20, 20, 16),
        title: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: Colors.red.shade50,
                shape: BoxShape.circle,
              ),
              child: const Icon(Icons.favorite, color: Colors.redAccent, size: 24),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                alreadyInFavorites ? 'Lieu en favoris' : 'AjoutÃ© aux favoris !',
                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 17),
              ),
            ),
          ],
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              alreadyInFavorites
                  ? '${_currentPlace.name} fait dÃ©jÃ  partie de vos favoris.'
                  : '${_currentPlace.name} a Ã©tÃ© enregistrÃ© avec succÃ¨s dans vos favoris.',
              style: const TextStyle(fontSize: 14, color: Color(0xFF334155)),
            ),
            const SizedBox(height: 10),
            const Text(
              'Que souhaitez-vous faire ?',
              style: TextStyle(fontSize: 13, color: Color(0xFF64748B), fontWeight: FontWeight.w500),
            ),
          ],
        ),
        actionsPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        actions: [
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  style: OutlinedButton.styleFrom(
                    side: const BorderSide(color: Color(0xFFCBD5E1)),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    padding: const EdgeInsets.symmetric(vertical: 12),
                  ),
                  onPressed: () {
                    Navigator.pop(dialogCtx);
                    // Continuer Ã  explorer -> retour vers Explorer
                    Navigator.pop(context);
                  },
                  child: const Text(
                    'Continuer Ã  explorer',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: Color(0xFF475569)),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF1a2a5e),
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    padding: const EdgeInsets.symmetric(vertical: 12),
                  ),
                  onPressed: () {
                    Navigator.pop(dialogCtx);
                    // Planifier mon voyage -> Day Planner avec ce lieu prÃ©sÃ©lectionnÃ©
                    Navigator.push(
                      context,
                      MaterialPageRoute(
                        builder: (_) => ItineraryPlannerScreen(
                          initialSelectedActivityIds: [_currentPlace.id],
                          initialPlaceId: _currentPlace.id,
                          initialPlace: _currentPlace,
                        ),
                      ),
                    );
                  },
                  child: const Text(
                    'Planifier mon voyage',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.bold),
                  ),
                ),
              ),
            ],
          ),
          if (alreadyInFavorites) ...[
            const SizedBox(height: 6),
            Center(
              child: TextButton(
                onPressed: () async {
                  Navigator.pop(dialogCtx);
                  await _removeThisFavorite();
                },
                child: const Text(
                  'Retirer des favoris',
                  style: TextStyle(color: Colors.redAccent, fontSize: 12),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Future<void> _removeThisFavorite() async {
    setState(() => _isFavLoading = true);
    try {
      final ok = await Module4ApiService.removeFavoriteByActivityId(_currentPlace.id);
      if (!ok) {
        final favs = await Module4ApiService.getFavorites();
        final match = favs.firstWhere(
          (f) => f.activityId == _currentPlace.id,
          orElse: () => FavoriteModel(id: '', userId: '', activityId: ''),
        );
        if (match.id.isNotEmpty) {
          await Module4ApiService.removeFavorite(match.id);
        }
      }
      if (mounted) {
        setState(() => _isFavorite = false);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('RetirÃ© des favoris'), duration: Duration(seconds: 2)),
        );
      }
    } catch (_) {
    } finally {
      if (mounted) setState(() => _isFavLoading = false);
    }
  }

  void _showAddReviewDialog() async {
    final rating = await PlaceDetailScreen.showReviewDialog(
      context,
      _currentPlace,
      isVerified: false,
    );
    if (rating != null && mounted) {
      final updatedPlace = await _placeService.getPlaceById(
        _currentPlace.id,
        latitude: _currentPlace.latitude,
        longitude: _currentPlace.longitude,
      );
      if (updatedPlace != null && mounted) {
        setState(() {
          _currentPlace = updatedPlace;
        });
      }
      await _loadReviews();
      _loadAiInsights();
    }
  }

  Future<void> _loadReviews() async {
    setState(() => _isLoadingReviews = true);
    final fetchedReviews = await _placeService.getReviews(_currentPlace.id);
    List<Review> combined = List.from(fetchedReviews);

    try {
      final module4Evals = await Module4ApiService.getActivityEvaluations(_currentPlace.id);
      for (final ev in module4Evals) {
        final alreadyPresent = combined.any((r) =>
            (r.userId != null && r.userId == ev.userId) ||
            (r.comment == ev.comment && (r.rating - ev.rating.toDouble()).abs() < 0.1));
        if (!alreadyPresent) {
          combined.insert(0, Review(
            id: ev.id,
            placeId: _currentPlace.id,
            userId: ev.userId,
            authorName: ev.userName ?? 'Voyageur',
            rating: ev.rating.toDouble(),
            safetyLevel: 'tres_sur',
            visitDate: DateTime.now(),
            comment: ev.comment ?? '',
            recommends: ev.rating >= 4,
            createdAt: ev.createdAt != null ? DateTime.tryParse(ev.createdAt!) ?? DateTime.now() : DateTime.now(),
          ));
        }
      }
    } catch (_) {}

    if (!mounted) return;
    setState(() {
      _reviews = combined;
      _isLoadingReviews = false;
    });

    // Si aucun avis rÃ©el, ne pas appeler Gemini ni afficher l'analyse
    if (_reviews.isEmpty) {
      setState(() {
        _aiInsights = null;
        _isLoadingInsights = false;
      });
    } else {
      _loadAiInsights();
    }
  }

  // Navigation vers l'Ã©cran de modification du lieu
  Future<void> _openEditPlaceScreen() async {
    final Place? updated = await Navigator.push<Place>(
      context,
      MaterialPageRoute(
        builder: (context) => EditPlaceScreen(place: _currentPlace),
      ),
    );

    if (updated != null) {
      setState(() {
        _currentPlace = updated;
      });
    }
  }

  // BoÃ®te de dialogue de confirmation de suppression
  Future<void> _confirmDeletePlace() async {
    final bool? confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: Row(
          children: const [
            Icon(Icons.warning_amber_rounded, color: Colors.redAccent, size: 28),
            SizedBox(width: 8),
            Expanded(
                child: Text('Supprimer ce lieu ?',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16))),
          ],
        ),
        content: Text(
          'Voulez-vous supprimer dÃ©finitivement "${_currentPlace.name}" ?\n\nCette action est irrÃ©versible.',
          style: const TextStyle(height: 1.4, fontSize: 13),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Annuler', style: TextStyle(color: Colors.grey)),
          ),
          ElevatedButton.icon(
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.redAccent,
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
            ),
            icon: const Icon(Icons.delete_forever_rounded, size: 18),
            label: const Text('Supprimer'),
            onPressed: () => Navigator.pop(ctx, true),
          ),
        ],
      ),
    );

    if (confirmed == true) {
      final success = await _placeService.deletePlace(_currentPlace.id);
      if (!mounted) return;
      if (success) {
        // Retirer immÃ©diatement des favoris
        try {
          await Module4ApiService.removeFavoriteByActivityId(_currentPlace.id);
        } catch (_) {}

        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Lieu "${_currentPlace.name}" supprimÃ© !'),
            backgroundColor: Colors.teal,
          ),
        );
        Navigator.pop(context, true);
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Erreur lors de la suppression sur le backend.'),
            backgroundColor: Colors.redAccent,
          ),
        );
      }
    }
  }

  /// Ouvre la prÃ©visualisation de l'itinÃ©raire GPS complet (liste des Ã©tapes)
  void _openMapWithRoute() {
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => RoutePreviewScreen(place: _currentPlace),
      ),
    );
  }

  /// Ouvre l'Ã©cran de guidage vocal GPS rÃ©el (turn-by-turn en franÃ§ais)
  Future<void> _openGoogleMapsNavigation() async {
    final userPos = await LocationService.getCurrentPosition();
    if (!mounted) return;

    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => NavigationScreen(
          place: _currentPlace,
          initialPosition: userPos != null
              ? LatLng(userPos.latitude, userPos.longitude)
              : null,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      bottomNavigationBar: const SafeTripBottomNavBar(currentIndex: 1),
      appBar: AppBar(
        title: Text(_currentPlace.name,
            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded),
          onPressed: () => Navigator.pop(context, true),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.edit_rounded, color: Colors.teal),
            tooltip: 'Modifier ce lieu dans la base',
            onPressed: _openEditPlaceScreen,
          ),
          IconButton(
            icon: const Icon(Icons.delete_outline_rounded, color: Colors.redAccent),
            tooltip: 'Supprimer ce lieu de la base',
            onPressed: _confirmDeletePlace,
          ),
        ],
      ),
      body: SafeTripBackground(
        child: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // EntÃªte avec CatÃ©gorie et Note
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: Colors.grey.shade200),
              ),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: Colors.teal.shade50,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child:
                        const Icon(Icons.place_rounded, color: Colors.teal, size: 30),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _currentPlace.type.toUpperCase(),
                          style: const TextStyle(
                            color: Colors.teal,
                            fontWeight: FontWeight.bold,
                            fontSize: 12,
                          ),
                        ),
                        Text(
                          _currentPlace.name,
                          style: const TextStyle(
                              fontSize: 17, fontWeight: FontWeight.bold),
                        ),
                      ],
                    ),
                  ),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      if (_currentPlace.reviewsCount == 0 && _reviews.isEmpty)
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: Colors.grey.shade100,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            'Aucun avis',
                            style: TextStyle(
                              color: Colors.grey.shade600,
                              fontWeight: FontWeight.w600,
                              fontSize: 12,
                            ),
                          ),
                        )
                      else ...[
                        Row(
                          children: [
                            const Icon(Icons.star_rounded,
                                color: Colors.amber, size: 20),
                            const SizedBox(width: 2),
                            Text(
                              _currentPlace.rating.toStringAsFixed(1),
                              style: const TextStyle(
                                  fontWeight: FontWeight.bold, fontSize: 14),
                            ),
                          ],
                        ),
                        Text(
                          '${_currentPlace.reviewsCount > 0 ? _currentPlace.reviewsCount : _reviews.length} avis',
                          style: TextStyle(
                              color: Colors.grey.shade500, fontSize: 11),
                        ),
                      ],
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),

            // Description
            if (_currentPlace.description != null &&
                _currentPlace.description!.isNotEmpty) ...[
              const Text(
                'Ã€ propos',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 8),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: Colors.grey.shade200),
                ),
                child: Text(
                  _currentPlace.description!,
                  style: TextStyle(
                      color: Colors.grey.shade800, fontSize: 14, height: 1.4),
                ),
              ),
              const SizedBox(height: 20),
            ],

            // DÃ©tails Pratiques
            const Text(
              'Informations pratiques',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.grey.shade200),
              ),
              child: Column(
                children: [
                  _infoItem(Icons.pin_drop_rounded, 'Adresse', _currentPlace.address),
                  if (_liveDistanceKm != null && _liveDistanceKm! > 0) ...[
                    const Divider(height: 16),
                    _infoItem(
                      Icons.near_me_rounded,
                      'Distance & Temps estimÃ©',
                      '${_liveDistanceKm!.toStringAsFixed(2)} km\nâ³ ${LocationService.formatEstimatedTime(_liveDistanceKm!)}',
                    ),
                  ],
                  if (_currentPlace.openingHours != null &&
                      _currentPlace.openingHours!.isNotEmpty) ...[
                    const Divider(height: 16),
                    _infoItem(Icons.access_time_rounded, 'Horaires',
                        _currentPlace.openingHours!),
                  ],
                  if (_currentPlace.phoneNumber != null &&
                      _currentPlace.phoneNumber!.isNotEmpty) ...[
                    const Divider(height: 16),
                    _infoItem(Icons.phone_rounded, 'TÃ©lÃ©phone',
                        _currentPlace.phoneNumber!),
                  ],
                  const Divider(height: 16),
                  _infoItem(
                    Icons.gps_fixed_rounded,
                    'CoordonnÃ©es GPS',
                    '${_currentPlace.latitude.toStringAsFixed(5)}, ${_currentPlace.longitude.toStringAsFixed(5)}',
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),

            // Boutons d'Action
            Row(
              children: [
                // Bouton ðŸ§­ ItinÃ©raire
                Expanded(
                  child: ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.teal,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12)),
                    ),
                    icon: const Icon(Icons.alt_route_rounded),
                    label: const Text('ðŸ§­ ItinÃ©raire',
                        style: TextStyle(fontWeight: FontWeight.bold)),
                    onPressed: _openMapWithRoute,
                  ),
                ),
                const SizedBox(width: 12),
                // Bouton DÃ©marrer (Navigation rÃ©elle)
                Expanded(
                  child: ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF046A52), // Vert navigation
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12)),
                      elevation: 2,
                    ),
                    icon: const Icon(Icons.navigation_rounded),
                    label: const Text('DÃ©marrer',
                        style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                    onPressed: _openGoogleMapsNavigation,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            // Actions Module 4 : Save to Favorites & Add Review
            Row(
              children: [
                // Bouton Save to Favorites
                Expanded(
                  child: OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                      foregroundColor: _isFavorite ? Colors.redAccent : const Color(0xFF1E293B),
                      side: BorderSide(
                        color: _isFavorite ? Colors.redAccent : Colors.grey.shade400,
                        width: 1.2,
                      ),
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12)),
                    ),
                    icon: _isFavLoading
                        ? const SizedBox(
                            width: 16,
                            height: 16,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : Icon(
                            _isFavorite ? Icons.favorite : Icons.favorite_border,
                            color: Colors.redAccent,
                            size: 18,
                          ),
                    label: FittedBox(
                      fit: BoxFit.scaleDown,
                      child: Text(
                        _isFavorite ? 'Saved to Favorites' : 'Save to Favorites',
                        style: const TextStyle(fontWeight: FontWeight.bold),
                      ),
                    ),
                    onPressed: _isFavLoading ? null : _toggleFavorite,
                  ),
                ),

              ],
            ),
            const SizedBox(height: 20),

            // Section AI Review Insights (Gemini) - TÃ¢che IA Voyageurs uniquement
            _buildAiReviewInsightsCard(),
            const SizedBox(height: 20),

            // Section Avis des voyageurs (liste individuelle)
            _buildReviewsListSection(),
            const SizedBox(height: 24),
          ],
        ),
      ),
      )
    );
  }

  Widget _infoItem(IconData icon, String label, String value) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 18, color: Colors.teal),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(label,
                  style: const TextStyle(color: Colors.grey, fontSize: 11)),
              Text(value,
                  style: const TextStyle(
                      fontWeight: FontWeight.w600, fontSize: 13)),
            ],
          ),
        ),
      ],
    );
  }

  /// Section liste des avis individuels des voyageurs
  Widget _buildReviewsListSection() {
    if (_isLoadingReviews) {
      return const Center(
        child: Padding(
          padding: EdgeInsets.all(16),
          child: CircularProgressIndicator(),
        ),
      );
    }

    if (_reviews.isEmpty) {
      return const SizedBox.shrink();
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            const Icon(Icons.rate_review_rounded, size: 20, color: Color(0xFF1E293B)),
            const SizedBox(width: 8),
            Text(
              'Avis des voyageurs (${_reviews.length})',
              style: const TextStyle(
                fontWeight: FontWeight.bold,
                fontSize: 16,
                color: Color(0xFF1E293B),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        ...List.generate(
          _reviews.length > 5 ? 5 : _reviews.length,
          (index) => _buildReviewCard(_reviews[index]),
        ),
        if (_reviews.length > 5)
          Center(
            child: TextButton(
              onPressed: () {
                showModalBottomSheet(
                  context: context,
                  isScrollControlled: true,
                  shape: const RoundedRectangleBorder(
                    borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
                  ),
                  builder: (_) => DraggableScrollableSheet(
                    initialChildSize: 0.7,
                    maxChildSize: 0.9,
                    minChildSize: 0.4,
                    expand: false,
                    builder: (_, scrollController) => Column(
                      children: [
                        Container(
                          margin: const EdgeInsets.symmetric(vertical: 8),
                          width: 40,
                          height: 4,
                          decoration: BoxDecoration(
                            color: Colors.grey.shade300,
                            borderRadius: BorderRadius.circular(2),
                          ),
                        ),
                        Padding(
                          padding: const EdgeInsets.all(16),
                          child: Text(
                            'Tous les avis (${_reviews.length})',
                            style: const TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 18,
                            ),
                          ),
                        ),
                        Expanded(
                          child: ListView.builder(
                            controller: scrollController,
                            padding: const EdgeInsets.symmetric(horizontal: 16),
                            itemCount: _reviews.length,
                            itemBuilder: (_, i) => _buildReviewCard(_reviews[i]),
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
              child: Text(
                'Voir tous les avis (${_reviews.length})',
                style: const TextStyle(
                  color: Color(0xFF3B82F6),
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ),
      ],
    );
  }

  /// Carte individuelle d'un avis
  Widget _buildReviewCard(Review review) {
    final initials = review.authorName.isNotEmpty
        ? review.authorName.substring(0, 1).toUpperCase()
        : 'V';
    final dateStr = '${review.createdAt.day.toString().padLeft(2, '0')}/${review.createdAt.month.toString().padLeft(2, '0')}/${review.createdAt.year}';

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              // Avatar
              CircleAvatar(
                radius: 18,
                backgroundColor: const Color(0xFF3B82F6),
                child: Text(
                  initials,
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.bold,
                    fontSize: 14,
                  ),
                ),
              ),
              const SizedBox(width: 10),
              // Nom et date
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      review.authorName.isNotEmpty ? review.authorName : 'Voyageur',
                      style: const TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 13.5,
                        color: Color(0xFF1E293B),
                      ),
                    ),
                    Text(
                      dateStr,
                      style: const TextStyle(
                        fontSize: 11,
                        color: Color(0xFF94A3B8),
                      ),
                    ),
                  ],
                ),
              ),
              // Ã‰toiles
              Row(
                mainAxisSize: MainAxisSize.min,
                children: List.generate(5, (i) => Icon(
                  i < review.rating.round() ? Icons.star_rounded : Icons.star_outline_rounded,
                  size: 16,
                  color: Colors.amber,
                )),
              ),
            ],
          ),
          // Badge vÃ©rifiÃ©
          if (review.isVerified) ...[
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
              decoration: BoxDecoration(
                color: const Color(0xFFECFDF5),
                borderRadius: BorderRadius.circular(6),
                border: Border.all(color: const Color(0xFFA7F3D0)),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: const [
                  Icon(Icons.verified_rounded, size: 13, color: Color(0xFF10B981)),
                  SizedBox(width: 4),
                  Text(
                    'Avis vÃ©rifiÃ©',
                    style: TextStyle(
                      fontSize: 10.5,
                      color: Color(0xFF047857),
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ],
              ),
            ),
          ],
          // Commentaire
          if (review.comment.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              review.comment,
              style: const TextStyle(
                fontSize: 13,
                color: Color(0xFF475569),
                height: 1.4,
              ),
            ),
          ],
        ],
      ),
    );
  }

  /// Carte AI Review Insights basÃ©e sur Gemini et les avis rÃ©els PostgreSQL
  Widget _buildAiReviewInsightsCard() {
    final int totalReviews =
        _reviews.isNotEmpty ? _reviews.length : _currentPlace.reviewsCount;
    final bool hasNoReviews = totalReviews == 0 ||
        _aiInsights == null ||
        _aiInsights?['hasEnoughReviews'] == false;

    final int positivePercent =
        (_aiInsights?['positivePercent'] as num?)?.toInt() ?? 0;
    final int negativePercent =
        (_aiInsights?['negativePercent'] as num?)?.toInt() ?? 0;
    final int neutralPercent =
        (_aiInsights?['neutralPercent'] as num?)?.toInt() ?? 0;
    final String overallSentiment =
        _aiInsights?['overallSentiment'] ?? 'Positif';

    final List<dynamic> rawPos = _aiInsights?['positivePoints'] ?? [];
    final List<String> positivePoints =
        rawPos.map((e) => e.toString()).toList();

    final List<dynamic> rawNeg = _aiInsights?['negativePoints'] ?? [];
    final List<String> negativePoints =
        rawNeg.map((e) => e.toString()).toList();

    final String smartSummary = _aiInsights?['smartSummary'] ?? '';
    final String visitorTips = _aiInsights?['visitorTips'] ?? '';

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Bandeau supÃ©rieur violet clair avec logo Gemini
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              color: const Color(0xFFEEF2FF),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: const [
                      Icon(Icons.auto_awesome, color: Color(0xFF8B5CF6), size: 20),
                      SizedBox(width: 8),
                      Text(
                        'AI Review Insights',
                        style: TextStyle(
                          fontWeight: FontWeight.bold,
                          fontSize: 16,
                          color: Color(0xFF1E293B),
                        ),
                      ),
                    ],
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: const Color(0xFFE2E8F0), width: 0.8),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        RichText(
                          text: const TextSpan(
                            children: [
                              TextSpan(
                                text: 'G',
                                style: TextStyle(
                                  fontWeight: FontWeight.w900,
                                  fontSize: 12,
                                  color: Color(0xFF4285F4),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 4),
                        const Text(
                          'Powered by Gemini',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                            color: Color(0xFF475569),
                          ),
                        ),
                        if (_isLoadingInsights) ...[
                          const SizedBox(width: 6),
                          const SizedBox(
                            width: 10,
                            height: 10,
                            child: CircularProgressIndicator(
                              strokeWidth: 1.5,
                              valueColor: AlwaysStoppedAnimation<Color>(Color(0xFF8B5CF6)),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
              ),
            ),

            // Contenu principal : Si 0 avis rÃ©el dans PostgreSQL, afficher UNIQUEMENT le message demandÃ©
            if (hasNoReviews)
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 26),
                child: Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: const BoxDecoration(
                          color: Color(0xFFF1F5F9),
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(
                          Icons.chat_bubble_outline_rounded,
                          color: Color(0xFF8B5CF6),
                          size: 24,
                        ),
                      ),
                      const SizedBox(height: 12),
                      const Text(
                        "Aucun avis pour le moment",
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontSize: 13.5,
                          fontWeight: FontWeight.w600,
                          color: Color(0xFF475569),
                        ),
                      ),
                    ],
                  ),
                ),
              )
            else
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // 1. Cercle de sentiment global + DÃ©tail des avis
                    Row(
                      children: [
                        // Cercle de pourcentage
                        SizedBox(
                          width: 62,
                          height: 62,
                          child: Stack(
                            fit: StackFit.expand,
                            children: [
                              CircularProgressIndicator(
                                value: (positivePercent / 100).clamp(0.0, 1.0),
                                strokeWidth: 6,
                                backgroundColor: const Color(0xFFD1FAE5),
                                valueColor: const AlwaysStoppedAnimation<Color>(
                                  Color(0xFF10B981),
                                ),
                              ),
                              Center(
                                child: Text(
                                  '$positivePercent%',
                                  style: const TextStyle(
                                    fontWeight: FontWeight.bold,
                                    fontSize: 15,
                                    color: Color(0xFF0F172A),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 14),

                        // Sentiment global (Pill)
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'Sentiment global',
                                style: TextStyle(
                                  fontWeight: FontWeight.bold,
                                  fontSize: 13.5,
                                  color: Color(0xFF1E293B),
                                ),
                              ),
                              const SizedBox(height: 5),
                              Container(
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 10, vertical: 3),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFECFDF5),
                                  borderRadius: BorderRadius.circular(8),
                                  border: Border.all(color: const Color(0xFFA7F3D0)),
                                ),
                                child: Text(
                                  overallSentiment,
                                  style: const TextStyle(
                                    color: Color(0xFF059669),
                                    fontWeight: FontWeight.bold,
                                    fontSize: 12,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),

                        // SÃ©parateur vertical
                        Container(
                          width: 1,
                          height: 48,
                          color: const Color(0xFFE2E8F0),
                        ),
                        const SizedBox(width: 14),

                        // RÃ©partition des avis (%)
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            _buildSentimentStatRow(
                                const Color(0xFF10B981), 'Avis positifs', '$positivePercent%'),
                            const SizedBox(height: 5),
                            _buildSentimentStatRow(
                                const Color(0xFFEF4444), 'Avis nÃ©gatifs', '$negativePercent%'),
                            const SizedBox(height: 5),
                            _buildSentimentStatRow(
                                const Color(0xFF94A3B8), 'Avis neutres', '$neutralPercent%'),
                          ],
                        ),
                      ],
                    ),

                    const SizedBox(height: 16),

                    // 2. Points positifs & Points nÃ©gatifs
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // Points positifs
                        Expanded(
                          child: Container(
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: const Color(0xFFF8FAFC),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: const Color(0xFFE2E8F0)),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: const [
                                    Icon(Icons.thumb_up_alt_rounded,
                                        size: 15, color: Color(0xFF10B981)),
                                    SizedBox(width: 6),
                                    Expanded(
                                      child: Text(
                                        'Points positifs',
                                        style: TextStyle(
                                          fontWeight: FontWeight.bold,
                                          fontSize: 12.5,
                                          color: Color(0xFF1E293B),
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 8),
                                if (positivePoints.isEmpty)
                                  const Padding(
                                    padding: EdgeInsets.symmetric(vertical: 4),
                                    child: Text(
                                      'Aucun point spÃ©cifique',
                                      style: TextStyle(
                                        fontSize: 11.5,
                                        color: Color(0xFF64748B),
                                        fontStyle: FontStyle.italic,
                                      ),
                                    ),
                                  )
                                else
                                  ...positivePoints.map((pt) => Padding(
                                        padding: const EdgeInsets.only(bottom: 5),
                                        child: Row(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            const Icon(Icons.check,
                                                size: 14, color: Color(0xFF10B981)),
                                            const SizedBox(width: 5),
                                            Expanded(
                                              child: Text(
                                                pt,
                                                style: const TextStyle(
                                                  fontSize: 11.5,
                                                  color: Color(0xFF334155),
                                                  height: 1.25,
                                                ),
                                              ),
                                            ),
                                          ],
                                        ),
                                      )),
                              ],
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),

                        // Points nÃ©gatifs
                        Expanded(
                          child: Container(
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: const Color(0xFFF8FAFC),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: const Color(0xFFE2E8F0)),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: const [
                                    Icon(Icons.thumb_down_alt_rounded,
                                        size: 15, color: Color(0xFFEF4444)),
                                    SizedBox(width: 6),
                                    Expanded(
                                      child: Text(
                                        'Points nÃ©gatifs',
                                        style: TextStyle(
                                          fontWeight: FontWeight.bold,
                                          fontSize: 12.5,
                                          color: Color(0xFF1E293B),
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 8),
                                if (negativePoints.isEmpty)
                                  const Padding(
                                    padding: EdgeInsets.symmetric(vertical: 4),
                                    child: Text(
                                      'Aucun point nÃ©gatif signalÃ©',
                                      style: TextStyle(
                                        fontSize: 11.5,
                                        color: Color(0xFF64748B),
                                        fontStyle: FontStyle.italic,
                                      ),
                                    ),
                                  )
                                else
                                  ...negativePoints.map((pt) => Padding(
                                        padding: const EdgeInsets.only(bottom: 5),
                                        child: Row(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            const Icon(Icons.close,
                                                size: 14, color: Color(0xFFEF4444)),
                                            const SizedBox(width: 5),
                                            Expanded(
                                              child: Text(
                                                pt,
                                                style: const TextStyle(
                                                  fontSize: 11.5,
                                                  color: Color(0xFF334155),
                                                  height: 1.25,
                                                ),
                                              ),
                                            ),
                                          ],
                                        ),
                                      )),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),

                    const SizedBox(height: 12),

                    // 3. RÃ©sumÃ© intelligent & Conseils aux visiteurs
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // RÃ©sumÃ© intelligent
                        Expanded(
                          child: Container(
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: const Color(0xFFEEF2FF),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: const Color(0xFFE0E7FF)),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: const [
                                    Icon(Icons.article_outlined,
                                        size: 16, color: Color(0xFF4F46E5)),
                                    SizedBox(width: 6),
                                    Expanded(
                                      child: Text(
                                        'RÃ©sumÃ© intelligent',
                                        style: TextStyle(
                                          fontWeight: FontWeight.bold,
                                          fontSize: 12,
                                          color: Color(0xFF1E293B),
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  smartSummary.isNotEmpty
                                      ? smartSummary
                                      : 'SynthÃ¨se basÃ©e sur les avis rÃ©els des voyageurs.',
                                  style: const TextStyle(
                                    fontSize: 11,
                                    color: Color(0xFF475569),
                                    height: 1.3,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),

                        // Conseils aux visiteurs
                        Expanded(
                          child: Container(
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: const Color(0xFFECFDF5),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: const Color(0xFFA7F3D0)),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: const [
                                    Icon(Icons.lightbulb_outline_rounded,
                                        size: 16, color: Color(0xFF059669)),
                                    SizedBox(width: 6),
                                    Expanded(
                                      child: Text(
                                        'Conseils aux visiteurs',
                                        style: TextStyle(
                                          fontWeight: FontWeight.bold,
                                          fontSize: 12,
                                          color: Color(0xFF1E293B),
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  visitorTips.isNotEmpty
                                      ? visitorTips
                                      : 'Prenez en compte les retours rÃ©cents pour votre passage.',
                                  style: const TextStyle(
                                    fontSize: 11,
                                    color: Color(0xFF475569),
                                    height: 1.3,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildSentimentStatRow(Color dotColor, String label, String value) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 7,
          height: 7,
          decoration: BoxDecoration(shape: BoxShape.circle, color: dotColor),
        ),
        const SizedBox(width: 6),
        Text(
          label,
          style: const TextStyle(fontSize: 11.5, color: Color(0xFF475569)),
        ),
        const SizedBox(width: 12),
        Text(
          value,
          style: const TextStyle(
            fontSize: 11.5,
            fontWeight: FontWeight.bold,
            color: Color(0xFF1E293B),
          ),
        ),
      ],
    );
  }
}
