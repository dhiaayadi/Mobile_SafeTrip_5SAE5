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
    // 1. Trigger glow at 1.8s
    Future.delayed(const Duration(milliseconds: 1800), () {
      if (mounted) setState(() => _animateGlow = true);
    });

    // 2. Check auth during splash
    final authResult = await ApiService.checkAuth();

    // 3. Wait until 3.5s total splash time, then fade out
    Future.delayed(const Duration(milliseconds: 3000), () {
      if (mounted) setState(() => _opacity = 0.0);
    });

    Future.delayed(const Duration(milliseconds: 3500), () {
      if (mounted) {
        if (authResult['authenticated'] == true) {
          Navigator.of(context).pushReplacementNamed('/dashboard');
        } else {
          Navigator.of(context).pushReplacementNamed('/login');
        }
      }
    });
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
              ],
            ),
          ),
        ),
      ),
    );
  }
}
