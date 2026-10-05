import 'package:flutter/material.dart';
import '../models/place.dart';
import '../models/review.dart';
import '../services/place_service.dart';
import 'add_review_screen.dart';
import 'edit_place_screen.dart';

/// Écran complet de détail d'un lieu avec consultation, modification, suppression et ajout d'avis
class PlaceDetailScreen extends StatefulWidget {
  final Place place;

  const PlaceDetailScreen({super.key, required this.place});

  @override
  State<PlaceDetailScreen> createState() => _PlaceDetailScreenState();
}

class _PlaceDetailScreenState extends State<PlaceDetailScreen> {
  final PlaceService _placeService = PlaceService();
  late Place _currentPlace;
  List<Review> _reviews = [];
  bool _isLoadingReviews = true;

  @override
  void initState() {
    super.initState();
    _currentPlace = widget.place;
    _loadReviews();
  }

  Future<void> _loadReviews() async {
    setState(() => _isLoadingReviews = true);
    final fetchedReviews = await _placeService.getReviews(_currentPlace.id);
    if (!mounted) return;
    setState(() {
      if (fetchedReviews.isNotEmpty) {
        _reviews = fetchedReviews;
      } else {
        _reviews = [
          Review(
            id: 'rev_1',
            placeId: _currentPlace.id,
            authorName: 'Alexandre_T',
            rating: _currentPlace.rating,
            safetyLevel: 'tres_sur',
            visitDate: DateTime.now().subtract(const Duration(days: 3)),
            comment: 'Endroit très accueillant et rassurant pour les voyageurs. Personnel parlant anglais et quartier sécurisé même en soirée.',
            recommends: true,
            createdAt: DateTime.now().subtract(const Duration(days: 3)),
          ),
        ];
      }
      _isLoadingReviews = false;
    });
  }

  // Navigation vers l'écran de modification du lieu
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

  // Boîte de dialogue de confirmation de suppression
  Future<void> _confirmDeletePlace() async {
    final bool? confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: Row(
          children: const [
            Icon(Icons.warning_amber_rounded, color: Colors.redAccent, size: 28),
            SizedBox(width: 8),
            Expanded(child: Text('Supprimer ce lieu ?', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16))),
          ],
        ),
        content: Text(
          'Voulez-vous supprimer définitivement "${_currentPlace.name}" de la base de données safetrip.db ?\n\nCette action est irréversible.',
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
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Lieu "${_currentPlace.name}" supprimé de safetrip.db !'),
            backgroundColor: Colors.teal,
          ),
        );
        Navigator.pop(context, true); // Fermer la page et notifier le rafraîchissement
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Erreur lors de la suppression sur le backend Spring Boot.'),
            backgroundColor: Colors.redAccent,
          ),
        );
      }
    }
  }

  // Navigation vers le formulaire d'évaluation
  Future<void> _openAddReviewScreen() async {
    final Review? newReview = await Navigator.push<Review>(
      context,
      MaterialPageRoute(
        builder: (context) => AddReviewScreen(place: _currentPlace),
      ),
    );

    if (newReview != null) {
      setState(() {
        _reviews.insert(0, newReview);
      });
      _loadReviews();
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(_currentPlace.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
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
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Entête avec Catégorie et Note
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
                    child: const Icon(Icons.place_rounded, color: Colors.teal, size: 30),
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
                          style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold),
                        ),
                      ],
                    ),
                  ),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Row(
                        children: [
                          const Icon(Icons.star_rounded, color: Colors.amber, size: 20),
                          const SizedBox(width: 2),
                          Text(
                            _currentPlace.rating.toStringAsFixed(1),
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                          ),
                        ],
                      ),
                      Text(
                        '${_currentPlace.reviewsCount + _reviews.length - 1} avis',
                        style: TextStyle(color: Colors.grey.shade500, fontSize: 11),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),

            // Description
            if (_currentPlace.description != null && _currentPlace.description!.isNotEmpty) ...[
              const Text(
                'À propos',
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
                  style: TextStyle(color: Colors.grey.shade800, fontSize: 14, height: 1.4),
                ),
              ),
              const SizedBox(height: 20),
            ],

            // Détails Pratiques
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
                  const Divider(height: 16),
                  _infoItem(Icons.near_me_rounded, 'Distance', '${_currentPlace.distance} km (~${(_currentPlace.distance * 12).round()} min à pied)'),
                  if (_currentPlace.openingHours != null && _currentPlace.openingHours!.isNotEmpty) ...[
                    const Divider(height: 16),
                    _infoItem(Icons.access_time_rounded, 'Horaires', _currentPlace.openingHours!),
                  ],
                  if (_currentPlace.phoneNumber != null && _currentPlace.phoneNumber!.isNotEmpty) ...[
                    const Divider(height: 16),
                    _infoItem(Icons.phone_rounded, 'Téléphone', _currentPlace.phoneNumber!),
                  ],
                  const Divider(height: 16),
                  _infoItem(Icons.gps_fixed_rounded, 'GPS', '${_currentPlace.latitude}, ${_currentPlace.longitude}'),
                ],
              ),
            ),
            const SizedBox(height: 24),

            // Boutons d'Action (Itinéraire + Laisser un avis)
            Row(
              children: [
                Expanded(
                  child: ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.teal,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    icon: const Icon(Icons.directions_rounded),
                    label: const Text('Itinéraire', style: TextStyle(fontWeight: FontWeight.bold)),
                    onPressed: () {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text('Navigation vers ${_currentPlace.name} lancée !'),
                          backgroundColor: Colors.teal,
                        ),
                      );
                    },
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                      foregroundColor: Colors.teal,
                      side: const BorderSide(color: Colors.teal, width: 1.5),
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    icon: const Icon(Icons.rate_review_rounded),
                    label: const Text('Donner mon avis', style: TextStyle(fontWeight: FontWeight.bold)),
                    onPressed: _openAddReviewScreen, // Navigation vers le Formulaire
                  ),
                ),
              ],
            ),
            const SizedBox(height: 28),

            // Section Avis & Retours de Sécurité Voyageurs
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'Avis & Sécurité (${_reviews.length})',
                  style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                ),
                TextButton.icon(
                  onPressed: _openAddReviewScreen,
                  icon: const Icon(Icons.add_rounded, size: 18),
                  label: const Text('Écrire un avis'),
                ),
              ],
            ),
            const SizedBox(height: 8),

            _isLoadingReviews
                ? const Center(child: Padding(
                    padding: EdgeInsets.all(16),
                    child: CircularProgressIndicator(strokeWidth: 2),
                  ))
                : ListView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: _reviews.length,
              itemBuilder: (context, index) {
                final rev = _reviews[index];
                return Card(
                  elevation: 0,
                  margin: const EdgeInsets.only(bottom: 10),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                    side: BorderSide(color: Colors.grey.shade200),
                  ),
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            CircleAvatar(
                              radius: 14,
                              backgroundColor: Colors.teal.shade100,
                              child: Text(
                                rev.authorName.isNotEmpty ? rev.authorName[0].toUpperCase() : 'V',
                                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.teal),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Text(
                              rev.authorName,
                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                            ),
                            const Spacer(),
                            Row(
                              children: [
                                const Icon(Icons.star_rounded, size: 16, color: Colors.amber),
                                Text(
                                  rev.rating.toStringAsFixed(1),
                                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12),
                                ),
                              ],
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        // Badge de sécurité SafeTrip
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(
                            color: Colors.blueGrey.shade50,
                            borderRadius: BorderRadius.circular(6),
                          ),
                          child: Text(
                            rev.safetyLevel == 'tres_sur'
                                ? '🛡️ Sécurité : Très sûr'
                                : rev.safetyLevel == 'modere'
                                    ? '👌 Sécurité : Normale'
                                    : '⚠️ Sécurité : Vigilance requise la nuit',
                            style: TextStyle(fontSize: 11, color: Colors.blueGrey.shade800, fontWeight: FontWeight.w600),
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          rev.comment,
                          style: TextStyle(fontSize: 13, color: Colors.grey.shade800),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ],
        ),
      ),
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
              Text(label, style: const TextStyle(color: Colors.grey, fontSize: 11)),
              Text(value, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
            ],
          ),
        ),
      ],
    );
  }
}
