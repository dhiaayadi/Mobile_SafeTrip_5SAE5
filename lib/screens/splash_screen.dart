import 'dart:async';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../theme/app_colors.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  late Animation<double> _strokeAnimation;
  late Animation<double> _fadeAnimation;
  late Animation<double> _glowAnimation;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2500),
    );

    _strokeAnimation = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(
        parent: _controller,
        curve: const Interval(0.0, 0.6, curve: Curves.easeInOutCubic),
      ),
    );

    _glowAnimation = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(
        parent: _controller,
        curve: const Interval(0.4, 0.8, curve: Curves.easeInOut),
      ),
    );

    _fadeAnimation = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(
        parent: _controller,
        curve: const Interval(0.6, 1.0, curve: Curves.easeIn),
      ),
    );

    _controller.forward();

    Timer(const Duration(milliseconds: 3500), () {
      if (mounted) {
        context.go('/login');
      }
    });
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.navyDark,
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            AnimatedBuilder(
              animation: _controller,
              builder: (context, child) {
                return Container(
                  width: 120,
                  height: 120,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    boxShadow: [
                      BoxShadow(
                        color: AppColors.cyan.withOpacity(_glowAnimation.value * 0.4),
                        blurRadius: 30 * _glowAnimation.value,
                        spreadRadius: 10 * _glowAnimation.value,
                      ),
                    ],
                  ),
                  child: CustomPaint(
                    painter: ShieldLocationPainter(_strokeAnimation.value),
                  ),
                );
              },
            ),
            const SizedBox(height: 30),
            FadeTransition(
              opacity: _fadeAnimation,
              child: const Text(
                'SafeTrip',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 36,
                  fontWeight: FontWeight.bold,
                  letterSpacing: 2,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class ShieldLocationPainter extends CustomPainter {
  final double progress;

  ShieldLocationPainter(this.progress);

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..shader = const LinearGradient(
        colors: [AppColors.navy, AppColors.cyan],
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
      ).createShader(Rect.fromLTWH(0, 0, size.width, size.height))
      ..style = PaintingStyle.stroke
      ..strokeWidth = 4.0
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;

    final path = Path();
    path.moveTo(size.width * 0.5, size.height * 0.1);
    path.lineTo(size.width * 0.9, size.height * 0.25);
    path.lineTo(size.width * 0.9, size.height * 0.55);
    path.quadraticBezierTo(
      size.width * 0.9, size.height * 0.85,
      size.width * 0.5, size.height * 0.95,
    );
    path.quadraticBezierTo(
      size.width * 0.1, size.height * 0.85,
      size.width * 0.1, size.height * 0.55,
    );
    path.lineTo(size.width * 0.1, size.height * 0.25);
    path.close();

    final pinPath = Path();
    pinPath.moveTo(size.width * 0.5, size.height * 0.7);
    pinPath.quadraticBezierTo(
      size.width * 0.35, size.height * 0.5,
      size.width * 0.35, size.height * 0.4,
    );
    pinPath.arcToPoint(
      Offset(size.width * 0.65, size.height * 0.4),
      radius: Radius.circular(size.width * 0.15),
    );
    pinPath.quadraticBezierTo(
      size.width * 0.65, size.height * 0.5,
      size.width * 0.5, size.height * 0.7,
    );
    
    pinPath.addOval(Rect.fromCircle(
      center: Offset(size.width * 0.5, size.height * 0.4),
      radius: size.width * 0.05,
    ));

    final combinedPath = Path()..addPath(path, Offset.zero)..addPath(pinPath, Offset.zero);

    final metrics = combinedPath.computeMetrics();
    final extractPath = Path();
    
    for (var metric in metrics) {
      extractPath.addPath(
        metric.extractPath(0.0, metric.length * progress),
        Offset.zero,
      );
    }

    canvas.drawPath(extractPath, paint);
  }

  @override
  bool shouldRepaint(covariant ShieldLocationPainter oldDelegate) {
    return oldDelegate.progress != progress;
  }
}
