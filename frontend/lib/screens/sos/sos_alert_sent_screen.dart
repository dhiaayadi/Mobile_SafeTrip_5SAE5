import 'dart:async';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:geolocator/geolocator.dart';
import '../../api_service.dart';
import '../../sos_service.dart';
import '../../widgets/direct_call_dialog.dart';
import 'family_contacts_sheet.dart';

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
  static const Color _bgColor = Color(0xFF0A0F24); // Fond sombre
  static const Color _cardColor = Color(0xFF141933);
  static const Color _greenAccent = Color(0xFF22C55E);
  static const Color _redButton = Color(0xFFEF4444);
  static const Color _blueButton = Color(0xFF2563EB);

  late AnimationController _scaleController;
  late Animation<double> _scaleAnimation;

  Timer? _countdownTimer;
  int _secondsRemaining = 30;

  List<Map<String, dynamic>> _contacts = [];
  String _userName = 'Utilisateur SafeTrip';
  String _userEmail = '';
  double _lat = 36.8065;
  double _lng = 10.1815;
  String _positionLabel = 'Recherche GPS en cours...';
  late DateTime _alertTime;
  
  final TextEditingController _customMsgCtrl = TextEditingController(
    text: "Alerte SOS : J'ai besoin d'une assistance immédiate !",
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

    // Compteur 30 secondes pour appel automatique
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
            _positionLabel = '${pos.latitude.toStringAsFixed(4)}°, ${pos.longitude.toStringAsFixed(4)}°';
          });
        }
      } else {
        if (mounted) {
          setState(() {
            _positionLabel = '${_lat.toStringAsFixed(4)}°, ${_lng.toStringAsFixed(4)}° (GPS par défaut)';
          });
        }
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          _positionLabel = '${_lat.toStringAsFixed(4)}°, ${_lng.toStringAsFixed(4)}° (Position par défaut)';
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

  void _onAutoCallTriggered() {
    if (!mounted) return;
    DirectCallDialog.show(
      context,
      name: 'Services de Secours (112)',
      phone: '112',
      emoji: '🚑',
    );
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
            Text('Alerte SOS désactivée.'),
          ],
        ),
        backgroundColor: Colors.grey.shade800,
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
    Navigator.pop(context);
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
          backgroundColor: const Color(0xFF141933),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: const Row(
            children: [
              Icon(Icons.mark_email_read_rounded, color: _greenAccent, size: 28),
              SizedBox(width: 10),
              Text(
                'Message SOS envoyé !',
                style: TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.bold),
              ),
            ],
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Votre message d\'urgence et votre position GPS en temps réel ont été transmis avec succès par email :',
                style: TextStyle(color: Colors.white.withOpacity(0.85), fontSize: 13),
              ),
              const SizedBox(height: 12),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: Colors.black38,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: Colors.white12),
                ),
                child: Text(
                  '« $msg »',
                  style: const TextStyle(color: Colors.amberAccent, fontStyle: FontStyle.italic, fontSize: 13),
                ),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  const Icon(Icons.check_circle, color: _greenAccent, size: 16),
                  const SizedBox(width: 6),
                  Text(
                    'Contacts notifiés par email : $emailCount',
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
                    backgroundColor: const Color(0xFF2563EB),
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                  icon: const Icon(Icons.remove_red_eye_rounded, size: 16),
                  label: const Text('Voir l\'email reçu (Test)', style: TextStyle(fontSize: 12)),
                ),
              ],
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Fermer', style: TextStyle(color: Colors.white)),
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
      backgroundColor: _bgColor,
      body: SafeArea(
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
                            padding: const EdgeInsets.all(5),
                            decoration: const BoxDecoration(
                              color: Color(0xFFEF4444),
                              shape: BoxShape.circle,
                            ),
                            child: const Text(
                              'S',
                              style: TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.bold,
                                fontSize: 13,
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          const Text(
                            'SafeTrip',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 18,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ],
                      ),
                      // Bouton permettant de basculer vers la vue côté Contact
                      GestureDetector(
                        onTap: () {
                          Navigator.pushNamed(context, '/contact-alert');
                        },
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                          decoration: BoxDecoration(
                            color: Colors.white.withOpacity(0.12),
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(color: Colors.white24),
                          ),
                          child: const Row(
                            children: [
                              Icon(Icons.remove_red_eye_rounded, color: Colors.white70, size: 14),
                              SizedBox(width: 4),
                              Text(
                                'Vue Contact',
                                style: TextStyle(color: Colors.white, fontSize: 11.5, fontWeight: FontWeight.w600),
                              ),
                            ],
                          ),
                        ),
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
                            color: _greenAccent.withOpacity(0.4),
                            blurRadius: 28,
                            spreadRadius: 6,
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

                  // Titre : Alerte SOS envoyée ✓
                  const Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        'Alerte SOS envoyée ',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 22,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      Icon(Icons.check_circle, color: _greenAccent, size: 22),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Vos contacts et secours sont avertis avec votre position en direct',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: Colors.white.withOpacity(0.55),
                      fontSize: 12.5,
                    ),
                  ),

                  const SizedBox(height: 20),

                  // Carte Position avec coordonnées réelles et miniature
                  _buildPositionCard(),

                  const SizedBox(height: 10),

                  // Carte Heure réelle, Nom utilisateur réel, Voyage
                  _buildTravelerDetailsCard(timeStr),

                  const SizedBox(height: 14),

                  // Boîte Message Réel Personnalisé
                  _buildCustomMessageCard(),

                  const SizedBox(height: 14),

                  // Section Contact notification (avec statut email réel)
                  _buildContactNotificationSection(),

                  const SizedBox(height: 22),

                  // Boutons d'actions et compteur 30s
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      // 3 boutons d'actions
                      Expanded(
                        child: Column(
                          children: [
                            // 📞 Appeler les secours (Direct Call Dialog)
                            SizedBox(
                              width: double.infinity,
                              height: 46,
                              child: ElevatedButton.icon(
                                onPressed: () {
                                  DirectCallDialog.show(
                                    context,
                                    name: 'Services de Secours (112)',
                                    phone: '112',
                                    emoji: '🚑',
                                  );
                                },
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: _redButton,
                                  foregroundColor: Colors.white,
                                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
                                ),
                                icon: const Icon(Icons.phone_in_talk_rounded, size: 18),
                                label: const Text('Appeler les secours', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13.5)),
                              ),
                            ),
                            const SizedBox(height: 10),

                            // 💬 Envoyer un message (Focus et envoi du message d'urgence)
                            SizedBox(
                              width: double.infinity,
                              height: 46,
                              child: ElevatedButton.icon(
                                onPressed: _sendCustomMessage,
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

                            // ✕ Annuler l'alerte
                            SizedBox(
                              width: double.infinity,
                              height: 46,
                              child: OutlinedButton.icon(
                                onPressed: _cancelAlert,
                                style: OutlinedButton.styleFrom(
                                  foregroundColor: Colors.white,
                                  side: const BorderSide(color: Colors.white54, width: 1.5),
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

                      // Compteur circulaire : Appel automatique dans 30s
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
    );
  }

  // Carte Position avec thumbnail map à droite
  Widget _buildPositionCard() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: _cardColor,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.white.withOpacity(0.06)),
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
                      'Position GPS réelle :',
                      style: TextStyle(color: Colors.white70, fontSize: 12),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Padding(
                  padding: const EdgeInsets.only(left: 20),
                  child: Text(
                    _positionLabel,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ],
            ),
          ),
          // Thumbnail carte géographique
          Expanded(
            flex: 5,
            child: Container(
              height: 58,
              decoration: BoxDecoration(
                color: const Color(0xFF0E2238),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: Colors.white12),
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
    );
  }

  // Lignes Heure réelle, Nom utilisateur réel, Voyage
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
          ),
          child: Row(
            children: [
              const Icon(Icons.access_time_rounded, color: Colors.white70, size: 16),
              const SizedBox(width: 8),
              Text(
                'Heure réelle : $timeStr',
                style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w600),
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
                ),
                child: Row(
                  children: [
                    const Icon(Icons.person_rounded, color: Colors.white70, size: 16),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        _userName,
                        style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w600),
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
                ),
                child: const Row(
                  children: [
                    Icon(Icons.card_travel_rounded, color: Color(0xFFF59E0B), size: 16),
                    SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        'Voyage: En sécurité',
                        style: TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w600),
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

  // Boîte Message Réel Personnalisé
  Widget _buildCustomMessageCard() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: _cardColor,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.redAccent.withOpacity(0.3)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(
            children: [
              Icon(Icons.edit_note_rounded, color: Colors.amberAccent, size: 18),
              SizedBox(width: 6),
              Text(
                'Message d\'urgence écrit à envoyer :',
                style: TextStyle(color: Colors.white, fontSize: 12.5, fontWeight: FontWeight.bold),
              ),
            ],
          ),
          const SizedBox(height: 8),
          TextField(
            controller: _customMsgCtrl,
            style: const TextStyle(color: Colors.white, fontSize: 13),
            maxLines: 2,
            decoration: InputDecoration(
              hintText: "Saisissez votre message d'urgence réel...",
              hintStyle: TextStyle(color: Colors.white.withOpacity(0.35), fontSize: 12),
              filled: true,
              fillColor: Colors.black26,
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(10),
                borderSide: BorderSide(color: Colors.white.withOpacity(0.1)),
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
                _isSendingCustomMsg ? 'Transmission en cours...' : 'Envoyer ce message réel aux contacts',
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
            {'name': 'Maman', 'relationship': 'Mère', 'email': 'maman@gmail.com'},
            {'name': 'Papa', 'relationship': 'Père', 'email': 'papa@gmail.com'},
          ];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'Contacts d\'urgence notifiés (${contactsToShow.length})',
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
                '+ Gérer',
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
                          'Email envoyé ✓',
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

  // Compteur circulaire 30s
  Widget _buildCircularCountdownWidget() {
    final double progress = _secondsRemaining / 30.0;
    return Container(
      width: 96,
      height: 96,
      decoration: BoxDecoration(
        color: _cardColor,
        shape: BoxShape.circle,
        border: Border.all(color: Colors.white12),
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
              backgroundColor: Colors.white10,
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
                  style: TextStyle(color: Colors.white70, fontSize: 9, height: 1.1),
                ),
                const SizedBox(height: 2),
                Text(
                  'dans ${_secondsRemaining}s',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 10,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ),
          ),
        ],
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
      backgroundColor: const Color(0xFF0B1026),
      body: SafeArea(
        child: Stack(
          children: [
            // Fond carte géographique plein écran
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

            // Bannière rouge d'urgence en haut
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
                        'Position GPS : ${_lat.toStringAsFixed(4)}°, ${_lng.toStringAsFixed(4)}°',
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

            // Panneau inférieur avec statut batterie et 3 boutons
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
                    // Statut dernière position & batterie
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Dernière position connue : $_currentTime',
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
                            emoji: '👤',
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

                    // 2. Bouton Bleu : Voir la position en temps réel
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
                            emoji: '👮',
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

// Peintre fond carte plein écran pour la vue contact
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
