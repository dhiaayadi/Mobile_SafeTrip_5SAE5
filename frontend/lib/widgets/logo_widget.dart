import 'package:flutter/material.dart';

class SafeTripLogo extends StatelessWidget {
  final double size;
  final bool animateGlow;

  const SafeTripLogo({super.key, this.size = 100, this.animateGlow = false});

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: size,
      height: size * 1.2,
      child: CustomPaint(
        painter: _LogoPainter(animateGlow: animateGlow),
      ),
    );
  }
}

class _LogoPainter extends CustomPainter {
  final bool animateGlow;
  _LogoPainter({required this.animateGlow});

  @override
  void paint(Canvas canvas, Size size) {
    final scale = size.width / 200;
    canvas.save();
    canvas.scale(scale, scale); // Scale from the original 200x240 viewBox

    // Shield Gradient
    final shieldRect = const Rect.fromLTWH(15, 10, 170, 185);
    final shieldGradient = const LinearGradient(
      begin: Alignment.bottomCenter,
      end: Alignment.topCenter,
      colors: [Color(0xFF1a2a5e), Color(0xFF22d3ee)],
    ).createShader(shieldRect);

    // Shield Path
    final shieldPath = Path()
      ..moveTo(100, 10)
      ..lineTo(180, 50)
      ..cubicTo(180, 50, 185, 140, 100, 195)
      ..cubicTo(15, 140, 20, 50, 20, 50)
      ..close();

    canvas.drawPath(
      shieldPath,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 6
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round
        ..shader = shieldGradient,
    );

    // Inner Shield Glow
    final shieldInnerPath = Path()
      ..moveTo(100, 25)
      ..lineTo(168, 58)
      ..cubicTo(168, 58, 172, 135, 100, 183)
      ..cubicTo(28, 135, 32, 58, 32, 58)
      ..close();

    canvas.drawPath(
      shieldInnerPath,
      Paint()
        ..style = PaintingStyle.fill
        ..color = const Color(0xFF22d3ee).withOpacity(0.05),
    );

    // Pin Gradient
    final pinRect = const Rect.fromLTWH(62, 82, 76, 93);
    final pinGradient = const LinearGradient(
      begin: Alignment.topLeft,
      end: Alignment.bottomRight,
      colors: [Color(0xFF1a2a5e), Color(0xFF1e5a94)],
    ).createShader(pinRect);

    // Pin Path
    final pinPath = Path()
      ..moveTo(100, 82)
      ..cubicTo(75, 82, 62, 100, 62, 115)
      ..cubicTo(62, 135, 100, 175, 100, 175)
      ..cubicTo(100, 175, 138, 135, 138, 115)
      ..cubicTo(138, 100, 125, 82, 100, 82)
      ..close();

    canvas.drawPath(
      pinPath,
      Paint()
        ..style = PaintingStyle.fill
        ..shader = pinGradient,
    );

    // Circle Gradient
    final circleRect = const Rect.fromLTWH(78, 90, 44, 44);
    final circleGradient = const LinearGradient(
      begin: Alignment.topLeft,
      end: Alignment.bottomRight,
      colors: [Color(0xFF2c7bb6), Color(0xFF22d3ee)],
    ).createShader(circleRect);

    if (animateGlow) {
      canvas.drawCircle(
        const Offset(100, 112),
        24,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 10
          ..color = const Color(0xFF22d3ee).withOpacity(0.4)
          ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 8),
      );
    }

    // Outer Circle
    canvas.drawCircle(
      const Offset(100, 112),
      22,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 7
        ..shader = circleGradient,
    );

    // Inner Circle
    canvas.drawCircle(
      const Offset(100, 112),
      8,
      Paint()
        ..style = PaintingStyle.fill
        ..shader = circleGradient
        ..color = Colors.white.withOpacity(0.6),
    );

    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _LogoPainter oldDelegate) {
    return oldDelegate.animateGlow != animateGlow;
  }
}
