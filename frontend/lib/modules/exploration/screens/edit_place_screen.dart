import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../widgets/safetrip_background.dart';
import '../models/place.dart';
import '../services/place_service.dart';

/// Ã‰cran complet de CrÃ©ation et Modification d'un lieu SafeTrip
/// Permet de tester en direct le CRUD avec le backend Spring Boot et la base SQLite (safetrip.db)
class EditPlaceScreen extends StatefulWidget {
  final Place? place; // Si null => Mode CrÃ©ation, si non-null => Mode Modification

  const EditPlaceScreen({super.key, this.place});

  @override
  State<EditPlaceScreen> createState() => _EditPlaceScreenState();
}

class _EditPlaceScreenState extends State<EditPlaceScreen> {
  final _formKey = GlobalKey<FormState>();
  final PlaceService _placeService = PlaceService();

  late TextEditingController _nameController;
  late TextEditingController _addressController;
  late TextEditingController _latController;
  late TextEditingController _lngController;
  late TextEditingController _phoneController;
  late TextEditingController _hoursController;
  late TextEditingController _descController;

  late String _selectedType;
  late bool _isOpen;
  bool _isSaving = false;

  final List<Map<String, dynamic>> _types = [
    {'id': 'hotel', 'label': 'HÃ´tel', 'icon': Icons.hotel_rounded, 'color': Colors.indigo},
    {'id': 'restaurant', 'label': 'Restaurant / CafÃ©', 'icon': Icons.restaurant_rounded, 'color': Colors.orange},
    {'id': 'pharmacie', 'label': 'Pharmacie (Garde 24/7)', 'icon': Icons.local_pharmacy_rounded, 'color': Colors.green},
    {'id': 'hopital', 'label': 'HÃ´pital / Urgence', 'icon': Icons.local_hospital_rounded, 'color': Colors.red},
    {'id': 'commissariat', 'label': 'Commissariat / Police', 'icon': Icons.local_police_rounded, 'color': Colors.blue},
    {'id': 'site_touristique', 'label': 'Site Touristique', 'icon': Icons.account_balance_rounded, 'color': Colors.purple},
    {'id': 'commerce', 'label': 'Commerce & Artisanat', 'icon': Icons.shopping_bag_rounded, 'color': Colors.teal},
  ];

  bool get _isEditing => widget.place != null;

  @override
  void initState() {
    super.initState();
    final p = widget.place;
    _nameController = TextEditingController(text: p?.name ?? '');
    _addressController = TextEditingController(text: p?.address ?? '');
    _latController = TextEditingController(text: p != null ? p.latitude.toString() : '');
    _lngController = TextEditingController(text: p != null ? p.longitude.toString() : '');
    // Nettoyage pour garder uniquement les chiffres (entier)
    final rawPhone = p?.phoneNumber ?? '';
    final digitsOnlyPhone = rawPhone.replaceAll(RegExp(r'[^0-9]'), '');
    _phoneController = TextEditingController(text: digitsOnlyPhone);
    _hoursController = TextEditingController(text: p?.openingHours ?? '');
    _descController = TextEditingController(text: p?.description ?? '');

    _selectedType = p?.type ?? 'pharmacie';
    _isOpen = p?.isOpen ?? true;
  }

  @override
  void dispose() {
    _nameController.dispose();
    _addressController.dispose();
    _latController.dispose();
    _lngController.dispose();
    _phoneController.dispose();
    _hoursController.dispose();
    _descController.dispose();
    super.dispose();
  }

  Future<void> _savePlace() async {
    if (!_formKey.currentState!.validate()) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Veuillez corriger les erreurs dans le formulaire'),
          backgroundColor: Colors.redAccent,
        ),
      );
      return;
    }

    setState(() => _isSaving = true);

    final double lat = double.tryParse(_latController.text.trim().replaceAll(',', '.')) ?? 0.0;
    final double lng = double.tryParse(_lngController.text.trim().replaceAll(',', '.')) ?? 0.0;

    final placeData = Place(
      id: widget.place?.id ?? '',
      name: _nameController.text.trim(),
      type: _selectedType,
      address: _addressController.text.trim(),
      latitude: lat,
      longitude: lng,
      distance: widget.place?.distance ?? 0.0,
      rating: widget.place?.rating ?? 5.0,
      reviewsCount: widget.place?.reviewsCount ?? 0,
      phoneNumber: _phoneController.text.trim(),
      openingHours: _hoursController.text.trim(),
      description: _descController.text.trim(),
      imageUrl: widget.place?.imageUrl,
      isOpen: _isOpen,
    );

    Place? savedPlace;
    if (_isEditing) {
      savedPlace = await _placeService.updatePlace(placeData);
    } else {
      savedPlace = await _placeService.createPlace(placeData);
    }

    if (!mounted) return;
    setState(() => _isSaving = false);

    if (savedPlace != null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            _isEditing
                ? 'Lieu "${savedPlace.name}" modifiÃ© avec succÃ¨s !'
                : 'Lieu "${savedPlace.name}" ajoutÃ© dans safetrip.db !',
          ),
          backgroundColor: Colors.teal,
        ),
      );
      Navigator.pop(context, savedPlace);
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Erreur : Impossible de joindre le backend Spring Boot.'),
          backgroundColor: Colors.redAccent,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.transparent,
      appBar: AppBar(
        title: Text(
          _isEditing ? 'Modifier le lieu' : 'Ajouter un nouveau lieu',
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18),
        ),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded),
          onPressed: () => Navigator.pop(context),
        ),
      ),
      body: SafeTripBackground(
        backgroundColor: const Color(0xFFF7F9FC),
        child: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // BanniÃ¨re explicative
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: Colors.teal.shade50,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: Colors.teal.shade100),
                ),
                child: Row(
                  children: [
                    Icon(
                      _isEditing ? Icons.edit_location_alt_rounded : Icons.add_location_alt_rounded,
                      color: Colors.teal,
                      size: 28,
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            _isEditing ? 'Mode Modification Admin' : 'Mode Ajout Lieu Admin',
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Colors.teal),
                          ),
                          const SizedBox(height: 2),
                          const Text(
                            'Les donnÃ©es validÃ©es sont enregistrÃ©es directement dans SQLite (safetrip.db).',
                            style: TextStyle(fontSize: 11, color: Colors.blueGrey),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),

              // 1. Nom de l'Ã©tablissement
              const Text('Nom du lieu / Ã©tablissement *', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
              const SizedBox(height: 6),
              TextFormField(
                controller: _nameController,
                autovalidateMode: AutovalidateMode.onUserInteraction,
                decoration: InputDecoration(
                  hintText: 'Ex: Clinique Pasteur, Pharmacie de Nuit...',
                  prefixIcon: const Icon(Icons.business_rounded, color: Colors.teal),
                  filled: true,
                  fillColor: Colors.white,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                ),
                validator: (val) {
                  if (val == null || val.trim().isEmpty) {
                    return 'Veuillez saisir un nom';
                  }
                  final clean = val.trim();
                  if (clean.length < 3) {
                    return 'Le nom doit comporter au moins 3 caractÃ¨res';
                  }
                  if (clean.length > 100) {
                    return 'Le nom ne doit pas dÃ©passer 100 caractÃ¨res';
                  }
                  if (RegExp(r'^[0-9]+$').hasMatch(clean)) {
                    return 'Le nom ne peut pas Ãªtre uniquement composÃ© de chiffres';
                  }
                  if (!RegExp(r'[a-zA-ZÃ€-Ã¿]').hasMatch(clean)) {
                    return 'Le nom doit contenir au moins une lettre';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),

              // 2. Type / CatÃ©gorie
              const Text('CatÃ©gorie du lieu *', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
              const SizedBox(height: 6),
              DropdownButtonFormField<String>(
                initialValue: _selectedType,
                decoration: InputDecoration(
                  prefixIcon: const Icon(Icons.category_rounded, color: Colors.teal),
                  filled: true,
                  fillColor: Colors.white,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                ),
                items: _types.map((t) {
                  return DropdownMenuItem<String>(
                    value: t['id'],
                    child: Row(
                      children: [
                        Icon(t['icon'] as IconData, size: 18, color: t['color'] as Color),
                        const SizedBox(width: 10),
                        Text(t['label'] as String, style: const TextStyle(fontSize: 14)),
                      ],
                    ),
                  );
                }).toList(),
                onChanged: (val) {
                  if (val != null) setState(() => _selectedType = val);
                },
                validator: (val) => val == null || val.isEmpty ? 'Veuillez sÃ©lectionner une catÃ©gorie' : null,
              ),
              const SizedBox(height: 16),

              // 3. Adresse
              const Text('Adresse postale *', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
              const SizedBox(height: 6),
              TextFormField(
                controller: _addressController,
                autovalidateMode: AutovalidateMode.onUserInteraction,
                decoration: InputDecoration(
                  hintText: 'Ex: 12 Rue de la LibertÃ©, Centre-Ville',
                  prefixIcon: const Icon(Icons.pin_drop_rounded, color: Colors.teal),
                  filled: true,
                  fillColor: Colors.white,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                ),
                validator: (val) {
                  if (val == null || val.trim().isEmpty) {
                    return 'Veuillez saisir une adresse';
                  }
                  final clean = val.trim();
                  if (clean.length < 5) {
                    return 'L\'adresse doit comporter au moins 5 caractÃ¨res';
                  }
                  if (clean.length > 200) {
                    return 'L\'adresse ne doit pas dÃ©passer 200 caractÃ¨res';
                  }
                  if (RegExp(r'^[0-9]+$').hasMatch(clean)) {
                    return 'L\'adresse ne peut pas Ãªtre uniquement des chiffres';
                  }
                  if (!RegExp(r'[a-zA-ZÃ€-Ã¿]').hasMatch(clean)) {
                    return 'L\'adresse doit contenir des lettres';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),

              // 4. CoordonnÃ©es GPS (Latitude et Longitude)
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('Latitude *', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                        const SizedBox(height: 6),
                        TextFormField(
                          controller: _latController,
                          autovalidateMode: AutovalidateMode.onUserInteraction,
                          keyboardType: const TextInputType.numberWithOptions(decimal: true, signed: true),
                          inputFormatters: [
                            FilteringTextInputFormatter.allow(RegExp(r'^-?[0-9]*[.,]?[0-9]*')),
                          ],
                          decoration: InputDecoration(
                            hintText: 'Ex: 41.0082',
                            prefixIcon: const Icon(Icons.gps_fixed_rounded, color: Colors.teal, size: 18),
                            filled: true,
                            fillColor: Colors.white,
                            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                          ),
                          validator: (val) {
                            if (val == null || val.trim().isEmpty) return 'Requis';
                            final clean = val.trim().replaceAll(',', '.');
                            final lat = double.tryParse(clean);
                            if (lat == null) return 'Nombre invalide';
                            if (lat < -90.0 || lat > 90.0) return 'Entre -90 et 90';
                            return null;
                          },
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('Longitude *', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                        const SizedBox(height: 6),
                        TextFormField(
                          controller: _lngController,
                          autovalidateMode: AutovalidateMode.onUserInteraction,
                          keyboardType: const TextInputType.numberWithOptions(decimal: true, signed: true),
                          inputFormatters: [
                            FilteringTextInputFormatter.allow(RegExp(r'^-?[0-9]*[.,]?[0-9]*')),
                          ],
                          decoration: InputDecoration(
                            hintText: 'Ex: 28.9784',
                            prefixIcon: const Icon(Icons.gps_fixed_rounded, color: Colors.teal, size: 18),
                            filled: true,
                            fillColor: Colors.white,
                            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                          ),
                          validator: (val) {
                            if (val == null || val.trim().isEmpty) return 'Requis';
                            final clean = val.trim().replaceAll(',', '.');
                            final lng = double.tryParse(clean);
                            if (lng == null) return 'Nombre invalide';
                            if (lng < -180.0 || lng > 180.0) return 'Entre -180 et 180';
                            return null;
                          },
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),

              // 5. TÃ©lÃ©phone (entier) et Horaires
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('TÃ©lÃ©phone (Entier) *', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                        const SizedBox(height: 6),
                        TextFormField(
                          controller: _phoneController,
                          autovalidateMode: AutovalidateMode.onUserInteraction,
                          keyboardType: TextInputType.number,
                          inputFormatters: [
                            FilteringTextInputFormatter.digitsOnly,
                          ],
                          decoration: InputDecoration(
                            hintText: 'Ex: 71123456',
                            helperText: 'Chiffres uniquement (entier)',
                            helperStyle: const TextStyle(fontSize: 10),
                            prefixIcon: const Icon(Icons.phone_rounded, color: Colors.teal, size: 18),
                            filled: true,
                            fillColor: Colors.white,
                            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                          ),
                          validator: (val) {
                            if (val == null || val.trim().isEmpty) {
                              return 'TÃ©lÃ©phone requis';
                            }
                            final clean = val.trim();
                            // VÃ©rification stricte: doit Ãªtre un entier numÃ©rique valide
                            if (int.tryParse(clean) == null || !RegExp(r'^[0-9]+$').hasMatch(clean)) {
                              return 'Entier uniquement (pas de lettres)';
                            }
                            if (clean.length < 8) {
                              return 'Min 8 chiffres';
                            }
                            if (clean.length > 15) {
                              return 'Max 15 chiffres';
                            }
                            return null;
                          },
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('Horaires *', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                        const SizedBox(height: 6),
                        TextFormField(
                          controller: _hoursController,
                          autovalidateMode: AutovalidateMode.onUserInteraction,
                          decoration: InputDecoration(
                            hintText: 'Ex: 08:00 - 20:00, 24h/24',
                            helperText: 'Heures de service',
                            helperStyle: const TextStyle(fontSize: 10),
                            prefixIcon: const Icon(Icons.access_time_rounded, color: Colors.teal, size: 18),
                            filled: true,
                            fillColor: Colors.white,
                            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                          ),
                          validator: (val) {
                            if (val == null || val.trim().isEmpty) return 'Horaires requis';
                            final clean = val.trim();
                            if (clean.length < 3) return 'Min 3 caractÃ¨res';
                            if (clean.length > 60) return 'Max 60 caractÃ¨res';
                            if (!RegExp(r'[0-9a-zA-Z]').hasMatch(clean)) {
                              return 'Horaires invalides';
                            }
                            return null;
                          },
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),

              // 6. Description
              const Text('Description & Informations de sÃ©curitÃ© *', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
              const SizedBox(height: 6),
              TextFormField(
                controller: _descController,
                autovalidateMode: AutovalidateMode.onUserInteraction,
                maxLines: 3,
                decoration: InputDecoration(
                  hintText: 'Ã‰quipements, services d\'urgence, accessibilitÃ©, sÃ©curitÃ©...',
                  prefixIcon: const Icon(Icons.description_rounded, color: Colors.teal),
                  filled: true,
                  fillColor: Colors.white,
                  alignLabelWithHint: true,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                ),
                validator: (val) {
                  if (val == null || val.trim().isEmpty) return 'Veuillez saisir une description';
                  final clean = val.trim();
                  if (clean.length < 10) return 'La description doit faire au moins 10 caractÃ¨res';
                  if (clean.length > 1000) return 'La description ne doit pas dÃ©passer 1000 caractÃ¨res';
                  if (!RegExp(r'[a-zA-ZÃ€-Ã¿]').hasMatch(clean)) {
                    return 'La description doit contenir du texte descriptif';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 12),

              // 7. Statut Ouvert / FermÃ©
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                activeThumbColor: Colors.teal,
                title: const Text('Ã‰tablissement actuellement ouvert', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                subtitle: const Text('Indique si le lieu est accessible en ce moment', style: TextStyle(fontSize: 12)),
                value: _isOpen,
                onChanged: (val) => setState(() => _isOpen = val),
              ),
              const SizedBox(height: 24),

              // Bouton Enregistrer
              SizedBox(
                width: double.infinity,
                height: 52,
                child: ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.teal,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  onPressed: _isSaving ? null : _savePlace,
                  icon: _isSaving
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                        )
                      : const Icon(Icons.save_rounded),
                  label: Text(
                    _isSaving
                        ? 'Enregistrement dans la base...'
                        : (_isEditing ? 'Enregistrer les modifications' : 'Ajouter le lieu dans safetrip.db'),
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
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
