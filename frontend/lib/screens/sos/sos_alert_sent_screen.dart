import 'dart:async';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:geolocator/geolocator.dart';
import '../../api_service.dart';
import '../../sos_service.dart';
import '../../widgets/direct_call_dialog.dart';
import 'family_contacts_sheet.dart';
import '../security/security_hub_screen.dart';
import '../../widgets/safetrip_background.dart';

// =============================================================================
// SCREEN 1 : SosAlertSentScreen (Vue Voyageur)
// =============================================================================
class SosAlertSentScreen extends StatefulWidget {
  const SosAlertSentScreen({super.key});

  @override
  State<SosAlertSentScreen> createState() => _SosAlertSentScreenState();
}

class _SosAlertSentScreenState extends State<SosAlertSentScreen>
    with SingleTickerProviderStateMixin {
  static const Color _bgColor = Color(0xFFF8FAFC); // Fond clair comme mes amis
  static const Color _cardColor = Colors.white; // Cartes blanches
  static const Color _greenAccent = Color(0xFF10B981);
  static const Color _redButton = Color(0xFFEF4444);
  static const Color _blueButton = Color(0xFF1E60F8);

  late AnimationController _scaleController;
  late Animation<double> _scaleAnimation;

  Timer? _countdownTimer;
  int _secondsRemaining = 3;

  List<Map<String, dynamic>> _contacts = [
    {
      'name': 'Maman',
      'phone': '+33 6 12 34 56 78',
      'relationship': 'MÃ¨re',
      'is_primary': 1,
    },
    {
      'name': 'Papa',
      'phone': '+33 6 98 76 54 32',
      'relationship': 'PÃ¨re',
      'is_primary': 0,
    },
    {
      'name': 'Karim (FrÃ¨re)',
      'phone': '+33 7 11 22 33 44',
      'relationship': 'FrÃ¨re',
      'is_primary': 0,
    },
  ];
  String _userName = 'Utilisateur SafeTrip';
  String _userEmail = '';
  double _lat = 36.8065;
  double _lng = 10.1815;
  String _positionLabel = 'Recherche GPS en cours...';
  late DateTime _alertTime;
  
  final TextEditingController _customMsgCtrl = TextEditingController(
    text: "Alerte SOS : J'ai besoin d'une assistance immÃ©diate !",
  );
  bool _isSendingCustomMsg = false;
  String? _emailPreviewUrl;

  @override
  void initState() {
    super.initState();
    _alertTime = DateTime.now();

    _loadUserInfo();
    _determineRealPosition();
    _loadContacts();

    // Animation d'apparition du cercle vert avec checkmark
    _scaleController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 700),
    );
    _scaleAnimation = CurvedAnimation(
      parent: _scaleController,
      curve: Curves.elasticOut,
    );
    _scaleController.forward();

    // Compteur 3 secondes pour appel automatique
    _countdownTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted) {
        timer.cancel();
        return;
      }
      if (_secondsRemaining > 0) {
        setState(() => _secondsRemaining--);
      } else {
        timer.cancel();
        _onAutoCallTriggered();
      }
    });
  }

  @override
  void dispose() {
    _countdownTimer?.cancel();
    _scaleController.dispose();
    _customMsgCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadUserInfo() async {
    try {
      final res = await ApiService.getMe();
      if (res['success'] == true && res['user'] != null) {
        final u = res['user'];
        final name = u['full_name'] ?? u['fullName'];
        final email = u['email'];
        if (mounted) {
          setState(() {
            if (name != null && name.toString().trim().isNotEmpty) {
              _userName = name.toString().trim();
            }
            if (email != null) {
              _userEmail = email.toString();
            }
          });
        }
      }
    } catch (_) {}
  }

  Future<void> _determineRealPosition() async {
    try {
      LocationPermission permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.whileInUse ||
          permission == LocationPermission.always) {
        final pos = await Geolocator.getCurrentPosition(
          desiredAccuracy: LocationAccuracy.high,
          timeLimit: const Duration(seconds: 5),
        );
        if (mounted) {
          setState(() {
            _lat = pos.latitude;
            _lng = pos.longitude;
            _positionLabel = '${pos.latitude.toStringAsFixed(4)}Â°, ${pos.longitude.toStringAsFixed(4)}Â°';
          });
        }
      } else {
        if (mounted) {
          setState(() {
            _positionLabel = '${_lat.toStringAsFixed(4)}Â°, ${_lng.toStringAsFixed(4)}Â° (GPS par dÃ©faut)';
          });
        }
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          _positionLabel = '${_lat.toStringAsFixed(4)}Â°, ${_lng.toStringAsFixed(4)}Â° (Position par dÃ©faut)';
        });
      }
    }
  }

  Future<void> _loadContacts() async {
    try {
      final res = await SosService.getEmergencyContacts();
      if (res['success'] == true && res['data'] is List && (res['data'] as List).isNotEmpty) {
        if (mounted) {
          setState(() {
            _contacts = List<Map<String, dynamic>>.from(res['data']);
          });
        }
      }
    } catch (_) {}
  }

  Map<String, dynamic>? _getPrimaryContact() {
    if (_contacts.isEmpty) return null;
    try {
      return _contacts.firstWhere(
        (c) => c['is_primary'] == 1 || c['is_primary'] == true || c['is_primary'] == '1',
        orElse: () => _contacts.first,
      );
    } catch (_) {
      return _contacts.first;
    }
  }

  void _callPrimaryContact() {
    if (!mounted) return;
    _countdownTimer?.cancel();
    final primary = _getPrimaryContact();
    final name = primary?['name']?.toString() ?? 'Contact Principal (Maman)';
    final phone = primary?['phone']?.toString() ?? '+33 6 12 34 56 78';
    DirectCallDialog.show(
      context,
      name: name,
      phone: phone,
      emoji: 'ðŸ“ž',
    );
  }

  void _onAutoCallTriggered() {
    if (!mounted) return;
    _callPrimaryContact();
  }

  void _openChangePrimaryContactSheet() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return Padding(
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 38,
                  height: 4,
                  decoration: BoxDecoration(
                    color: Colors.grey.shade300,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              const SizedBox(height: 16),
              const Row(
                children: [
                  Icon(Icons.star_rounded, color: Colors.amber, size: 24),
                  SizedBox(width: 8),
                  Text(
                    'Changer le contact principal',
                    style: TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.bold,
                      color: Color(0xFF0F172A),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              const Text(
                'SÃ©lectionnez la personne Ã  appeler en prioritÃ© :',
                style: TextStyle(color: Color(0xFF64748B), fontSize: 13),
              ),
              const SizedBox(height: 16),
              for (final c in _contacts) ...[
                Builder(
                  builder: (_) {
                    final isPrim = (c['is_primary'] == 1 || c['is_primary'] == true || c['is_primary'] == '1');
                    return Container(
                      margin: const EdgeInsets.only(bottom: 10),
                      decoration: BoxDecoration(
                        color: isPrim ? const Color(0xFFEFF6FF) : const Color(0xFFF8FAFC),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                          color: isPrim ? const Color(0xFF1E60F8) : const Color(0xFFE2E8F0),
                          width: isPrim ? 1.5 : 1,
                        ),
                      ),
                      child: ListTile(
                        leading: CircleAvatar(
                          backgroundColor: isPrim
                              ? const Color(0xFF1E60F8).withOpacity(0.15)
                              : Colors.grey.shade200,
                          child: Text(
                            FamilyContactsSheet.getAvatarForRelation(
                              c['relationship']?.toString(),
                              c['name']?.toString(),
                            ),
                            style: const TextStyle(fontSize: 18),
                          ),
                        ),
                        title: Row(
                          children: [
                            Text(
                              c['name']?.toString() ?? '',
                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14.5),
                            ),
                            const SizedBox(width: 8),
                            if (isPrim)
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                decoration: BoxDecoration(
                                  color: const Color(0xFF10B981).withOpacity(0.15),
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                child: const Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Icon(Icons.check, color: Color(0xFF10B981), size: 12),
                                    SizedBox(width: 2),
                                    Text(
                                      'Principal',
                                      style: TextStyle(color: Color(0xFF10B981), fontSize: 11, fontWeight: FontWeight.bold),
                                    ),
                                  ],
                                ),
                              ),
                          ],
                        ),
                        subtitle: Text(
                          '${c['relationship'] ?? ''} â€¢ ${c['phone'] ?? ''}',
                          style: const TextStyle(color: Color(0xFF64748B), fontSize: 12),
                        ),
                        trailing: Icon(
                          isPrim ? Icons.star_rounded : Icons.star_border_rounded,
                          color: isPrim ? Colors.amber : Colors.grey,
                          size: 24,
                        ),
                        onTap: () async {
                          Navigator.pop(ctx);
                          await _setContactAsPrimary(c);
                        },
                      ),
                    );
                  },
                ),
              ],
              const SizedBox(height: 8),
              SizedBox(
                width: double.infinity,
                child: OutlinedButton.icon(
                  onPressed: () async {
                    Navigator.pop(ctx);
                    await FamilyContactsSheet.show(context: context);
                    await _loadContacts();
                  },
                  icon: const Icon(Icons.people_outline, size: 18),
                  label: const Text('GÃ©rer tous les contacts'),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: const Color(0xFF1E60F8),
                    side: const BorderSide(color: Color(0xFF1E60F8)),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Future<void> _setContactAsPrimary(Map<String, dynamic> contact) async {
    final id = contact['id']?.toString();
    if (id != null && !id.startsWith('demo-')) {
      await SosService.updateEmergencyContact(id, {'isPrimary': true});
    }

    setState(() {
      for (var c in _contacts) {
        c['is_primary'] = (c['id']?.toString() == id || c['name'] == contact['name']) ? 1 : 0;
      }
    });

    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('${contact['name']} est maintenant le contact principal.'),
          backgroundColor: const Color(0xFF10B981),
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  void _cancelAlert() {
    _countdownTimer?.cancel();
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: const Row(
          children: [
            Icon(Icons.check_circle_outline, color: Colors.white),
            SizedBox(width: 8),
            Text('Alerte SOS dÃ©sactivÃ©e.'),
          ],
        ),
        backgroundColor: Colors.grey.shade800,
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
    Navigator.pop(context);
  }

  // FenÃªtre modale pour Ã©crire et envoyer un message d'urgence personnalisÃ©
  void _openWriteMessageModal() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        return StatefulBuilder(
          builder: (modalCtx, setModalState) {
            return Padding(
              padding: EdgeInsets.only(
                bottom: MediaQuery.of(modalCtx).viewInsets.bottom,
              ),
              child: Container(
                decoration: const BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
                ),
                padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Center(
                      child: Container(
                        width: 44,
                        height: 4,
                        decoration: BoxDecoration(
                          color: const Color(0xFFCBD5E1),
                          borderRadius: BorderRadius.circular(2),
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        Container(
                          width: 44,
                          height: 44,
                          decoration: BoxDecoration(
                            color: const Color(0xFF1E60F8).withOpacity(0.1),
                            shape: BoxShape.circle,
                          ),
                          child: const Icon(Icons.chat_bubble_rounded, color: Color(0xFF1E60F8), size: 22),
                        ),
                        const SizedBox(width: 12),
                        const Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Ã‰crire un message d\'urgence',
                                style: TextStyle(
                                  fontSize: 18,
                                  fontWeight: FontWeight.bold,
                                  color: Color(0xFF0F172A),
                                ),
                              ),
                              SizedBox(height: 2),
                              Text(
                                'Transmis en direct avec votre position GPS',
                                style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    // Raccourcis de messages rapides
                    Wrap(
                      spacing: 8,
                      runSpacing: 6,
                      children: [
                        'Alerte SOS immÃ©diate !',
                        'J\'ai besoin d\'aide urgente !',
                        'Je suis blessÃ©(e)',
                        'Je suis en danger',
                        'Rappelez-moi vite',
                      ].map((quickText) {
                        return InkWell(
                          onTap: () {
                            setModalState(() {
                              _customMsgCtrl.text = quickText;
                            });
                          },
                          borderRadius: BorderRadius.circular(20),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                            decoration: BoxDecoration(
                              color: const Color(0xFFF1F5F9),
                              borderRadius: BorderRadius.circular(20),
                              border: Border.all(color: const Color(0xFFE2E8F0)),
                            ),
                            child: Text(
                              quickText,
                              style: const TextStyle(fontSize: 11.5, color: Color(0xFF334155), fontWeight: FontWeight.w500),
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 14),
                    // Champ de saisie
                    TextField(
                      controller: _customMsgCtrl,
                      maxLines: 3,
                      autofocus: true,
                      style: const TextStyle(color: Color(0xFF0F172A), fontSize: 14),
                      decoration: InputDecoration(
                        hintText: "Ã‰crivez votre message d'urgence ici...",
                        hintStyle: const TextStyle(color: Color(0xFF94A3B8), fontSize: 13),
                        filled: true,
                        fillColor: const Color(0xFFF8FAFC),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(14),
                          borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                        ),
                        enabledBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(14),
                          borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                        ),
                        focusedBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(14),
                          borderSide: const BorderSide(color: Color(0xFF1E60F8), width: 1.5),
                        ),
                        contentPadding: const EdgeInsets.all(14),
                      ),
                    ),
                    const SizedBox(height: 18),
                    // Boutons d'action
                    Row(
                      children: [
                        Expanded(
                          flex: 4,
                          child: OutlinedButton(
                            onPressed: () => Navigator.pop(ctx),
                            style: OutlinedButton.styleFrom(
                              foregroundColor: const Color(0xFF64748B),
                              side: const BorderSide(color: Color(0xFFCBD5E1)),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                              padding: const EdgeInsets.symmetric(vertical: 12),
                            ),
                            child: const Text('Annuler', style: TextStyle(fontWeight: FontWeight.bold)),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          flex: 6,
                          child: ElevatedButton.icon(
                            onPressed: () {
                              Navigator.pop(ctx);
                              _sendCustomMessage();
                            },
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF1E60F8),
                              foregroundColor: Colors.white,
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                              padding: const EdgeInsets.symmetric(vertical: 12),
                            ),
                            icon: const Icon(Icons.send_rounded, size: 18),
                            label: const Text('Envoyer le message', style: TextStyle(fontWeight: FontWeight.bold)),
                          ),
                        ),
                      ],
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

  Future<void> _sendCustomMessage() async {
    final msg = _customMsgCtrl.text.trim();
    if (msg.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Veuillez entrer un message.')),
      );
      return;
    }

    setState(() => _isSendingCustomMsg = true);

    try {
      final res = await SosService.sendSos(
        _lat,
        _lng,
        alertType: 'custom_message',
        message: msg,
      );

      setState(() => _isSendingCustomMsg = false);

      if (!mounted) return;

      final contactsNotified = (res['notifiedContacts'] as List?) ?? [];
      final emailCount = contactsNotified.where((c) => c['emailSent'] == true).length;
      final firstPreview = contactsNotified.firstWhere(
        (c) => c['preview'] != null,
        orElse: () => null,
      );

      if (firstPreview != null && firstPreview['preview'] != null) {
        _emailPreviewUrl = firstPreview['preview'].toString();
      }

      showDialog(
        context: context,
        builder: (ctx) => AlertDialog(
          backgroundColor: Colors.white,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: const Row(
            children: [
              Icon(Icons.mark_email_read_rounded, color: _greenAccent, size: 28),
              SizedBox(width: 10),
              Text(
                'Message SOS envoyÃ© !',
                style: TextStyle(color: Color(0xFF0F172A), fontSize: 17, fontWeight: FontWeight.bold),
              ),
            ],
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Votre message d\'urgence et votre position GPS en temps rÃ©el ont Ã©tÃ© transmis avec succÃ¨s par email :',
                style: TextStyle(color: Color(0xFF475569), fontSize: 13),
              ),
              const SizedBox(height: 12),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFFF8FAFC),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Text(
                  'Â« $msg Â»',
                  style: const TextStyle(color: Color(0xFF1E60F8), fontStyle: FontStyle.italic, fontSize: 13, fontWeight: FontWeight.w600),
                ),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  const Icon(Icons.check_circle, color: _greenAccent, size: 16),
                  const SizedBox(width: 6),
                  Text(
                    'Contacts notifiÃ©s par email : $emailCount',
                    style: const TextStyle(color: _greenAccent, fontWeight: FontWeight.bold, fontSize: 13),
                  ),
                ],
              ),
              if (_emailPreviewUrl != null) ...[
                const SizedBox(height: 14),
                ElevatedButton.icon(
                  onPressed: () async {
                    final uri = Uri.parse(_emailPreviewUrl!);
                    if (await canLaunchUrl(uri)) {
                      await launchUrl(uri);
                    }
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF1E60F8),
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                  icon: const Icon(Icons.remove_red_eye_rounded, size: 16),
                  label: const Text('Voir l\'email reÃ§u (Test)', style: TextStyle(fontSize: 12)),
                ),
              ],
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Fermer', style: TextStyle(color: Color(0xFF1E60F8), fontWeight: FontWeight.bold)),
            ),
          ],
        ),
      );
    } catch (e) {
      setState(() => _isSendingCustomMsg = false);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Erreur lors de l\'envoi : $e')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final timeStr =
        '${_alertTime.hour.toString().padLeft(2, '0')}:${_alertTime.minute.toString().padLeft(2, '0')}:${_alertTime.second.toString().padLeft(2, '0')}';

    return Scaffold(
      backgroundColor: Colors.transparent,
      body: SafeTripBackground(
        backgroundColor: _bgColor,
        child: SafeArea(
        child: Stack(
          children: [
            SingleChildScrollView(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
              child: Column(
                children: [
                  // Top Header : Logo SafeTrip & Bouton Vue Contact
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          Container(
                            width: 34,
                            height: 34,
                            decoration: BoxDecoration(
                              color: const Color(0xFF1E60F8),
                              borderRadius: BorderRadius.circular(10),
                              boxShadow: [
                                BoxShadow(
                                  color: const Color(0xFF1E60F8).withOpacity(0.3),
                                  blurRadius: 6,
                                  offset: const Offset(0, 2),
                                ),
                              ],
                            ),
                            child: const Center(
                              child: Icon(Icons.location_on_rounded, color: Colors.white, size: 18),
                            ),
                          ),
                          const SizedBox(width: 8),
                          const Text(
                            'SafeTrip',
                            style: TextStyle(
                              color: Color(0xFF0F172A),
                              fontSize: 20,
                              fontWeight: FontWeight.w900,
                              letterSpacing: -0.5,
                            ),
                          ),
                        ],
                      ),
                      Row(
                        children: [
                          IconButton(
                            tooltip: 'GÃ©rer les contacts d\'urgence',
                            icon: const Icon(Icons.people_alt_rounded, color: Color(0xFF1E60F8), size: 22),
                            onPressed: () async {
                              await FamilyContactsSheet.show(context: context);
                              _loadContacts();
                            },
                          ),
                          const SizedBox(width: 4),
                          // Bouton permettant de basculer vers la vue cÃ´tÃ© Contact
                          GestureDetector(
                            onTap: () {
                              Navigator.pushNamed(context, '/contact-alert');
                            },
                            child: Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                              decoration: BoxDecoration(
                                color: const Color(0xFF1E60F8).withOpacity(0.08),
                                borderRadius: BorderRadius.circular(16),
                                border: Border.all(color: const Color(0xFF1E60F8).withOpacity(0.2)),
                              ),
                              child: const Row(
                                children: [
                                  Icon(Icons.remove_red_eye_rounded, color: Color(0xFF1E60F8), size: 14),
                                  SizedBox(width: 4),
                                  Text(
                                    'Vue Contact',
                                    style: TextStyle(color: Color(0xFF1E60F8), fontSize: 11.5, fontWeight: FontWeight.w700),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),

                  const SizedBox(height: 18),

                  // Grand cercle vert avec Checkmark blanc
                  ScaleTransition(
                    scale: _scaleAnimation,
                    child: Container(
                      width: 86,
                      height: 86,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: _greenAccent,
                        boxShadow: [
                          BoxShadow(
                            color: _greenAccent.withOpacity(0.35),
                            blurRadius: 24,
                            spreadRadius: 4,
                          ),
                        ],
                      ),
                      child: const Icon(
                        Icons.check_rounded,
                        color: Colors.white,
                        size: 48,
                      ),
                    ),
                  ),

                  const SizedBox(height: 16),

                  // Titre : Alerte SOS envoyÃ©e âœ“
                  const Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        'Alerte SOS envoyÃ©e ',
                        style: TextStyle(
                          color: Color(0xFF0F172A),
                          fontSize: 22,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                      Icon(Icons.check_circle, color: _greenAccent, size: 22),
                    ],
                  ),
                  const SizedBox(height: 4),
                  const Text(
                    'Vos contacts d\'urgence sont avertis avec votre position en direct',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: Color(0xFF64748B),
                      fontSize: 12.5,
                      fontWeight: FontWeight.w500,
                    ),
                  ),

                  const SizedBox(height: 20),

                  // Carte Position avec coordonnÃ©es rÃ©elles et miniature
                  _buildPositionCard(),

                  const SizedBox(height: 10),

                  // Carte Heure rÃ©elle, Nom utilisateur rÃ©el, Voyage
                  _buildTravelerDetailsCard(timeStr),

                  const SizedBox(height: 18),

                  // Boutons d'actions et compteur 3s
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      // 3 boutons d'actions
                      Expanded(
                        child: Column(
                          children: [
                            // ðŸ“ž Appeler le contact principal (Direct Call Dialog)
                            SizedBox(
                              width: double.infinity,
                              height: 46,
                              child: ElevatedButton.icon(
                                onPressed: _callPrimaryContact,
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: _redButton,
                                  foregroundColor: Colors.white,
                                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
                                ),
                                icon: const Icon(Icons.phone_in_talk_rounded, size: 18),
                                label: Text(
                                  _getPrimaryContact() != null
                                      ? 'Appeler ${_getPrimaryContact()!['name']}'
                                      : 'Appeler contact principal',
                                  style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13.5),
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                            ),
                            const SizedBox(height: 10),

                            // ðŸ’¬ Envoyer un message (Ouvre la fenÃªtre pour Ã©crire un message)
                            SizedBox(
                              width: double.infinity,
                              height: 46,
                              child: ElevatedButton.icon(
                                onPressed: _openWriteMessageModal,
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: _blueButton,
                                  foregroundColor: Colors.white,
                                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
                                ),
                                icon: const Icon(Icons.chat_bubble_rounded, size: 18),
                                label: const Text('Envoyer le message', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13.5)),
                              ),
                            ),
                            const SizedBox(height: 10),

                            // âœ• Annuler l'alerte
                            SizedBox(
                              width: double.infinity,
                              height: 46,
                              child: OutlinedButton.icon(
                                onPressed: _cancelAlert,
                                style: OutlinedButton.styleFrom(
                                  foregroundColor: const Color(0xFF64748B),
                                  side: const BorderSide(color: Color(0xFFCBD5E1), width: 1.5),
                                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
                                ),
                                icon: const Icon(Icons.close, size: 18),
                                label: const Text('Annuler l\'alerte', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13.5)),
                              ),
                            ),
                          ],
                        ),
                      ),

                      const SizedBox(width: 14),

                      // Compteur circulaire : Appel automatique dans 3s
                      _buildCircularCountdownWidget(),
                    ],
                  ),

                  const SizedBox(height: 20),
                ],
              ),
            ),
          ],
        ),
      ),
      )
    );
  }

  // Carte Position avec thumbnail map Ã  droite (Cliquable pour aller Ã  la SÃ©curitÃ©)
  Widget _buildPositionCard() {
    return GestureDetector(
      onTap: () {
        Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => const SecurityHubScreen()),
        );
      },
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: _cardColor,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: const Color(0xFFE2E8F0)),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.04),
              blurRadius: 10,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Row(
          children: [
            // Texte Position
            Expanded(
              flex: 6,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(
                    children: [
                      Icon(Icons.location_on, color: Color(0xFFEF4444), size: 16),
                      SizedBox(width: 4),
                      Text(
                        'Position GPS rÃ©elle :',
                        style: TextStyle(color: Color(0xFF64748B), fontSize: 12, fontWeight: FontWeight.w500),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Padding(
                    padding: const EdgeInsets.only(left: 20),
                    child: Text(
                      _positionLabel,
                      style: const TextStyle(
                        color: Color(0xFF0F172A),
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  const SizedBox(height: 6),
                  Container(
                    margin: const EdgeInsets.only(left: 20),
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: const Color(0xFF1E60F8).withOpacity(0.08),
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(color: const Color(0xFF1E60F8).withOpacity(0.25)),
                    ),
                    child: const Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(Icons.shield_rounded, color: Color(0xFF1E60F8), size: 13),
                        SizedBox(width: 4),
                        Text(
                          'Aller Ã  la SÃ©curitÃ© â†’',
                          style: TextStyle(color: Color(0xFF1E60F8), fontSize: 10.5, fontWeight: FontWeight.bold),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            // Thumbnail carte gÃ©ographique
            Expanded(
              flex: 5,
              child: Container(
                height: 58,
                decoration: BoxDecoration(
                  color: const Color(0xFFF1F5F9),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    CustomPaint(
                      size: Size.infinite,
                      painter: _MapThumbnailPainter(),
                    ),
                    const Icon(
                      Icons.location_on,
                      color: Color(0xFFEF4444),
                      size: 24,
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // Lignes Heure rÃ©elle, Nom utilisateur rÃ©el, Voyage
  Widget _buildTravelerDetailsCard(String timeStr) {
    return Column(
      children: [
        // Ligne Heure
        Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
          decoration: BoxDecoration(
            color: _cardColor,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: const Color(0xFFE2E8F0)),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withOpacity(0.02),
                blurRadius: 6,
                offset: const Offset(0, 2),
              ),
            ],
          ),
          child: Row(
            children: [
              const Icon(Icons.access_time_rounded, color: Color(0xFF1E60F8), size: 16),
              const SizedBox(width: 8),
              Text(
                'Heure rÃ©elle : $timeStr',
                style: const TextStyle(color: Color(0xFF0F172A), fontSize: 13, fontWeight: FontWeight.w600),
              ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        // Ligne Nom Utilisateur & Voyage
        Row(
          children: [
            Expanded(
              flex: 5,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                decoration: BoxDecoration(
                  color: _cardColor,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.02),
                      blurRadius: 6,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                child: Row(
                  children: [
                    const Icon(Icons.person_rounded, color: Color(0xFF1E60F8), size: 16),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        _userName,
                        style: const TextStyle(color: Color(0xFF0F172A), fontSize: 12, fontWeight: FontWeight.w600),
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              flex: 6,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                decoration: BoxDecoration(
                  color: _cardColor,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.02),
                      blurRadius: 6,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                child: const Row(
                  children: [
                    Icon(Icons.card_travel_rounded, color: Color(0xFFF59E0B), size: 16),
                    SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        'Voyage: En sÃ©curitÃ©',
                        style: TextStyle(color: Color(0xFF0F172A), fontSize: 12, fontWeight: FontWeight.w600),
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ],
    );
  }

  // BoÃ®te Message RÃ©el PersonnalisÃ©
  Widget _buildCustomMessageCard() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: _cardColor,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFEF4444).withOpacity(0.2)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.03),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(
            children: [
              Icon(Icons.edit_note_rounded, color: Color(0xFFD97706), size: 18),
              SizedBox(width: 6),
              Text(
                'Message d\'urgence Ã©crit Ã  envoyer :',
                style: TextStyle(color: Color(0xFF0F172A), fontSize: 12.5, fontWeight: FontWeight.bold),
              ),
            ],
          ),
          const SizedBox(height: 8),
          TextField(
            controller: _customMsgCtrl,
            style: const TextStyle(color: Color(0xFF0F172A), fontSize: 13),
            maxLines: 2,
            decoration: InputDecoration(
              hintText: "Saisissez votre message d'urgence rÃ©el...",
              hintStyle: const TextStyle(color: Color(0xFF94A3B8), fontSize: 12),
              filled: true,
              fillColor: const Color(0xFFF8FAFC),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(10),
                borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(10),
                borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(10),
                borderSide: const BorderSide(color: _redButton),
              ),
              contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            ),
          ),
          const SizedBox(height: 8),
          SizedBox(
            width: double.infinity,
            height: 38,
            child: ElevatedButton.icon(
              onPressed: _isSendingCustomMsg ? null : _sendCustomMessage,
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFFDC2626),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
              icon: _isSendingCustomMsg
                  ? const SizedBox(width: 14, height: 14, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : const Icon(Icons.send_rounded, size: 16),
              label: Text(
                _isSendingCustomMsg ? 'Transmission en cours...' : 'Envoyer ce message rÃ©el aux contacts',
                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // Section Contact notification
  Widget _buildContactNotificationSection() {
    final contactsToShow = _contacts.isNotEmpty
        ? _contacts
        : [
            {'name': 'Maman', 'relationship': 'MÃ¨re', 'email': 'maman@gmail.com'},
            {'name': 'Papa', 'relationship': 'PÃ¨re', 'email': 'papa@gmail.com'},
          ];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'Contacts d\'urgence notifiÃ©s (${contactsToShow.length})',
              style: TextStyle(
                color: Colors.white.withOpacity(0.7),
                fontSize: 13,
                fontWeight: FontWeight.w600,
              ),
            ),
            GestureDetector(
              onTap: () async {
                await FamilyContactsSheet.show(context: context);
                _loadContacts();
              },
              child: const Text(
                '+ GÃ©rer',
                style: TextStyle(color: Color(0xFF38BDF8), fontSize: 12, fontWeight: FontWeight.bold),
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: _cardColor,
            borderRadius: BorderRadius.circular(14),
          ),
          child: Column(
            children: [
              for (int i = 0; i < contactsToShow.length; i++) ...[
                if (i > 0) const Divider(color: Colors.white10, height: 16),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '${FamilyContactsSheet.getAvatarForRelation(contactsToShow[i]['relationship']?.toString(), contactsToShow[i]['name']?.toString())} ${contactsToShow[i]['name']}',
                            style: const TextStyle(color: Colors.white, fontSize: 13.5, fontWeight: FontWeight.w500),
                          ),
                          if (contactsToShow[i]['email'] != null && contactsToShow[i]['email'].toString().isNotEmpty)
                            Text(
                              contactsToShow[i]['email'].toString(),
                              style: TextStyle(color: Colors.white.withOpacity(0.5), fontSize: 11),
                            ),
                        ],
                      ),
                    ),
                    const Row(
                      children: [
                        Icon(Icons.mark_email_read_rounded, color: _greenAccent, size: 14),
                        SizedBox(width: 4),
                        Text(
                          'Email envoyÃ© âœ“',
                          style: TextStyle(color: _greenAccent, fontSize: 12, fontWeight: FontWeight.w600),
                        ),
                      ],
                    ),
                  ],
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }

  // Compteur circulaire 3s
  Widget _buildCircularCountdownWidget() {
    final double progress = _secondsRemaining / 3.0;
    return GestureDetector(
      onTap: _callPrimaryContact,
      child: Container(
        width: 96,
        height: 96,
        decoration: BoxDecoration(
          color: _cardColor,
          shape: BoxShape.circle,
          border: Border.all(color: const Color(0xFFE2E8F0)),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.04),
              blurRadius: 8,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Stack(
          alignment: Alignment.center,
          children: [
            SizedBox(
              width: 86,
              height: 86,
              child: CircularProgressIndicator(
                value: progress,
                strokeWidth: 4,
                backgroundColor: const Color(0xFFF1F5F9),
                valueColor: const AlwaysStoppedAnimation<Color>(_redButton),
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 6),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Text(
                    'Appel\nautomatique',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: Color(0xFF64748B), fontSize: 9.5, height: 1.1, fontWeight: FontWeight.w500),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    'dans ${_secondsRemaining}s',
                    style: const TextStyle(
                      color: Color(0xFFEF4444),
                      fontSize: 10.5,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// =============================================================================
// SCREEN 2 : ContactAlertScreen (Vue Contact)
// =============================================================================
class ContactAlertScreen extends StatefulWidget {
  const ContactAlertScreen({super.key});

  @override
  State<ContactAlertScreen> createState() => _ContactAlertScreenState();
}

class _ContactAlertScreenState extends State<ContactAlertScreen> {
  String _userName = 'Ahmed';
  String _currentTime = '';
  double _lat = 36.8065;
  double _lng = 10.1815;

  @override
  void initState() {
    super.initState();
    final now = DateTime.now();
    _currentTime = '${now.hour.toString().padLeft(2, '0')}:${now.minute.toString().padLeft(2, '0')}';
    _loadUser();
  }

  Future<void> _loadUser() async {
    try {
      final res = await ApiService.getMe();
      if (res['success'] == true && res['user'] != null) {
        final name = res['user']['full_name'] ?? res['user']['fullName'];
        if (name != null && name.toString().trim().isNotEmpty) {
          if (mounted) setState(() => _userName = name.toString().trim());
        }
      }
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.transparent,
      body: SafeTripBackground(
        backgroundColor: const Color(0xFF0B1026),
        child: SafeArea(
        child: Stack(
          children: [
            // Fond carte gÃ©ographique plein Ã©cran
            Positioned.fill(
              child: CustomPaint(
                painter: _FullMapBackgroundPainter(),
              ),
            ),

            // Marqueur rouge pulsant sur la carte
            const Positioned(
              top: 240,
              left: 0,
              right: 0,
              child: Center(
                child: Column(
                  children: [
                    Icon(Icons.location_on, color: Color(0xFFEF4444), size: 48),
                    SizedBox(height: 4),
                  ],
                ),
              ),
            ),

            // BanniÃ¨re rouge d'urgence en haut
            Positioned(
              top: 0,
              left: 0,
              right: 0,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                decoration: const BoxDecoration(
                  color: Color(0xFFEF4444), // Rouge vif
                  borderRadius: BorderRadius.only(
                    bottomLeft: Radius.circular(16),
                    bottomRight: Radius.circular(16),
                  ),
                ),
                child: Row(
                  children: [
                    IconButton(
                      icon: const Icon(Icons.arrow_back, color: Colors.white, size: 20),
                      onPressed: () => Navigator.pop(context),
                    ),
                    Container(
                      padding: const EdgeInsets.all(6),
                      decoration: const BoxDecoration(
                        color: Colors.white24,
                        shape: BoxShape.circle,
                      ),
                      child: const Icon(Icons.notifications_active_rounded, color: Colors.white, size: 22),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'ALERTE SOS - $_userName a besoin d\'aide !',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 15,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),

            // Carte d'info voyage (Travel info) au-dessus de la carte
            Positioned(
              top: 360,
              left: 20,
              right: 20,
              child: Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: const Color(0xFFE0F2FE),
                  borderRadius: BorderRadius.circular(16),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.2),
                      blurRadius: 10,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Informations de voyage',
                          style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: Color(0xFF0369A1)),
                        ),
                        Text(
                          'Direct GPS',
                          style: TextStyle(fontSize: 11, color: Color(0xFF0284C7), fontWeight: FontWeight.bold),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        const Icon(Icons.flight_takeoff_rounded, color: Color(0xFF0284C7), size: 16),
                        const SizedBox(width: 6),
                        Text(
                          'Voyage - Heure : $_currentTime',
                          style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13, color: Color(0xFF0F172A)),
                        ),
                      ],
                    ),
                    Padding(
                      padding: const EdgeInsets.only(left: 22),
                      child: Text(
                        'Position GPS : ${_lat.toStringAsFixed(4)}Â°, ${_lng.toStringAsFixed(4)}Â°',
                        style: const TextStyle(color: Color(0xFF475569), fontSize: 12),
                      ),
                    ),
                    const SizedBox(height: 6),
                    const Row(
                      children: [
                        Icon(Icons.location_on, color: Color(0xFFEF4444), size: 16),
                        SizedBox(width: 6),
                        Text(
                          'Statut :',
                          style: TextStyle(fontWeight: FontWeight.w600, fontSize: 13, color: Color(0xFF0F172A)),
                        ),
                      ],
                    ),
                    const Padding(
                      padding: EdgeInsets.only(left: 22),
                      child: Text(
                        'Alerte SOS active - Suivi de la position en direct',
                        style: TextStyle(color: Color(0xFF475569), fontSize: 12),
                      ),
                    ),
                  ],
                ),
              ),
            ),

            // Panneau infÃ©rieur avec statut batterie et 3 boutons
            Positioned(
              bottom: 0,
              left: 0,
              right: 0,
              child: Container(
                padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
                decoration: const BoxDecoration(
                  color: Color(0xFF141933),
                  borderRadius: BorderRadius.only(
                    topLeft: Radius.circular(22),
                    topRight: Radius.circular(22),
                  ),
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    // Statut derniÃ¨re position & batterie
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'DerniÃ¨re position connue : $_currentTime',
                          style: const TextStyle(color: Colors.white70, fontSize: 12),
                        ),
                        Row(
                          children: [
                            const Icon(Icons.bolt, color: Colors.amber, size: 14),
                            const SizedBox(width: 2),
                            Icon(Icons.battery_5_bar_rounded, color: Colors.green.shade400, size: 16),
                          ],
                        ),
                      ],
                    ),

                    const SizedBox(height: 14),

                    // 1. Bouton Vert : Appeler l'utilisateur (DirectCallDialog)
                    SizedBox(
                      width: double.infinity,
                      height: 48,
                      child: ElevatedButton.icon(
                        onPressed: () {
                          DirectCallDialog.show(
                            context,
                            name: _userName,
                            phone: '+33 6 12 34 56 78',
                            emoji: 'ðŸ‘¤',
                          );
                        },
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF22C55E), // Vert
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
                        ),
                        icon: const Icon(Icons.phone, size: 18),
                        label: Text('Appeler $_userName', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                      ),
                    ),

                    const SizedBox(height: 10),

                    // 2. Bouton Bleu : Voir la position en temps rÃ©el
                    SizedBox(
                      width: double.infinity,
                      height: 48,
                      child: ElevatedButton.icon(
                        onPressed: () async {
                          final uri = Uri.parse('http://localhost:3000/track/latest');
                          try {
                            if (await canLaunchUrl(uri)) {
                              await launchUrl(uri);
                            } else {
                              final gmaps = Uri.parse('https://maps.google.com/?q=$_lat,$_lng');
                              await launchUrl(gmaps);
                            }
                          } catch (_) {
                            final gmaps = Uri.parse('https://maps.google.com/?q=$_lat,$_lng');
                            await launchUrl(gmaps);
                          }
                        },
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF2563EB), // Bleu
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
                        ),
                        icon: const Icon(Icons.location_on, size: 18),
                        label: const Text('Voir la position en direct', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                      ),
                    ),

                    const SizedBox(height: 10),

                    // 3. Bouton Rouge : Appeler la police (DirectCallDialog)
                    SizedBox(
                      width: double.infinity,
                      height: 48,
                      child: ElevatedButton.icon(
                        onPressed: () {
                          DirectCallDialog.show(
                            context,
                            name: 'Police Nationale (17)',
                            phone: '17',
                            emoji: 'ðŸ‘®',
                          );
                        },
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFFEF4444), // Rouge
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
                        ),
                        icon: const Icon(Icons.directions_car_rounded, size: 18),
                        label: const Text('Appeler la police (17)', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
      )
    );
  }
}

// Peintre miniature carte pour la vignette de la position
class _MapThumbnailPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final landPaint = Paint()..color = const Color(0xFFE2E8F0);
    canvas.drawRect(Offset.zero & size, landPaint);

    final waterPaint = Paint()..color = const Color(0xFF7DD3FC);
    final path = Path()
      ..moveTo(size.width * 0.4, 0)
      ..quadraticBezierTo(size.width * 0.5, size.height * 0.5, size.width, size.height * 0.6)
      ..lineTo(size.width, 0)
      ..close();
    canvas.drawPath(path, waterPaint);

    final roadPaint = Paint()
      ..color = Colors.white
      ..strokeWidth = 2
      ..style = PaintingStyle.stroke;
    canvas.drawLine(Offset(0, size.height * 0.5), Offset(size.width * 0.7, size.height * 0.5), roadPaint);
    canvas.drawLine(Offset(size.width * 0.3, 0), Offset(size.width * 0.3, size.height), roadPaint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

// Peintre fond carte plein Ã©cran pour la vue contact
class _FullMapBackgroundPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final bgPaint = Paint()..color = const Color(0xFFF1F5F9);
    canvas.drawRect(Offset.zero & size, bgPaint);

    final waterPaint = Paint()..color = const Color(0xFFBAE6FD);
    final waterPath = Path()
      ..moveTo(size.width * 0.4, 0)
      ..cubicTo(size.width * 0.6, size.height * 0.3, size.width * 0.2, size.height * 0.6, size.width * 0.8, size.height)
      ..lineTo(size.width, size.height)
      ..lineTo(size.width, 0)
      ..close();
    canvas.drawPath(waterPath, waterPaint);

    final thinRoadPaint = Paint()
      ..color = const Color(0xFFE2E8F0)
      ..strokeWidth = 1.8
      ..style = PaintingStyle.stroke;

    for (double y = 80; y < size.height; y += 70) {
      canvas.drawLine(Offset(0, y), Offset(size.width, y + 20), thinRoadPaint);
    }
    for (double x = 40; x < size.width; x += 60) {
      canvas.drawLine(Offset(x, 0), Offset(x + 30, size.height), thinRoadPaint);
    }

    final roadPaint = Paint()
      ..color = Colors.white
      ..strokeWidth = 3.5
      ..style = PaintingStyle.stroke;

    canvas.drawLine(Offset(0, size.height * 0.38), Offset(size.width, size.height * 0.42), roadPaint);
    canvas.drawLine(Offset(size.width * 0.45, 0), Offset(size.width * 0.5, size.height), roadPaint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
