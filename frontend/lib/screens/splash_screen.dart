import 'package:flutter/material.dart';
import '../widgets/logo_widget.dart';
import '../widgets/particle_background.dart';
import '../api_service.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  bool _animateGlow = false;
  double _opacity = 1.0;

  @override
  void initState() {
    super.initState();
    _startSplashSequence();
  }

  void _startSplashSequence() async {
    // Glow animation at 1.8s (always fires, independent of auth)
    Future.delayed(const Duration(milliseconds: 1800), () {
      if (mounted) setState(() => _animateGlow = true);
    });

    // Run auth check AND minimum splash duration in parallel.
    // Navigation waits for BOTH to complete (whichever takes longer).
    Map<String, dynamic> authResult;
    try {
      final results = await Future.wait([
        ApiService.checkAuth(),
        Future.delayed(const Duration(milliseconds: 3000)),
      ]);
      authResult = results[0] as Map<String, dynamic>;
    } catch (_) {
      // Any unexpected error → send to Login, never block on splash.
      await Future.delayed(const Duration(milliseconds: 3000));
      authResult = {'authenticated': false};
    }

    // Fade out then navigate
    if (mounted) setState(() => _opacity = 0.0);
    await Future.delayed(const Duration(milliseconds: 500));

    if (mounted) {
      if (authResult['authenticated'] == true) {
        Navigator.of(context).pushReplacementNamed('/dashboard');
      } else {
        Navigator.of(context).pushReplacementNamed('/login');
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: ParticleBackground(
        child: AnimatedOpacity(
          opacity: _opacity,
          duration: const Duration(milliseconds: 500),
          child: Center(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                SafeTripLogo(size: 150, animateGlow: _animateGlow),
                const SizedBox(height: 24),
                const Text(
                  'SafeTrip',
                  style: TextStyle(
                    fontSize: 40,
                    fontWeight: FontWeight.w800,
                    color: Colors.white,
                    letterSpacing: 2,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  'Voyagez en toute sécurité',
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w400,
                    color: Colors.white.withOpacity(0.6),
                    letterSpacing: 1.5,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
