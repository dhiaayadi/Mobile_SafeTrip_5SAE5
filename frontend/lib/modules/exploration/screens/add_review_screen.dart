import 'package:flutter/material.dart';
import '../../../widgets/safetrip_background.dart';
import '../models/place.dart';
import '../models/review.dart';
import '../services/place_service.dart';

/// Formulaire d'Ã©valuation & retour de sÃ©curitÃ© voyageur sur un lieu
/// RÃ©pond directement aux exigences "Form + validator" et "Navigation" du Suivi 1
class AddReviewScreen extends StatefulWidget {
  final Place place;

  const AddReviewScreen({super.key, required this.place});

  @override
  State<AddReviewScreen> createState() => _AddReviewScreenState();
}

class _AddReviewScreenState extends State<AddReviewScreen> {
  // 1. ClÃ© globale de gestion du formulaire
  final _formKey = GlobalKey<FormState>();

  // ContrÃ´leurs pour les champs textuels
  final _authorController = TextEditingController();
  final _commentController = TextEditingController();
  final _dateController = TextEditingController();

  double _rating = 5.0;
  String _safetyLevel = 'tres_sur';
  bool _recommends = true;
  DateTime _selectedDate = DateTime.now();
  bool _isSubmitting = false;

  final List<Map<String, String>> _safetyOptions = [
    {
      'id': 'tres_sur',
      'label': 'ðŸ›¡ï¸ TrÃ¨s sÃ»r (Quartier calme, bien Ã©clairÃ©, rassurant)',
    },
    {
      'id': 'modere',
      'label': 'ðŸ‘Œ SÃ©curitÃ© normale (Standard touristique)',
    },
    {
      'id': 'vigilance_nuit',
      'label': 'âš ï¸ Vigilance recommandÃ©e en soirÃ©e ou la nuit',
    },
    {
      'id': 'deconseille',
      'label': 'ðŸš« DÃ©conseillÃ© aux voyageurs seuls / isolÃ©s',
    },
  ];

  @override
  void initState() {
    super.initState();
    _dateController.text =
        '${_selectedDate.day.toString().padLeft(2, '0')}/${_selectedDate.month.toString().padLeft(2, '0')}/${_selectedDate.year}';
  }

  @override
  void dispose() {
    _authorController.dispose();
    _commentController.dispose();
    _dateController.dispose();
    super.dispose();
  }

  Future<void> _pickDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _selectedDate,
      firstDate: DateTime(2023),
      lastDate: DateTime.now(), // Pas de date future pour un voyage dÃ©jÃ  effectuÃ©
    );
    if (picked != null) {
      setState(() {
        _selectedDate = picked;
        _dateController.text =
            '${picked.day.toString().padLeft(2, '0')}/${picked.month.toString().padLeft(2, '0')}/${picked.year}';
      });
    }
  }

  Future<void> _submitReview() async {
    // 2. DÃ©clenchement de la validation du formulaire
    if (_formKey.currentState!.validate()) {
      setState(() => _isSubmitting = true);

      final reviewToSave = Review(
        id: '',
        placeId: widget.place.id,
        authorName: _authorController.text.trim(),
        rating: _rating,
        safetyLevel: _safetyLevel,
        visitDate: _selectedDate,
        comment: _commentController.text.trim(),
        recommends: _recommends,
        createdAt: DateTime.now(),
      );

      final placeService = PlaceService();
      final savedReview = await placeService.addReview(reviewToSave);

      if (!mounted) return;
      setState(() => _isSubmitting = false);

      // Navigation retour avec l'avis crÃ©Ã© (enregistrÃ© dans Spring Boot + SQLite)
      Navigator.pop(context, savedReview ?? reviewToSave);

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Merci ${_authorController.text.trim()} ! Votre avis a Ã©tÃ© enregistrÃ© dans la base de donnÃ©es.'),
          backgroundColor: Colors.teal,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Donner mon avis voyageur', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 17)),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded),
          onPressed: () => Navigator.pop(context),
        ),
      ),
      body: SafeTripBackground(
        child: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Form(
          key: _formKey, // Form avec validation
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Rappel du lieu concernÃ©
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: Colors.teal.shade50,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: Colors.teal.shade100),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.place_rounded, color: Colors.teal, size: 24),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Ã‰valuation pour le lieu :', style: TextStyle(fontSize: 11, color: Colors.grey)),
                          Text(
                            widget.place.name,
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15, color: Colors.teal),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),

              // 1. Note gÃ©nÃ©rale par Ã©toiles
              const Text(
                'Note globale de votre expÃ©rience *',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
              ),
              const SizedBox(height: 6),
              Row(
                children: List.generate(5, (index) {
                  final starValue = index + 1.0;
                  return IconButton(
                    iconSize: 34,
                    padding: const EdgeInsets.symmetric(horizontal: 2),
                    constraints: const BoxConstraints(),
                    icon: Icon(
                      starValue <= _rating ? Icons.star_rounded : Icons.star_outline_rounded,
                      color: Colors.amber,
                    ),
                    onPressed: () {
                      setState(() {
                        _rating = starValue;
                      });
                    },
                  );
                }),
              ),
              const SizedBox(height: 16),

              // 2. Nom ou Pseudo avec Validator
              TextFormField(
                controller: _authorController,
                decoration: InputDecoration(
                  labelText: 'Votre nom ou pseudo de voyageur *',
                  hintText: 'Ex: Sarah_Voyage',
                  prefixIcon: const Icon(Icons.person_rounded, color: Colors.teal),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                  filled: true,
                  fillColor: Colors.white,
                ),
                validator: (value) {
                  if (value == null || value.trim().isEmpty) {
                    return 'Veuillez saisir votre nom ou pseudo';
                  }
                  if (value.trim().length < 2) {
                    return 'Le pseudo doit comporter au moins 2 caractÃ¨res';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),

              // 3. Niveau de sÃ©curitÃ© ressenti (SafeTrip SpÃ©cifique !) avec Validator
              DropdownButtonFormField<String>(
                initialValue: _safetyLevel,
                isExpanded: true,
                decoration: InputDecoration(
                  labelText: 'Niveau de sÃ©curitÃ© ressenti (SafeTrip) *',
                  prefixIcon: const Icon(Icons.security_rounded, color: Colors.teal),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                  filled: true,
                  fillColor: Colors.white,
                ),
                items: _safetyOptions.map((opt) {
                  return DropdownMenuItem<String>(
                    value: opt['id'],
                    child: Text(
                      opt['label']!,
                      style: const TextStyle(fontSize: 13),
                      overflow: TextOverflow.ellipsis,
                    ),
                  );
                }).toList(),
                onChanged: (val) {
                  if (val != null) {
                    setState(() => _safetyLevel = val);
                  }
                },
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return 'Veuillez sÃ©lectionner votre perception de sÃ©curitÃ©';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),

              // 4. Date de visite avec DatePicker et Validator
              TextFormField(
                controller: _dateController,
                readOnly: true,
                onTap: _pickDate,
                decoration: InputDecoration(
                  labelText: 'Date de votre passage / visite *',
                  prefixIcon: const Icon(Icons.calendar_today_rounded, color: Colors.teal),
                  suffixIcon: const Icon(Icons.edit_calendar_rounded, size: 20),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                  filled: true,
                  fillColor: Colors.white,
                ),
                validator: (value) {
                  if (value == null || value.trim().isEmpty) {
                    return 'Veuillez prÃ©ciser la date de votre visite';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),

              // 5. Commentaire et conseils aux voyageurs avec Validator
              TextFormField(
                controller: _commentController,
                maxLines: 4,
                decoration: InputDecoration(
                  labelText: 'Votre avis et conseils utiles aux voyageurs *',
                  hintText: 'Partagez votre expÃ©rience, accueil, propretÃ©, sÃ©curitÃ© alentour, conseils pour y aller...',
                  prefixIcon: const Icon(Icons.rate_review_rounded, color: Colors.teal),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                  filled: true,
                  fillColor: Colors.white,
                  alignLabelWithHint: true,
                ),
                validator: (value) {
                  if (value == null || value.trim().isEmpty) {
                    return 'Veuillez rÃ©diger un commentaire sur votre expÃ©rience';
                  }
                  if (value.trim().length < 15) {
                    return 'Votre avis doit comporter au moins 15 caractÃ¨res pour Ãªtre utile';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 12),

              // 6. Switch recommandation
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                activeThumbColor: Colors.teal,
                title: const Text(
                  'Je recommande ce lieu aux autres voyageurs',
                  style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                ),
                subtitle: const Text(
                  'Aide la communautÃ© SafeTrip Ã  choisir les meilleurs endroits',
                  style: TextStyle(fontSize: 12),
                ),
                value: _recommends,
                onChanged: (val) {
                  setState(() => _recommends = val);
                },
              ),
              const SizedBox(height: 20),

              // Bouton Soumettre avec Validator
              SizedBox(
                width: double.infinity,
                height: 52,
                child: ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.teal,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  onPressed: _isSubmitting ? null : _submitReview,
                  icon: _isSubmitting
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                        )
                      : const Icon(Icons.send_rounded),
                  label: Text(
                    _isSubmitting ? 'Publication...' : 'Publier mon avis SafeTrip',
                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
      )
    );
  }
}
