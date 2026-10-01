import 'dart:math';
import 'package:flutter/material.dart';

class ParticleBackground extends StatefulWidget {
  final Widget child;
  const ParticleBackground({Key? key, required this.child}) : super(key: key);

  @override
  State<ParticleBackground> createState() => _ParticleBackgroundState();
}

class _ParticleBackgroundState extends State<ParticleBackground> with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  final List<Particle> particles = [];
  final Random random = Random();

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(vsync: this, duration: const Duration(seconds: 10))
      ..addListener(() { setState(() { for (var p in particles) { p.update(); } }); })
      ..repeat();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (particles.isEmpty) {
      final size = MediaQuery.of(context).size;
      for (int i = 0; i < 60; i++) {
        particles.add(Particle(
          x: random.nextDouble() * size.width,
          y: random.nextDouble() * size.height,
          vx: (random.nextDouble() - 0.5) * 1.5,
          vy: (random.nextDouble() - 0.5) * 1.5,
          radius: random.nextDouble() * 3 + 2,
          color: [const Color(0xFF22D3EE), const Color(0xFF2C7BB6)][random.nextInt(2)]
              .withOpacity(random.nextDouble() * 0.5 + 0.3),
          screenSize: size,
        ));
      }
    }
  }

  @override
  void dispose() { _controller.dispose(); super.dispose(); }

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        Container(color: const Color(0xFFE8EAF0)),
        RepaintBoundary(
          child: CustomPaint(painter: ParticlePainter(particles), size: Size.infinite),
        ),
        widget.child,
      ],
    );
  }
}

class Particle {
  double x, y, vx, vy, radius;
  Color color;
  Size screenSize;

  Particle({required this.x, required this.y, required this.vx, required this.vy,
    required this.radius, required this.color, required this.screenSize});

  void update() {
    x += vx; y += vy;
    if (x <= 0 || x >= screenSize.width) { vx = -vx; x = x.clamp(0.0, screenSize.width); }
    if (y <= 0 || y >= screenSize.height) { vy = -vy; y = y.clamp(0.0, screenSize.height); }
  }
}

class ParticlePainter extends CustomPainter {
  final List<Particle> particles;
  ParticlePainter(this.particles);

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint();
    for (int i = 0; i < particles.length; i++) {
      for (int j = i + 1; j < particles.length; j++) {
        final dx = particles[i].x - particles[j].x;
        final dy = particles[i].y - particles[j].y;
        final dist = sqrt(dx * dx + dy * dy);
        if (dist < 100) {
          paint.color = const Color(0xFF22D3EE).withOpacity(0.3 * (1.0 - (dist / 100)));
          paint.strokeWidth = 1.0;
          canvas.drawLine(Offset(particles[i].x, particles[i].y), Offset(particles[j].x, particles[j].y), paint);
        }
      }
    }
    for (var p in particles) {
      paint.color = p.color;
      paint.style = PaintingStyle.fill;
      canvas.drawCircle(Offset(p.x, p.y), p.radius, paint);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => true;
}
