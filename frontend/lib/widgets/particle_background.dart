import 'dart:math';
import 'package:flutter/material.dart';

class ParticleBackground extends StatefulWidget {
  final Widget child;
  const ParticleBackground({super.key, required this.child});

  @override
  State<ParticleBackground> createState() => _ParticleBackgroundState();
}

class _ParticleBackgroundState extends State<ParticleBackground> with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  final List<Particle> _particles = [];
  final Random _random = Random();
  bool _initialized = false;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(vsync: this, duration: const Duration(seconds: 10))
      ..addListener(() {
        _updateParticles();
        setState(() {});
      })
      ..repeat();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_initialized) {
      final size = MediaQuery.of(context).size;
      _initParticles(size);
      _initialized = true;
    }
  }

  void _initParticles(Size size) {
    final count = (size.width * size.height) / 12000;
    _particles.clear();
    for (int i = 0; i < count; i++) {
      _particles.add(Particle.create(_random, size.width, size.height));
    }
  }

  void _updateParticles() {
    final size = MediaQuery.of(context).size;
    for (var p in _particles) {
      p.update(size.width, size.height);
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        Positioned.fill(
          child: Container(
            color: const Color(0xFF0f172a), // Dark background like the original
          ),
        ),
        Positioned.fill(
          child: CustomPaint(
            painter: ParticlePainter(_particles),
          ),
        ),
        widget.child,
      ],
    );
  }
}

class Particle {
  double x, y;
  double baseSize, size;
  double speedX, speedY;
  double baseOpacity, opacity;
  double hue;
  double pulse, pulseSpeed;

  Particle({
    required this.x, required this.y,
    required this.baseSize, required this.size,
    required this.speedX, required this.speedY,
    required this.baseOpacity, required this.opacity,
    required this.hue,
    required this.pulse, required this.pulseSpeed,
  });

  factory Particle.create(Random rnd, double width, double height) {
    final s = rnd.nextDouble() * 3 + 0.5;
    return Particle(
      x: rnd.nextDouble() * width,
      y: rnd.nextDouble() * height,
      baseSize: s,
      size: s,
      speedX: (rnd.nextDouble() - 0.5) * 1.5,
      speedY: (rnd.nextDouble() - 0.5) * 1.5,
      baseOpacity: rnd.nextDouble() * 0.4 + 0.1,
      opacity: 0,
      hue: rnd.nextDouble() * 40 + 200,
      pulse: rnd.nextDouble() * pi * 2,
      pulseSpeed: rnd.nextDouble() * 0.05 + 0.01,
    );
  }

  void update(double width, double height) {
    x += speedX;
    y += speedY;

    if (x < -10) x = width + 10;
    if (x > width + 10) x = -10;
    if (y < -10) y = height + 10;
    if (y > height + 10) y = -10;

    pulse += pulseSpeed;
    final pulseFactor = sin(pulse) * 0.3 + 1;
    size = baseSize * pulseFactor;
    opacity = baseOpacity * (0.7 + sin(pulse) * 0.3);
  }
}

class ParticlePainter extends CustomPainter {
  final List<Particle> particles;
  ParticlePainter(this.particles);

  @override
  void paint(Canvas canvas, Size size) {
    final maxDist = 100.0;
    
    // Draw lines
    final linePaint = Paint()..strokeWidth = 0.5;
    for (int i = 0; i < particles.length; i++) {
      for (int j = i + 1; j < particles.length; j++) {
        final p1 = particles[i];
        final p2 = particles[j];
        final dx = p1.x - p2.x;
        final dy = p1.y - p2.y;
        final dist = sqrt(dx * dx + dy * dy);
        
        if (dist < maxDist) {
          final alpha = ((1 - dist / maxDist) * 0.08 * 255).toInt();
          linePaint.color = Color.fromARGB(alpha, 100, 150, 220);
          canvas.drawLine(Offset(p1.x, p1.y), Offset(p2.x, p2.y), linePaint);
        }
      }
    }

    // Draw particles
    for (final p in particles) {
      final hsl = HSLColor.fromAHSL(p.opacity.clamp(0.0, 1.0), p.hue, 0.7, 0.7);
      final paint = Paint()
        ..color = hsl.toColor()
        ..style = PaintingStyle.fill;
        
      canvas.drawCircle(Offset(p.x, p.y), p.size, paint);

      if (p.baseSize > 1.5) {
        final glowPaint = Paint()
          ..shader = RadialGradient(
            colors: [
              hsl.toColor().withOpacity((p.opacity * 0.3).clamp(0.0, 1.0)),
              hsl.toColor().withOpacity(0),
            ],
          ).createShader(Rect.fromCircle(center: Offset(p.x, p.y), radius: p.size * 2.5));
        canvas.drawCircle(Offset(p.x, p.y), p.size * 2.5, glowPaint);
      }
    }
  }

  @override
  bool shouldRepaint(covariant ParticlePainter oldDelegate) => true;
}
