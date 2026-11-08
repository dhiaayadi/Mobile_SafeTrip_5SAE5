import 'package:url_launcher/url_launcher.dart';
import 'dart:async';
import 'package:flutter/material.dart';

class DirectCallDialog extends StatefulWidget {
  final String name;
  final String phone;
  final String? emoji;

  const DirectCallDialog({
    super.key,
    required this.name,
    required this.phone,
    this.emoji,
  });

  static Future<void> show(BuildContext context, {
    required String name,
    required String phone,
    String? emoji,
  }) {
    return showDialog(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => DirectCallDialog(
        name: name,
        phone: phone,
        emoji: emoji,
      ),
    );
  }

  @override
  State<DirectCallDialog> createState() => _DirectCallDialogState();
}

class _DirectCallDialogState extends State<DirectCallDialog> with SingleTickerProviderStateMixin {
  late AnimationController _pulseController;
  late Animation<double> _pulseAnimation;
  Timer? _callTimer;
  int _seconds = 0;
  bool _isConnected = false;
  bool _isMuted = false;
  bool _isSpeaker = false;

  @override
  void initState() {
    super.initState();
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    )..repeat(reverse: true);

    _pulseAnimation = Tween<double>(begin: 1.0, end: 1.15).animate(
      CurvedAnimation(parent: _pulseController, curve: Curves.easeInOut),
    );

    // Simulate connecting after 1.5 seconds
    Future.delayed(const Duration(milliseconds: 1500), () {
      if (!mounted) return;
      setState(() => _isConnected = true);
      _callTimer = Timer.periodic(const Duration(seconds: 1), (_) {
        if (!mounted) return;
        setState(() => _seconds++);
      });
    });
  }

  @override
  void dispose() {
    _callTimer?.cancel();
    _pulseController.dispose();
    super.dispose();
  }

    Future<void> _launchNativePhone() async {
    try {
      final clean = widget.phone.replaceAll(RegExp(r'[^0-9+]'), '');
      if (clean.isNotEmpty) {
        final uri = Uri.parse('tel:' + clean);
        if (await canLaunchUrl(uri)) {
          await launchUrl(uri);
        }
      }
    } catch (_) {}
  }

String _formatCallDuration(int secs) {
    final m = (secs ~/ 60).toString().padLeft(2, '0');
    final s = (secs % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }

  @override
  Widget build(BuildContext context) {
    final avatar = widget.emoji ?? '📞';

    return Dialog(
      backgroundColor: const Color(0xFF0A0F24),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
      child: Container(
        width: 320,
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 28),
        decoration: BoxDecoration(
          color: const Color(0xFF0F172A),
          borderRadius: BorderRadius.circular(28),
          border: Border.all(color: Colors.white12),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.6),
              blurRadius: 30,
              offset: const Offset(0, 10),
            ),
          ],
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // Status bar label
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: _isConnected ? const Color(0xFF22C55E).withOpacity(0.15) : const Color(0xFF2563EB).withOpacity(0.15),
                borderRadius: BorderRadius.circular(20),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 7,
                    height: 7,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: _isConnected ? const Color(0xFF22C55E) : const Color(0xFF3B82F6),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Text(
                    _isConnected ? 'En communication (${_formatCallDuration(_seconds)})' : 'Numérotation en cours...',
                    style: TextStyle(
                      color: _isConnected ? const Color(0xFF22C55E) : const Color(0xFF60A5FA),
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 24),

            // Pulsing Avatar
            ScaleTransition(
              scale: _isConnected ? const AlwaysStoppedAnimation(1.0) : _pulseAnimation,
              child: Container(
                width: 80,
                height: 80,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: const Color(0xFF1E293B),
                  border: Border.all(
                    color: _isConnected ? const Color(0xFF22C55E) : const Color(0xFF3B82F6),
                    width: 2.5,
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: (_isConnected ? const Color(0xFF22C55E) : const Color(0xFF3B82F6)).withOpacity(0.3),
                      blurRadius: 18,
                      spreadRadius: 2,
                    ),
                  ],
                ),
                child: Center(
                  child: Text(avatar, style: const TextStyle(fontSize: 36)),
                ),
              ),
            ),

            const SizedBox(height: 18),

            // Name
            Text(
              widget.name,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 20,
                fontWeight: FontWeight.bold,
                letterSpacing: 0.3,
              ),
              textAlign: TextAlign.center,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
            const SizedBox(height: 4),

            // Phone
            Text(
              widget.phone,
              style: TextStyle(
                color: Colors.white.withOpacity(0.6),
                fontSize: 14,
                letterSpacing: 0.8,
              ),
            ),

            const SizedBox(height: 28),

            // Call controls (Mute, Speaker, Keypad)
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                _buildControlButton(
                  icon: _isMuted ? Icons.mic_off_rounded : Icons.mic_rounded,
                  label: _isMuted ? 'Muet' : 'Micro',
                  isActive: _isMuted,
                  onTap: () => setState(() => _isMuted = !_isMuted),
                ),
                _buildControlButton(
                  icon: _isSpeaker ? Icons.volume_up_rounded : Icons.volume_down_rounded,
                  label: 'HP',
                  isActive: _isSpeaker,
                  onTap: () => setState(() => _isSpeaker = !_isSpeaker),
                ),
                _buildControlButton(
                  icon: Icons.phone_forwarded_rounded,
                  label: 'Appel SIM',
                  isActive: true,
                  onTap: _launchNativePhone,
                ),
              ],
            ),

            const SizedBox(height: 28),

            // Red Hangup button
            GestureDetector(
              onTap: () {
                Navigator.of(context).pop();
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Appel terminé.'),
                    duration: Duration(seconds: 1),
                    behavior: SnackBarBehavior.floating,
                  ),
                );
              },
              child: Container(
                width: 64,
                height: 64,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: const Color(0xFFEF4444),
                  boxShadow: [
                    BoxShadow(
                      color: const Color(0xFFEF4444).withOpacity(0.4),
                      blurRadius: 14,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: const Icon(Icons.call_end_rounded, color: Colors.white, size: 30),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildControlButton({
    required IconData icon,
    required String label,
    required bool isActive,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Column(
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: isActive ? Colors.white : const Color(0xFF1E293B),
              border: Border.all(color: Colors.white24),
            ),
            child: Icon(
              icon,
              color: isActive ? Colors.black : Colors.white70,
              size: 20,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            label,
            style: TextStyle(color: Colors.white.withOpacity(0.55), fontSize: 11),
          ),
        ],
      ),
    );
  }
}
