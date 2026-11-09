import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../sos_service.dart';
import '../../widgets/direct_call_dialog.dart';

class FamilyContactsSheet {
  static const Color bgColor = Color(0xFF141933);
  static const Color cardColor = Color(0xFF1B2240);
  static const Color accentGreen = Color(0xFF22C55E);
  static const Color accentRed = Color(0xFFEF4444);
  static const Color accentBlue = Color(0xFF2563EB);

  static String getAvatarForRelation(String? relation, String? name) {
    final rel = (relation ?? '').toLowerCase();
    final n = (name ?? '').toLowerCase();
    if (rel.contains('mèr') || rel.contains('maman') || n.contains('maman') || rel.contains('soeur') || rel.contains('sœur')) {
      return '👩';
    }
    if (rel.contains('pèr') || rel.contains('papa') || n.contains('papa') || rel.contains('frère') || rel.contains('frere')) {
      return '👨';
    }
    if (rel.contains('conjoint') || rel.contains('épous') || rel.contains('femme') || rel.contains('mari')) {
      return '💑';
    }
    if (rel.contains('ami') || rel.contains('proche')) {
      return '🤝';
    }
    return '👤';
  }

  /// Ouvre la feuille de gestion et sélection des contacts familiaux
  static Future<Map<String, dynamic>?> show({
    required BuildContext context,
    String? selectedContactId,
    bool isSelectionMode = false,
  }) async {
    return showModalBottomSheet<Map<String, dynamic>>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => _FamilyContactsModal(
        selectedContactId: selectedContactId,
        isSelectionMode: isSelectionMode,
      ),
    );
  }
}

class _FamilyContactsModal extends StatefulWidget {
  final String? selectedContactId;
  final bool isSelectionMode;

  const _FamilyContactsModal({
    this.selectedContactId,
    this.isSelectionMode = false,
  });

  @override
  State<_FamilyContactsModal> createState() => _FamilyContactsModalState();
}

class _FamilyContactsModalState extends State<_FamilyContactsModal> {
  List<Map<String, dynamic>> _contacts = [];
  bool _isLoading = true;
  String? _selectedId;

  // Contacts par défaut si la base est vide
  final List<Map<String, dynamic>> _defaultContacts = [
    {
      'id': 'demo-maman',
      'name': 'Maman',
      'relationship': 'Mère',
      'phone': '+33 6 12 34 56 78',
      'is_primary': 1,
    },
    {
      'id': 'demo-papa',
      'name': 'Papa',
      'relationship': 'Père',
      'phone': '+33 6 98 76 54 32',
      'is_primary': 0,
    },
    {
      'id': 'demo-frere',
      'name': 'Karim (Frère)',
      'relationship': 'Frère',
      'phone': '+33 7 11 22 33 44',
      'is_primary': 0,
    },
  ];

  @override
  void initState() {
    super.initState();
    _selectedId = widget.selectedContactId;
    _loadContacts();
  }

  Future<void> _loadContacts() async {
    setState(() => _isLoading = true);
    try {
      final res = await SosService.getEmergencyContacts();
      if (res['success'] == true && res['data'] is List && (res['data'] as List).isNotEmpty) {
        final list = List<Map<String, dynamic>>.from(res['data']);
        setState(() {
          _contacts = list;
          _isLoading = false;
          if (_selectedId == null && _contacts.isNotEmpty) {
            _selectedId = _contacts.first['id']?.toString();
          }
        });
        return;
      }
    } catch (_) {}

    setState(() {
      _contacts = List.from(_defaultContacts);
      _isLoading = false;
      if (_selectedId == null && _contacts.isNotEmpty) {
        _selectedId = _contacts.first['id']?.toString();
      }
    });
  }

  Future<void> _deleteContact(Map<String, dynamic> contact) async {
    final id = contact['id']?.toString();
    if (id == null) return;

    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: const Color(0xFF141933),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
        title: const Text('Supprimer ce contact ?', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
        content: Text('Voulez-vous retirer ${contact['name']} de vos contacts d\'urgence ?', style: const TextStyle(color: Colors.white70)),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Annuler', style: TextStyle(color: Colors.white60)),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFEF4444)),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Supprimer', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );

    if (confirm != true) return;

    if (!id.startsWith('demo-')) {
      await SosService.deleteEmergencyContact(id);
    }
    setState(() {
      _contacts.removeWhere((c) => c['id']?.toString() == id);
      if (_selectedId == id && _contacts.isNotEmpty) {
        _selectedId = _contacts.first['id']?.toString();
      }
    });

    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('${contact['name']} a été retiré.'),
          backgroundColor: const Color(0xFFEF4444),
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  Future<void> _setAsPrimary(Map<String, dynamic> contact) async {
    final id = contact['id']?.toString();
    if (id == null) return;

    if (!id.startsWith('demo-')) {
      await SosService.updateEmergencyContact(id, {'isPrimary': true});
    }

    setState(() {
      for (var c in _contacts) {
        c['is_primary'] = (c['id']?.toString() == id) ? 1 : 0;
      }
    });

    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('${contact['name']} est maintenant le contact principal.'),
          backgroundColor: const Color(0xFF22C55E),
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  void _openAddContactModal() {
    final nameCtrl = TextEditingController();
    final phoneCtrl = TextEditingController();
    final emailCtrl = TextEditingController();
    String selectedRelation = 'Mère';
    bool isPrimary = _contacts.isEmpty;

    final relations = ['Mère', 'Père', 'Frère', 'Sœur', 'Conjoint(e)', 'Ami(e)', 'Autre'];

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: const Color(0xFF141933),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            final bottomInset = MediaQuery.of(context).viewInsets.bottom;
            return Padding(
              padding: EdgeInsets.fromLTRB(20, 16, 20, 24 + bottomInset),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Center(
                      child: Container(
                        width: 38,
                        height: 4,
                        decoration: BoxDecoration(
                          color: Colors.white24,
                          borderRadius: BorderRadius.circular(2),
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    const Row(
                      children: [
                        Icon(Icons.person_add_rounded, color: Color(0xFF22C55E), size: 22),
                        SizedBox(width: 10),
                        Text(
                          'Ajouter un contact de famille',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'Ce contact recevra votre position GPS en temps réel par email lors des partages ou alertes SOS.',
                      style: TextStyle(color: Colors.white.withOpacity(0.6), fontSize: 12.5),
                    ),
                    const SizedBox(height: 18),

                    // Nom du contact
                    const Text('Nom complet ou surnom *', style: TextStyle(color: Colors.white70, fontSize: 13, fontWeight: FontWeight.w600)),
                    const SizedBox(height: 6),
                    TextField(
                      controller: nameCtrl,
                      style: const TextStyle(color: Colors.white),
                      decoration: InputDecoration(
                        hintText: 'Ex: Maman, Papa, Sarah...',
                        hintStyle: TextStyle(color: Colors.white.withOpacity(0.35)),
                        filled: true,
                        fillColor: const Color(0xFF1B2240),
                        prefixIcon: const Icon(Icons.person_outline, color: Colors.white54, size: 20),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                      ),
                    ),

                    const SizedBox(height: 14),

                    // Numéro de téléphone
                    const Text('Numéro de téléphone *', style: TextStyle(color: Colors.white70, fontSize: 13, fontWeight: FontWeight.w600)),
                    const SizedBox(height: 6),
                    TextField(
                      controller: phoneCtrl,
                      keyboardType: TextInputType.phone,
                      style: const TextStyle(color: Colors.white),
                      decoration: InputDecoration(
                        hintText: 'Ex: +33 6 12 34 56 78',
                        hintStyle: TextStyle(color: Colors.white.withOpacity(0.35)),
                        filled: true,
                        fillColor: const Color(0xFF1B2240),
                        prefixIcon: const Icon(Icons.phone_outlined, color: Colors.white54, size: 20),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                      ),
                    ),

                    const SizedBox(height: 14),

                    // Adresse Email
                    const Text('Adresse Email (pour recevoir la position en direct)', style: TextStyle(color: Colors.white70, fontSize: 13, fontWeight: FontWeight.w600)),
                    const SizedBox(height: 6),
                    TextField(
                      controller: emailCtrl,
                      keyboardType: TextInputType.emailAddress,
                      style: const TextStyle(color: Colors.white),
                      decoration: InputDecoration(
                        hintText: 'Ex: maman@gmail.com, rania@gmail.com...',
                        hintStyle: TextStyle(color: Colors.white.withOpacity(0.35)),
                        filled: true,
                        fillColor: const Color(0xFF1B2240),
                        prefixIcon: const Icon(Icons.email_outlined, color: Color(0xFF22C55E), size: 20),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                      ),
                    ),

                    const SizedBox(height: 14),

                    // Relation
                    const Text('Lien de parenté / Relation', style: TextStyle(color: Colors.white70, fontSize: 13, fontWeight: FontWeight.w600)),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: relations.map((rel) {
                        final isSel = selectedRelation == rel;
                        return ChoiceChip(
                          label: Text(rel),
                          selected: isSel,
                          onSelected: (val) {
                            if (val) setModalState(() => selectedRelation = rel);
                          },
                          selectedColor: const Color(0xFF22C55E),
                          backgroundColor: const Color(0xFF1B2240),
                          labelStyle: TextStyle(
                            color: isSel ? Colors.black : Colors.white70,
                            fontWeight: isSel ? FontWeight.bold : FontWeight.normal,
                            fontSize: 12,
                          ),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
                        );
                      }).toList(),
                    ),

                    const SizedBox(height: 16),

                    // Définir comme principal
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Définir comme contact principal',
                          style: TextStyle(color: Colors.white, fontSize: 13.5, fontWeight: FontWeight.w500),
                        ),
                        Switch(
                          value: isPrimary,
                          activeColor: const Color(0xFF22C55E),
                          onChanged: (val) => setModalState(() => isPrimary = val),
                        ),
                      ],
                    ),

                    const SizedBox(height: 20),

                    // Bouton Enregistrer
                    SizedBox(
                      width: double.infinity,
                      height: 48,
                      child: ElevatedButton(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF22C55E),
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
                        ),
                        onPressed: () async {
                          final name = nameCtrl.text.trim();
                          final phone = phoneCtrl.text.trim();
                          final email = emailCtrl.text.trim();
                          if (name.isEmpty || phone.isEmpty) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(content: Text('Veuillez remplir le nom et le téléphone.')),
                            );
                            return;
                          }

                          Navigator.pop(ctx);

                          // Appel API backend
                          final res = await SosService.createEmergencyContact(
                            name: name,
                            phone: phone,
                            email: email.isNotEmpty ? email : null,
                            relationship: selectedRelation,
                            isPrimary: isPrimary,
                          );

                          Map<String, dynamic> newContact;
                          if (res['success'] == true && res['data'] is Map<String, dynamic>) {
                            newContact = Map<String, dynamic>.from(res['data']);
                          } else {
                            newContact = {
                              'id': 'local-${DateTime.now().millisecondsSinceEpoch}',
                              'name': name,
                              'phone': phone,
                              'relationship': selectedRelation,
                              'is_primary': isPrimary ? 1 : 0,
                            };
                          }

                          setState(() {
                            if (isPrimary) {
                              for (var c in _contacts) {
                                c['is_primary'] = 0;
                              }
                            }
                            _contacts.insert(0, newContact);
                            _selectedId = newContact['id']?.toString();
                          });

                          if (mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(
                                content: Text('Contact $name ajouté avec succès!'),
                                backgroundColor: const Color(0xFF22C55E),
                                behavior: SnackBarBehavior.floating,
                              ),
                            );
                          }
                        },
                        child: const Text(
                          'Enregistrer le contact',
                          style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  void _openEditContactModal(Map<String, dynamic> contact) {
    final id = contact['id']?.toString() ?? '';
    final nameCtrl = TextEditingController(text: contact['name']?.toString() ?? '');
    final phoneCtrl = TextEditingController(text: contact['phone']?.toString() ?? '');
    final emailCtrl = TextEditingController(text: contact['email']?.toString() ?? '');
    String selectedRelation = contact['relationship']?.toString() ?? 'Mère';
    bool isPrimary = (contact['is_primary'] == 1 || contact['is_primary'] == true);

    final relations = ['Mère', 'Père', 'Frère', 'Sœur', 'Conjoint(e)', 'Ami(e)', 'Autre'];
    if (!relations.contains(selectedRelation)) {
      selectedRelation = 'Autre';
    }

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: const Color(0xFF141933),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            final bottomInset = MediaQuery.of(context).viewInsets.bottom;
            return Padding(
              padding: EdgeInsets.fromLTRB(20, 16, 20, 24 + bottomInset),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Center(
                      child: Container(
                        width: 38,
                        height: 4,
                        decoration: BoxDecoration(
                          color: Colors.white24,
                          borderRadius: BorderRadius.circular(2),
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    const Row(
                      children: [
                        Icon(Icons.edit_rounded, color: Color(0xFF38BDF8), size: 22),
                        SizedBox(width: 10),
                        Text(
                          'Modifier le contact',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'Mettez à jour les coordonnées et l\'email de ce contact d\'urgence pour le suivi GPS.',
                      style: TextStyle(color: Colors.white.withOpacity(0.6), fontSize: 12.5),
                    ),
                    const SizedBox(height: 18),

                    // Nom du contact
                    const Text('Nom complet ou surnom *', style: TextStyle(color: Colors.white70, fontSize: 13, fontWeight: FontWeight.w600)),
                    const SizedBox(height: 6),
                    TextField(
                      controller: nameCtrl,
                      style: const TextStyle(color: Colors.white),
                      decoration: InputDecoration(
                        hintText: 'Ex: Maman, Papa...',
                        hintStyle: TextStyle(color: Colors.white.withOpacity(0.35)),
                        filled: true,
                        fillColor: const Color(0xFF1B2240),
                        prefixIcon: const Icon(Icons.person_outline, color: Colors.white54, size: 20),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                      ),
                    ),

                    const SizedBox(height: 14),

                    // Numéro de téléphone
                    const Text('Numéro de téléphone *', style: TextStyle(color: Colors.white70, fontSize: 13, fontWeight: FontWeight.w600)),
                    const SizedBox(height: 6),
                    TextField(
                      controller: phoneCtrl,
                      keyboardType: TextInputType.phone,
                      style: const TextStyle(color: Colors.white),
                      decoration: InputDecoration(
                        hintText: 'Ex: +33 6 12 34 56 78',
                        hintStyle: TextStyle(color: Colors.white.withOpacity(0.35)),
                        filled: true,
                        fillColor: const Color(0xFF1B2240),
                        prefixIcon: const Icon(Icons.phone_outlined, color: Colors.white54, size: 20),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                      ),
                    ),

                    const SizedBox(height: 14),

                    // Adresse Email
                    const Text('Adresse Email (pour recevoir la position en direct)', style: TextStyle(color: Colors.white70, fontSize: 13, fontWeight: FontWeight.w600)),
                    const SizedBox(height: 6),
                    TextField(
                      controller: emailCtrl,
                      keyboardType: TextInputType.emailAddress,
                      style: const TextStyle(color: Colors.white),
                      decoration: InputDecoration(
                        hintText: 'Ex: maman@gmail.com, rania@gmail.com...',
                        hintStyle: TextStyle(color: Colors.white.withOpacity(0.35)),
                        filled: true,
                        fillColor: const Color(0xFF1B2240),
                        prefixIcon: const Icon(Icons.email_outlined, color: Color(0xFF38BDF8), size: 20),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                      ),
                    ),

                    const SizedBox(height: 14),

                    // Relation
                    const Text('Lien de parenté / Relation', style: TextStyle(color: Colors.white70, fontSize: 13, fontWeight: FontWeight.w600)),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: relations.map((rel) {
                        final isSel = selectedRelation == rel;
                        return ChoiceChip(
                          label: Text(rel),
                          selected: isSel,
                          onSelected: (val) {
                            if (val) setModalState(() => selectedRelation = rel);
                          },
                          selectedColor: const Color(0xFF38BDF8),
                          backgroundColor: const Color(0xFF1B2240),
                          labelStyle: TextStyle(
                            color: isSel ? Colors.black : Colors.white70,
                            fontWeight: isSel ? FontWeight.bold : FontWeight.normal,
                            fontSize: 12,
                          ),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
                        );
                      }).toList(),
                    ),

                    const SizedBox(height: 16),

                    // Définir comme principal
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Définir comme contact principal',
                          style: TextStyle(color: Colors.white, fontSize: 13.5, fontWeight: FontWeight.w500),
                        ),
                        Switch(
                          value: isPrimary,
                          activeColor: const Color(0xFF22C55E),
                          onChanged: (val) => setModalState(() => isPrimary = val),
                        ),
                      ],
                    ),

                    const SizedBox(height: 20),

                    // Bouton Enregistrer les modifications
                    SizedBox(
                      width: double.infinity,
                      height: 48,
                      child: ElevatedButton(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF2563EB),
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
                        ),
                        onPressed: () async {
                          final name = nameCtrl.text.trim();
                          final phone = phoneCtrl.text.trim();
                          final email = emailCtrl.text.trim();
                          if (name.isEmpty || phone.isEmpty) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(content: Text('Veuillez remplir le nom et le téléphone.')),
                            );
                            return;
                          }

                          Navigator.pop(ctx);

                          if (!id.startsWith('demo-') && !id.startsWith('local-')) {
                            await SosService.updateEmergencyContact(id, {
                              'name': name,
                              'phone': phone,
                              'email': email.isNotEmpty ? email : null,
                              'relationship': selectedRelation,
                              'isPrimary': isPrimary,
                            });
                          }

                          setState(() {
                            if (isPrimary) {
                              for (var c in _contacts) {
                                c['is_primary'] = 0;
                              }
                            }
                            contact['name'] = name;
                            contact['phone'] = phone;
                            contact['email'] = email.isNotEmpty ? email : null;
                            contact['relationship'] = selectedRelation;
                            contact['is_primary'] = isPrimary ? 1 : 0;
                          });

                          if (mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(
                                content: Text('Contact $name modifié avec succès!'),
                                backgroundColor: const Color(0xFF22C55E),
                                behavior: SnackBarBehavior.floating,
                              ),
                            );
                          }
                        },
                        child: const Text(
                          'Enregistrer les modifications',
                          style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  void _callContact(Map<String, dynamic> contact) {
    final name = contact['name']?.toString() ?? 'Contact';
    final phone = contact['phone']?.toString() ?? '';
    final emoji = FamilyContactsSheet.getAvatarForRelation(contact['relationship']?.toString(), name);
    DirectCallDialog.show(context, name: name, phone: phone, emoji: emoji);
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: BoxConstraints(
        maxHeight: MediaQuery.of(context).size.height * 0.85,
      ),
      padding: const EdgeInsets.fromLTRB(20, 14, 20, 24),
      decoration: const BoxDecoration(
        color: FamilyContactsSheet.bgColor,
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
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
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(7),
                    decoration: BoxDecoration(
                      color: const Color(0xFF22C55E).withOpacity(0.15),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(Icons.family_restroom_rounded, color: Color(0xFF22C55E), size: 22),
                  ),
                  const SizedBox(width: 10),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        widget.isSelectionMode
                            ? 'Partager ma position avec'
                            : 'Contacts de famille & Urgence',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 17,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        widget.isSelectionMode
                            ? 'Sélectionnez le proche qui suit vos trajets'
                            : 'Alertés automatiquement en cas de SOS',
                        style: TextStyle(
                          color: Colors.white.withOpacity(0.55),
                          fontSize: 11.5,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
              IconButton(
                onPressed: () => Navigator.pop(context),
                icon: const Icon(Icons.close, color: Colors.white60, size: 20),
              ),
            ],
          ),

          const SizedBox(height: 16),

          // Liste des contacts
          if (_isLoading)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 30),
              child: CircularProgressIndicator(color: Color(0xFF22C55E)),
            )
          else if (_contacts.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 24),
              child: Column(
                children: [
                  const Icon(Icons.people_outline, color: Colors.white30, size: 40),
                  const SizedBox(height: 8),
                  Text(
                    'Aucun contact de famille configuré',
                    style: TextStyle(color: Colors.white.withOpacity(0.6), fontSize: 13),
                  ),
                ],
              ),
            )
          else
            Flexible(
              child: ListView.separated(
                shrinkWrap: true,
                itemCount: _contacts.length,
                separatorBuilder: (_, __) => const SizedBox(height: 10),
                itemBuilder: (ctx, index) {
                  final contact = _contacts[index];
                  final isPrimary = (contact['is_primary'] == 1 || contact['is_primary'] == true);
                  final isSelected = (_selectedId == contact['id']?.toString());
                  final emoji = FamilyContactsSheet.getAvatarForRelation(
                    contact['relationship']?.toString(),
                    contact['name']?.toString(),
                  );

                  return InkWell(
                    borderRadius: BorderRadius.circular(16),
                    onTap: () {
                      setState(() => _selectedId = contact['id']?.toString());
                      if (widget.isSelectionMode) {
                        Navigator.pop(context, contact);
                      } else {
                        _setAsPrimary(contact);
                      }
                    },
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                      decoration: BoxDecoration(
                        color: isSelected
                            ? const Color(0xFF2563EB).withOpacity(0.18)
                            : FamilyContactsSheet.cardColor,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: isSelected ? const Color(0xFF2563EB) : Colors.white.withOpacity(0.08),
                          width: isSelected ? 1.5 : 1,
                        ),
                      ),
                      child: Row(
                        children: [
                          // Avatar Emoji
                          Container(
                            width: 44,
                            height: 44,
                            decoration: BoxDecoration(
                              color: isSelected
                                  ? const Color(0xFF2563EB).withOpacity(0.35)
                                  : const Color(0xFF2B335A),
                              shape: BoxShape.circle,
                            ),
                            child: Center(
                              child: Text(emoji, style: const TextStyle(fontSize: 22)),
                            ),
                          ),
                          const SizedBox(width: 12),

                          // Infos Contact
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Flexible(
                                      child: Text(
                                        contact['name']?.toString() ?? '',
                                        style: const TextStyle(
                                          color: Colors.white,
                                          fontSize: 15,
                                          fontWeight: FontWeight.bold,
                                        ),
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ),
                                    const SizedBox(width: 6),
                                    if (isPrimary)
                                      Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                        decoration: BoxDecoration(
                                          color: const Color(0xFF22C55E).withOpacity(0.2),
                                          borderRadius: BorderRadius.circular(8),
                                          border: Border.all(color: const Color(0xFF22C55E), width: 0.8),
                                        ),
                                        child: const Row(
                                          mainAxisSize: MainAxisSize.min,
                                          children: [
                                            Icon(Icons.star, color: Color(0xFF22C55E), size: 10),
                                            SizedBox(width: 2),
                                            Text(
                                              'Principal',
                                              style: TextStyle(
                                                color: Color(0xFF22C55E),
                                                fontSize: 10,
                                                fontWeight: FontWeight.bold,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                  ],
                                ),
                                const SizedBox(height: 3),
                                Row(
                                  children: [
                                    if (contact['relationship'] != null) ...[
                                      Text(
                                        contact['relationship']?.toString() ?? '',
                                        style: TextStyle(
                                          color: Colors.white.withOpacity(0.6),
                                          fontSize: 12,
                                        ),
                                      ),
                                      Text(' • ', style: TextStyle(color: Colors.white.withOpacity(0.4))),
                                    ],
                                    Text(
                                       contact['phone']?.toString() ?? '',
                                      style: TextStyle(
                                        color: Colors.white.withOpacity(0.6),
                                        fontSize: 12,
                                      ),
                                    ),
                                  ],
                                ),
                                if (contact['email'] != null && contact['email'].toString().isNotEmpty) ...[
                                  const SizedBox(height: 3),
                                  Row(
                                    children: [
                                      const Icon(Icons.email_outlined, color: Color(0xFF22C55E), size: 12),
                                      const SizedBox(width: 4),
                                      Flexible(
                                        child: Text(
                                          contact['email'].toString(),
                                          style: const TextStyle(
                                            color: Color(0xFF22C55E),
                                            fontSize: 11,
                                            fontWeight: FontWeight.w500,
                                          ),
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                      ),
                                    ],
                                  ),
                                ],
                              ],
                            ),
                          ),

                          // Actions selon mode
                          if (widget.isSelectionMode)
                            Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                IconButton(
                                  tooltip: 'Appeler directement',
                                  icon: const Icon(Icons.phone_rounded, color: Color(0xFF22C55E), size: 20),
                                  onPressed: () => _callContact(contact),
                                ),
                                IconButton(
                                  tooltip: 'Modifier ce contact',
                                  icon: const Icon(Icons.edit_outlined, color: Colors.white54, size: 18),
                                  onPressed: () => _openEditContactModal(contact),
                                ),
                                const SizedBox(width: 4),
                                Container(
                                  width: 26,
                                  height: 26,
                                  decoration: BoxDecoration(
                                    shape: BoxShape.circle,
                                    color: isSelected ? const Color(0xFF2563EB) : Colors.transparent,
                                    border: Border.all(
                                      color: isSelected ? const Color(0xFF2563EB) : Colors.white38,
                                      width: 2,
                                    ),
                                  ),
                                  child: isSelected
                                      ? const Icon(Icons.check, color: Colors.white, size: 16)
                                      : null,
                                ),
                              ],
                            )
                          else
                            Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                IconButton(
                                  tooltip: 'Appeler directement',
                                  icon: const Icon(Icons.phone_rounded, color: Color(0xFF22C55E), size: 20),
                                  onPressed: () => _callContact(contact),
                                ),
                                IconButton(
                                  tooltip: isPrimary ? 'Contact principal actuel' : 'Définir comme principal',
                                  icon: Icon(
                                    isPrimary ? Icons.star_rounded : Icons.star_border_rounded,
                                    color: isPrimary ? Colors.amber : Colors.white54,
                                    size: 22,
                                  ),
                                  onPressed: () => _setAsPrimary(contact),
                                ),
                                IconButton(
                                  tooltip: 'Modifier ce contact',
                                  icon: const Icon(Icons.edit_outlined, color: Color(0xFF38BDF8), size: 20),
                                  onPressed: () => _openEditContactModal(contact),
                                ),
                                IconButton(
                                  tooltip: 'Supprimer',
                                  icon: const Icon(Icons.delete_outline_rounded, color: Color(0xFFEF4444), size: 20),
                                  onPressed: () => _deleteContact(contact),
                                ),
                              ],
                            ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),

          const SizedBox(height: 18),

          // Bouton Ajouter un contact
          SizedBox(
            width: double.infinity,
            height: 48,
            child: OutlinedButton.icon(
              style: OutlinedButton.styleFrom(
                foregroundColor: Colors.white,
                side: BorderSide(color: const Color(0xFF22C55E).withOpacity(0.8), width: 1.4),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
              ),
              onPressed: _openAddContactModal,
              icon: const Icon(Icons.add, color: Color(0xFF22C55E), size: 18),
              label: const Text(
                'Ajouter un contact de famille',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13.5),
              ),
            ),
          ),

          if (widget.isSelectionMode && _selectedId != null) ...[
            const SizedBox(height: 10),
            SizedBox(
              width: double.infinity,
              height: 48,
              child: ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF2563EB),
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
                ),
                onPressed: () {
                  final sel = _contacts.firstWhere(
                    (c) => c['id']?.toString() == _selectedId,
                    orElse: () => _contacts.first,
                  );
                  Navigator.pop(context, sel);
                },
                child: const Text(
                  'Confirmer ce contact',
                  style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
