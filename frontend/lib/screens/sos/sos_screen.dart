import 'package:flutter/material.dart';
import 'dart:async';
import 'package:url_launcher/url_launcher.dart';
import 'package:geolocator/geolocator.dart';
import '../../sos_service.dart';
import '../../widgets/direct_call_dialog.dart';
import 'family_contacts_sheet.dart';
import '../security/security_hub_screen.dart';
import 'specific_emergency_screens.dart';
import 'incident_report_screen.dart';
import '../dashboard_screen.dart';
import '../travel_journals_screen.dart';
import '../../modules/exploration/screens/search_places_screen.dart';

class SosScreen extends StatefulWidget {
  const SosScreen({super.key});

  @override
  State<SosScreen> createState() => _SosScreenState();
}

class _SosScreenState extends State<SosScreen> with TickerProviderStateMixin {
  // Contacts d'urgence familiaux
  List<Map<String, dynamic>> _contacts = [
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

  // Contrôleurs d'animation pour les cercles concentriques (effet radar)
  late AnimationController _pulse1Controller;
  late AnimationController _pulse2Controller;
  late AnimationController _pulse3Controller;

  late Animation<double> _pulse1Animation;
  late Animation<double> _pulse2Animation;
  late Animation<double> _pulse3Animation;

  // Lueur dynamique du bouton
  late AnimationController _glowController;
  late Animation<double> _glowAnimation;

  // Suivi de l'appui (3 secondes)
  bool _isHolding = false;
  double _holdProgress = 0.0;
  Timer? _holdTimer;
  DateTime? _pressStartTime;
  static const int _holdDurationMs = 3000;
  static const int _holdTickMs = 30;

  @override
  void initState() {
    super.initState();
    _loadContacts();

    // Onde radar 1
    _pulse1Controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2200),
    )..repeat();
    _pulse1Animation = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(parent: _pulse1Controller, curve: Curves.easeOut),
    );

    // Onde radar 2 (décalée)
    _pulse2Controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2200),
    );
    Future.delayed(const Duration(milliseconds: 733), () {
      if (mounted) _pulse2Controller.repeat();
    });
    _pulse2Animation = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(parent: _pulse2Controller, curve: Curves.easeOut),
    );

    // Onde radar 3 (décalée)
    _pulse3Controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2200),
    );
    Future.delayed(const Duration(milliseconds: 1466), () {
      if (mounted) _pulse3Controller.repeat();
    });
    _pulse3Animation = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(parent: _pulse3Controller, curve: Curves.easeOut),
    );

    // Pulsation lumineuse du bouton
    _glowController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    )..repeat(reverse: true);
    _glowAnimation = Tween<double>(begin: 0.35, end: 0.85).animate(
      CurvedAnimation(parent: _glowController, curve: Curves.easeInOut),
    );
  }

  @override
  void dispose() {
    _holdTimer?.cancel();
    _pulse1Controller.dispose();
    _pulse2Controller.dispose();
    _pulse3Controller.dispose();
    _glowController.dispose();
    super.dispose();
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

  Future<void> _openFamilyContactsSheet() async {
    await FamilyContactsSheet.show(
      context: context,
      isSelectionMode: false,
    );
    _loadContacts();
  }

  // Début de pression instantanée (supporte Touch, Click et LongPress)
  void _startPress() {
    _pressStartTime = DateTime.now();
    setState(() {
      _isHolding = true;
      _holdProgress = 0.0;
    });

    int elapsed = 0;
    _holdTimer?.cancel();
    _holdTimer = Timer.periodic(const Duration(milliseconds: _holdTickMs), (timer) {
      elapsed += _holdTickMs;
      if (!mounted) {
        timer.cancel();
        return;
      }

      final progress = (elapsed / _holdDurationMs).clamp(0.0, 1.0);
      setState(() {
        _holdProgress = progress;
      });

      // 3 secondes écoulées -> déclenchement immédiat !
      if (elapsed >= _holdDurationMs) {
        timer.cancel();
        setState(() {
          _isHolding = false;
          _holdProgress = 0.0;
        });
        _showConfirmationDialog();
      }
    });
  }

  // Relâchement du bouton
  void _endPress() {
    final heldMs = _pressStartTime != null
        ? DateTime.now().difference(_pressStartTime!).inMilliseconds
        : 0;

    _holdTimer?.cancel();

    // Si c'était un clic court (< 3 secondes), on ouvre directement la confirmation pour que le bouton marche TOUJOURS !
    if (_holdProgress < 1.0 && heldMs < _holdDurationMs) {
      setState(() {
        _isHolding = false;
        _holdProgress = 0.0;
      });
      _showConfirmationDialog();
    } else {
      setState(() {
        _isHolding = false;
        _holdProgress = 0.0;
      });
    }
  }

  void _showConfirmationDialog() {
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        backgroundColor: const Color(0xFF141933),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: const Row(
          children: [
            Icon(Icons.warning_amber_rounded, color: Color(0xFFFF3B30), size: 28),
            SizedBox(width: 10),
            Expanded(
              child: Text(
                'Alerte SOS',
                style: TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.bold,
                  fontSize: 20,
                ),
              ),
            ),
          ],
        ),
        content: const Text(
          'Êtes-vous sûr de vouloir envoyer une alerte SOS ? Vos contacts d\'urgence seront alertés avec votre position.',
          style: TextStyle(color: Colors.white70, fontSize: 14.5, height: 1.45),
        ),
        actionsPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        actions: [
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  onPressed: () {
                    Navigator.of(ctx).pop();
                    setState(() {
                      _holdProgress = 0.0;
                      _isHolding = false;
                    });
                  },
                  style: OutlinedButton.styleFrom(
                    side: const BorderSide(color: Colors.white24),
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                  child: const Text(
                    'Annuler',
                    style: TextStyle(color: Colors.white70, fontSize: 15),
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: ElevatedButton(
                  onPressed: () async {
                    Navigator.of(ctx).pop();
                    double lat = 36.8065;
                    double lng = 10.1815;
                    try {
                      final pos = await Geolocator.getLastKnownPosition() ??
                          await Geolocator.getCurrentPosition(
                            desiredAccuracy: LocationAccuracy.medium,
                            timeLimit: const Duration(seconds: 3),
                          );
                      lat = pos.latitude;
                      lng = pos.longitude;
                    } catch (_) {}
                    SosService.sendSos(lat, lng, alertType: 'sos_general');
                    if (mounted) {
                      Navigator.pushNamed(context, '/sos-alert-sent');
                    }
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFFFF3B30),
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                    elevation: 4,
                  ),
                  child: const Text(
                    'Confirmer',
                    style: TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.bold,
                      fontSize: 15,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC), // Fond clair comme mes amis
      bottomNavigationBar: _buildBottomNavigationBar(const Color(0xFF1E60F8)),
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, constraints) {
            return SingleChildScrollView(
              padding: const EdgeInsets.symmetric(vertical: 12),
              child: ConstrainedBox(
                constraints: BoxConstraints(minHeight: constraints.maxHeight - 24),
                child: IntrinsicHeight(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      // Section En-tête (Logo + Contacts + MAIN SOS EMERGENCY)
                      Column(
                        children: [
                          const SizedBox(height: 4),
                          Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 16),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Row(
                                  children: [
                                    if (Navigator.canPop(context)) ...[
                                      IconButton(
                                        icon: const Icon(Icons.arrow_back_ios_new_rounded, color: Color(0xFF1E60F8), size: 20),
                                        onPressed: () => Navigator.pop(context),
                                      ),
                                      const SizedBox(width: 4),
                                    ],
                                    Container(
                                      width: 38,
                                      height: 38,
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
                                        child: Icon(Icons.location_on_rounded, color: Colors.white, size: 22),
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    const Text(
                                      'SafeTrip',
                                      style: TextStyle(
                                        fontSize: 22,
                                        fontWeight: FontWeight.w900,
                                        color: Color(0xFF0F172A),
                                        letterSpacing: -0.5,
                                      ),
                                    ),
                                  ],
                                ),
                                Container(
                                  decoration: BoxDecoration(
                                    color: const Color(0xFF1E60F8).withOpacity(0.08),
                                    shape: BoxShape.circle,
                                  ),
                                  child: IconButton(
                                    tooltip: 'Contacts d\'urgence de famille',
                                    icon: const Icon(Icons.people_alt_rounded, color: Color(0xFF1E60F8), size: 22),
                                    onPressed: _openFamilyContactsSheet,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 16),
                          const Text(
                            'Besoin d\'aide ?',
                            style: TextStyle(
                              color: Color(0xFF0F172A),
                              fontSize: 28,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.5,
                            ),
                          ),
                        ],
                      ),

                      // Section Centrale : Bouton SOS avec ondes radar (Reste en rouge)
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 16),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            _buildOrganizedSosButton(),
                            const SizedBox(height: 16),
                            Text(
                              _isHolding
                                  ? 'Maintenez encore ${(3 - (_holdProgress * 3)).ceil()}s...'
                                  : 'Appuyez et maintenez pendant 3 secondes',
                              style: TextStyle(
                                color: _isHolding ? const Color(0xFFEF4444) : const Color(0xFF64748B),
                                fontSize: 13,
                                fontWeight: _isHolding ? FontWeight.bold : FontWeight.w500,
                                letterSpacing: 0.3,
                              ),
                            ),
                          ],
                        ),
                      ),

                      // Section Inférieure : 3 Boutons de service (Police bleu, Ambulance rouge, Pompiers oranger) + Localisation + Zone Sûre
                      Column(
                        children: [
                          // 3 Boutons (Police, Ambulance, Pompiers) - 112 éliminé
                          Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 16),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                              children: [
                                _buildSolidEmergencyCard(
                                  title: 'Police',
                                  icon: Icons.directions_car_rounded,
                                  color: const Color(0xFF1E60F8), // Bleu Police
                                  phone: '17',
                                  screen: const PoliceInterfaceScreen(),
                                ),
                                _buildSolidEmergencyCard(
                                  title: 'Ambulance',
                                  icon: Icons.medical_services_rounded,
                                  color: const Color(0xFFEF4444), // Rouge Ambulance
                                  phone: '15',
                                  screen: const SamuInterfaceScreen(),
                                ),
                                _buildSolidEmergencyCard(
                                  title: 'Pompiers',
                                  icon: Icons.fire_truck_rounded,
                                  color: const Color(0xFFF97316), // Oranger Pompiers
                                  phone: '18',
                                  screen: const PompiersInterfaceScreen(),
                                ),
                              ],
                            ),
                          ),

                          const SizedBox(height: 12),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }

  // Bouton SOS central organisé et réactif au toucher / clic
  Widget _buildOrganizedSosButton() {
    const double buttonRadius = 65.0; // 130px de diamètre
    const double maxPulseRadius = 130.0; // 260px pour les ondes

    return SizedBox(
      width: maxPulseRadius * 2 + 10,
      height: maxPulseRadius * 2 + 10,
      child: Stack(
        alignment: Alignment.center,
        children: [
          // Ondes radar concentriques
          AnimatedBuilder(
            animation: Listenable.merge([
              _pulse1Animation,
              _pulse2Animation,
              _pulse3Animation,
            ]),
            builder: (context, _) {
              return CustomPaint(
                size: const Size(maxPulseRadius * 2, maxPulseRadius * 2),
                painter: _PulseRingPainter(
                  pulse1: _pulse1Animation.value,
                  pulse2: _pulse2Animation.value,
                  pulse3: _pulse3Animation.value,
                  buttonRadius: buttonRadius,
                  maxPulseRadius: maxPulseRadius,
                ),
              );
            },
          ),

          // Halo lumineux pulsant
          AnimatedBuilder(
            animation: _glowAnimation,
            builder: (context, _) {
              return Container(
                width: buttonRadius * 2 + 24,
                height: buttonRadius * 2 + 24,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  boxShadow: [
                    BoxShadow(
                      color: const Color(0xFFFF2A2A)
                          .withOpacity(_glowAnimation.value * 0.5),
                      blurRadius: 40,
                      spreadRadius: 8,
                    ),
                  ],
                ),
              );
            },
          ),

          // Anneau de progression lors du maintien (3s)
          if (_isHolding)
            SizedBox(
              width: buttonRadius * 2 + 18,
              height: buttonRadius * 2 + 18,
              child: CircularProgressIndicator(
                value: _holdProgress,
                strokeWidth: 6,
                backgroundColor: Colors.white24,
                valueColor: const AlwaysStoppedAnimation<Color>(Colors.white),
              ),
            ),

          // Bouton SOS cliquable et maintenant appuyé
          GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTapDown: (_) => _startPress(),
            onTapUp: (_) => _endPress(),
            onTapCancel: () => _endPress(),
            child: Container(
              width: buttonRadius * 2,
              height: buttonRadius * 2,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: const RadialGradient(
                  center: Alignment(-0.25, -0.35),
                  radius: 0.95,
                  colors: [
                    Color(0xFFFF5245),
                    Color(0xFFEA2626),
                    Color(0xFFB50A0A),
                  ],
                  stops: [0.0, 0.55, 1.0],
                ),
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFFFF2A2A).withOpacity(0.55),
                    blurRadius: 28,
                    spreadRadius: 2,
                    offset: const Offset(0, 4),
                  ),
                  BoxShadow(
                    color: Colors.black.withOpacity(0.4),
                    blurRadius: 14,
                    offset: const Offset(0, 8),
                  ),
                ],
              ),
              child: Center(
                child: Text(
                  'SOS',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: _isHolding ? 36 : 38,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 2.5,
                    shadows: const [
                      Shadow(
                        color: Colors.black38,
                        offset: Offset(0, 2),
                        blurRadius: 6,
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

  // Action Sheet pour créer un incident ou appeler directement le service
  void _showEmergencyServiceActionSheet({
    required String title,
    required String phone,
    required String emoji,
    required Color color,
    required Widget screen,
  }) {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      builder: (ctx) {
        return Container(
          decoration: const BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
          ),
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 28),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 44,
                height: 4,
                decoration: BoxDecoration(
                  color: const Color(0xFFCBD5E1),
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              const SizedBox(height: 18),
              Row(
                children: [
                  Container(
                    width: 50,
                    height: 50,
                    decoration: BoxDecoration(
                      color: color.withOpacity(0.12),
                      shape: BoxShape.circle,
                    ),
                    child: Center(
                      child: Text(emoji, style: const TextStyle(fontSize: 26)),
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '$title ($phone)',
                          style: const TextStyle(
                            fontSize: 19,
                            fontWeight: FontWeight.w800,
                            color: Color(0xFF0F172A),
                          ),
                        ),
                        const SizedBox(height: 2),
                        const Text(
                          'Créer un rapport d\'incident ou appeler directement',
                          style: TextStyle(fontSize: 12.5, color: Color(0xFF64748B)),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 22),
              // Option 1 : Créer un incident (Formulaire complet)
              InkWell(
                onTap: () {
                  Navigator.pop(ctx);
                  Navigator.push(context, MaterialPageRoute(builder: (_) => screen));
                },
                borderRadius: BorderRadius.circular(16),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                  decoration: BoxDecoration(
                    color: color.withOpacity(0.08),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: color.withOpacity(0.35), width: 1.5),
                  ),
                  child: Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: color,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: const Icon(Icons.edit_note_rounded, color: Colors.white, size: 24),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Créer un rapport d\'incident',
                              style: TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w700,
                                color: color,
                              ),
                            ),
                            const SizedBox(height: 2),
                            const Text(
                              'Signaler l\'incident avec photos, GPS & détails',
                              style: TextStyle(fontSize: 12, color: Color(0xFF475569)),
                            ),
                          ],
                        ),
                      ),
                      Icon(Icons.arrow_forward_ios_rounded, size: 16, color: color),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 12),
              // Option 2 : Appel direct
              InkWell(
                onTap: () {
                  Navigator.pop(ctx);
                  DirectCallDialog.show(
                    context,
                    name: 'Service $title ($phone)',
                    phone: phone,
                    emoji: emoji,
                  );
                },
                borderRadius: BorderRadius.circular(16),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: const Color(0xFF22C55E),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: const Icon(Icons.phone_in_talk_rounded, color: Colors.white, size: 24),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Appeler le $phone (Appel direct)',
                              style: const TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w700,
                                color: Color(0xFF0F172A),
                              ),
                            ),
                            const SizedBox(height: 2),
                            const Text(
                              'Lancer un appel téléphonique d\'urgence immédiat',
                              style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                            ),
                          ],
                        ),
                      ),
                      const Icon(Icons.arrow_forward_ios_rounded, size: 16, color: Color(0xFF94A3B8)),
                    ],
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  // Carte colorée unie pour Police, Ambulance, Pompiers
  Widget _buildSolidEmergencyCard({
    required String title,
    required IconData icon,
    required Color color,
    required String phone,
    required Widget screen,
  }) {
    String emoji = '🚨';
    if (title.toLowerCase().contains('police')) emoji = '👮';
    if (title.toLowerCase().contains('ambulance') || title.toLowerCase().contains('samu')) emoji = '🚑';
    if (title.toLowerCase().contains('pompier')) emoji = '🚒';

    return GestureDetector(
      onTap: () {
        _showEmergencyServiceActionSheet(
          title: title,
          phone: phone,
          emoji: emoji,
          color: color,
          screen: screen,
        );
      },
      child: Container(
        width: 102,
        height: 84,
        decoration: BoxDecoration(
          color: color,
          borderRadius: BorderRadius.circular(20),
          boxShadow: [
            BoxShadow(
              color: color.withOpacity(0.35),
              blurRadius: 10,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, color: Colors.white, size: 30),
            const SizedBox(height: 5),
            Text(
              title,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 12,
                fontWeight: FontWeight.w800,
                letterSpacing: 0.2,
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
            Text(
              phone,
              style: const TextStyle(
                color: Colors.white70,
                fontSize: 11,
                fontWeight: FontWeight.w600,
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ── Bottom Navigation Bar identique au Dashboard avec SOS actif ──
  Widget _buildBottomNavigationBar(Color primaryColor) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.05),
            blurRadius: 16,
            offset: const Offset(0, -4),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceAround,
            children: [
              _buildBottomNavItem(
                icon: Icons.home_rounded,
                label: 'Accueil',
                isSelected: false,
                onTap: () {
                  Navigator.of(context).pushAndRemoveUntil(
                    MaterialPageRoute(builder: (_) => const DashboardScreen(initialTabIndex: 0)),
                    (route) => false,
                  );
                },
                activeColor: primaryColor,
              ),
              _buildBottomNavItem(
                icon: Icons.map_outlined,
                label: 'Carte',
                isSelected: false,
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const SearchPlacesScreen()),
                  );
                },
                activeColor: primaryColor,
              ),
              // Bouton SOS central exactement selon la capture d'écran
              GestureDetector(
                onTap: () {},
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Stack(
                      clipBehavior: Clip.none,
                      children: [
                        Container(
                          padding: const EdgeInsets.all(6),
                          decoration: BoxDecoration(
                            color: const Color(0xFFEF4444).withOpacity(0.12),
                            shape: BoxShape.circle,
                          ),
                          child: const Icon(Icons.emergency_rounded, color: Color(0xFFEF4444), size: 24),
                        ),
                        Positioned(
                          right: -1,
                          top: -1,
                          child: Container(
                            width: 8,
                            height: 8,
                            decoration: const BoxDecoration(
                              color: Color(0xFFEF4444),
                              shape: BoxShape.circle,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 2),
                    const Text(
                      'SOS',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        color: Color(0xFFEF4444),
                      ),
                    ),
                    const SizedBox(height: 2),
                    Container(
                      width: 16,
                      height: 2.5,
                      decoration: BoxDecoration(
                        color: const Color(0xFFEF4444),
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ],
                ),
              ),
              _buildBottomNavItem(
                icon: Icons.chat_bubble_outline_rounded,
                label: 'Messages',
                isSelected: false,
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const TravelJournalsScreen()),
                  );
                },
                activeColor: primaryColor,
              ),
              _buildBottomNavItem(
                icon: Icons.person_outline_rounded,
                label: 'Profil',
                isSelected: false,
                onTap: () {
                  Navigator.of(context).pushAndRemoveUntil(
                    MaterialPageRoute(builder: (_) => const DashboardScreen(initialTabIndex: 4)),
                    (route) => false,
                  );
                },
                activeColor: primaryColor,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildBottomNavItem({
    required IconData icon,
    required String label,
    required bool isSelected,
    required VoidCallback onTap,
    required Color activeColor,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              icon,
              size: 22,
              color: isSelected ? activeColor : const Color(0xFF64748B),
            ),
            const SizedBox(height: 2),
            Text(
              label,
              style: TextStyle(
                fontSize: 11,
                fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                color: isSelected ? activeColor : const Color(0xFF64748B),
              ),
            ),
            const SizedBox(height: 2),
            if (isSelected)
              Container(
                width: 16,
                height: 2.5,
                decoration: BoxDecoration(
                  color: activeColor,
                  borderRadius: BorderRadius.circular(2),
                ),
              )
            else
              const SizedBox(height: 2.5),
          ],
        ),
      ),
    );
  }
}

// Peintre d'ondes concentriques lisses
class _PulseRingPainter extends CustomPainter {
  final double pulse1;
  final double pulse2;
  final double pulse3;
  final double buttonRadius;
  final double maxPulseRadius;

  _PulseRingPainter({
    required this.pulse1,
    required this.pulse2,
    required this.pulse3,
    required this.buttonRadius,
    required this.maxPulseRadius,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);

    _drawPulseRing(canvas, center, pulse1);
    _drawPulseRing(canvas, center, pulse2);
    _drawPulseRing(canvas, center, pulse3);
  }

  void _drawPulseRing(Canvas canvas, Offset center, double progress) {
    if (progress <= 0.0) return;

    final radius = buttonRadius + (maxPulseRadius - buttonRadius) * progress;
    final opacity = (1.0 - progress) * 0.45;

    final paint = Paint()
      ..color = const Color(0xFFFF2A2A).withOpacity(opacity.clamp(0.0, 1.0))
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.5 * (1.0 - progress) + 0.6;

    canvas.drawCircle(center, radius, paint);
  }

  @override
  bool shouldRepaint(covariant _PulseRingPainter oldDelegate) {
    return pulse1 != oldDelegate.pulse1 ||
        pulse2 != oldDelegate.pulse2 ||
        pulse3 != oldDelegate.pulse3;
  }

}
