import 'package:flutter/material.dart';
import 'dart:async';
import 'package:url_launcher/url_launcher.dart';
import 'package:geolocator/geolocator.dart';
import '../../sos_service.dart';
import '../../widgets/direct_call_dialog.dart';
import 'family_contacts_sheet.dart';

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
          'Êtes-vous sûr de vouloir envoyer une alerte SOS ? Vos contacts d\'urgence et les secours seront alertés avec votre position.',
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
      backgroundColor: const Color(0xFF0A0F24), // Fond sombre bleu nuit (Image 1)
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
                                if (Navigator.canPop(context))
                                  IconButton(
                                    icon: const Icon(Icons.arrow_back_ios_new_rounded, color: Colors.white, size: 20),
                                    onPressed: () => Navigator.pop(context),
                                  )
                                else
                                  const SizedBox(width: 40),
                                Row(
                                  children: [
                                    Container(
                                      padding: const EdgeInsets.all(4),
                                      decoration: const BoxDecoration(
                                        color: Color(0xFFEF4444),
                                        shape: BoxShape.circle,
                                      ),
                                      child: const Icon(
                                        Icons.location_on,
                                        color: Colors.white,
                                        size: 16,
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    RichText(
                                      text: const TextSpan(
                                        style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
                                        children: [
                                          TextSpan(text: 'Safe', style: TextStyle(color: Colors.white)),
                                          TextSpan(text: 'Trip', style: TextStyle(color: Color(0xFFEF4444))),
                                        ],
                                      ),
                                    ),
                                  ],
                                ),
                                IconButton(
                                  tooltip: 'Contacts d\'urgence de famille',
                                  icon: const Icon(Icons.people_alt_rounded, color: Color(0xFF22C55E), size: 22),
                                  onPressed: _openFamilyContactsSheet,
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 4),
                          const Text(
                            'MAIN SOS EMERGENCY',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 18,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 1.2,
                            ),
                          ),
                          const SizedBox(height: 14),
                          const Text(
                            'Need Help?',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 28,
                              fontWeight: FontWeight.bold,
                              letterSpacing: 0.4,
                            ),
                          ),
                        ],
                      ),

                      // Section Centrale : Bouton SOS avec ondes radar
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
                                  : 'Press and hold for 3 seconds',
                              style: TextStyle(
                                color: _isHolding ? const Color(0xFFFF5245) : Colors.white.withOpacity(0.55),
                                fontSize: 13,
                                fontWeight: _isHolding ? FontWeight.bold : FontWeight.w500,
                                letterSpacing: 0.3,
                              ),
                            ),
                          ],
                        ),
                      ),

                      // Section Inférieure : 4 Boutons de service + Localisation + Zone Sûre
                      Column(
                        children: [
                          // 4 Boutons carrés arrondis et colorés (Image 1)
                          Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 20),
                             child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                _buildSolidEmergencyCard(
                                  title: 'Police',
                                  icon: Icons.directions_car_rounded,
                                  color: const Color(0xFF2563EB),
                                  phone: '17',
                                  route: '/police-screen',
                                ),
                                _buildSolidEmergencyCard(
                                  title: 'Ambulance',
                                  icon: Icons.medical_services_rounded,
                                  color: const Color(0xFFEF4444),
                                  phone: '15',
                                  route: '/samu-screen',
                                ),
                                _buildSolidEmergencyCard(
                                  title: 'Pompiers',
                                  icon: Icons.fire_truck_rounded,
                                  color: const Color(0xFFF97316),
                                  phone: '18',
                                  route: '/pompiers-screen',
                                ),
                                _buildSolidEmergencyCard(
                                  title: '112',
                                  icon: Icons.phone_rounded,
                                  color: const Color(0xFF22C55E),
                                  phone: '112',
                                  route: '/europe-screen',
                                ),
                              ],
                            ),
                          ),

                          const SizedBox(height: 16),

                          // Texte de partage de position (Image 1 originale)
                          Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 24),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Icon(
                                  Icons.location_on_outlined,
                                  color: Colors.white.withOpacity(0.45),
                                  size: 16,
                                ),
                                const SizedBox(width: 8),
                                Flexible(
                                  child: Text(
                                    'Your location will be shared with your trusted contacts',
                                    style: TextStyle(
                                      color: Colors.white.withOpacity(0.45),
                                      fontSize: 12,
                                    ),
                                    textAlign: TextAlign.center,
                                  ),
                                ),
                              ],
                            ),
                          ),

                          const SizedBox(height: 14),

                          // Capsule : You are in a safe zone ✓ (Image 1)
                          Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 24),
                            child: Container(
                              width: double.infinity,
                              padding: const EdgeInsets.symmetric(vertical: 12),
                              decoration: BoxDecoration(
                                color: const Color(0xFF0D251C),
                                borderRadius: BorderRadius.circular(16),
                                border: Border.all(
                                  color: const Color(0xFF22C55E).withOpacity(0.4),
                                  width: 1.2,
                                ),
                              ),
                              child: const Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  Text(
                                    'You are in a safe zone ✓',
                                    style: TextStyle(
                                      color: Color(0xFF22C55E),
                                      fontSize: 13,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                          const SizedBox(height: 10),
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

  // Carte colorée unie pour Police, Ambulance, Pompiers, Emergency (Image 1)
  Widget _buildSolidEmergencyCard({
    required String title,
    required IconData icon,
    required Color color,
    required String phone,
    required String route,
  }) {
    String emoji = '🚨';
    if (title.toLowerCase().contains('police')) emoji = '👮';
    if (title.toLowerCase().contains('ambulance') || title.toLowerCase().contains('samu')) emoji = '🚑';
    if (title.toLowerCase().contains('pompier')) emoji = '🚒';
    if (title.contains('112') || title.toLowerCase().contains('emergency')) emoji = '🆘';

    return GestureDetector(
      onTap: () {
        DirectCallDialog.show(
          context,
          name: title == '112' ? 'Numéro d\'urgence européen (112)' : 'Service $title ($phone)',
          phone: phone,
          emoji: emoji,
        );
      },
      child: Container(
        width: 72,
        height: 74,
        decoration: BoxDecoration(
          color: color,
          borderRadius: BorderRadius.circular(16),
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
            Icon(icon, color: Colors.white, size: 28),
            const SizedBox(height: 5),
            Text(
              title,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 11,
                fontWeight: FontWeight.w700,
                letterSpacing: 0.2,
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
            Text(
              phone,
              style: const TextStyle(
                color: Colors.white70,
                fontSize: 10,
                fontWeight: FontWeight.w500,
              ),
            ),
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