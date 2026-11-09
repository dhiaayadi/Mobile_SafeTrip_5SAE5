import 'package:flutter/material.dart';

/// A reusable background widget that overlays a semi-transparent travel-themed
/// image behind the screen content, giving a premium professional look.
///
/// Usage:
///   SafeTripBackground(child: YourScreenContent())
///
/// The background image is loaded from assets and rendered at low opacity
/// so text and UI elements remain highly readable.
class SafeTripBackground extends StatelessWidget {
  final Widget child;
  final Color? backgroundColor;
  final double imageOpacity;
  final bool useGradientOverlay;

  const SafeTripBackground({
    super.key,
    required this.child,
    this.backgroundColor,
    this.imageOpacity = 0.12,
    this.useGradientOverlay = true,
  });

  @override
  Widget build(BuildContext context) {
    final bgColor = backgroundColor ?? const Color(0xFFF8FAFC);

    return Stack(
      children: [
        // 1. Solid background color — base layer
        Positioned.fill(
          child: ColoredBox(color: bgColor),
        ),
        // 2. Background image layer — rendered ON TOP of color, semi-transparent
        Positioned.fill(
          child: Opacity(
            opacity: imageOpacity,
            child: Image.asset(
              'assets/images/safetrip_bg.jpg',
              fit: BoxFit.cover,
              width: double.infinity,
              height: double.infinity,
              alignment: Alignment.center,
              errorBuilder: (context, error, stackTrace) {
                debugPrint('SafeTripBackground: ERROR loading image: $error');
                // Show a subtle gradient fallback instead of nothing
                return Container(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                      colors: [
                        const Color(0xFF1E60F8).withValues(alpha: 0.05),
                        const Color(0xFF7C3AED).withValues(alpha: 0.03),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
        ),
        // 3. Optional soft gradient overlay for readability
        if (useGradientOverlay)
          Positioned.fill(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    bgColor.withValues(alpha: 0.3),
                    bgColor.withValues(alpha: 0.0),
                    bgColor.withValues(alpha: 0.4),
                  ],
                  stops: const [0.0, 0.4, 1.0],
                ),
              ),
            ),
          ),
        // 4. Screen content on top of everything
        Positioned.fill(
          child: child,
        ),
      ],
    );
  }
}

/// A dark variant for screens with dark backgrounds (e.g., splash).
class SafeTripDarkBackground extends StatelessWidget {
  final Widget child;
  final double imageOpacity;

  const SafeTripDarkBackground({
    super.key,
    required this.child,
    this.imageOpacity = 0.14,
  });

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        // Dark base
        const Positioned.fill(
          child: ColoredBox(color: Color(0xFF0F172A)),
        ),
        // Image with color tint
        Positioned.fill(
          child: Opacity(
            opacity: imageOpacity,
            child: Image.asset(
              'assets/images/safetrip_bg.jpg',
              fit: BoxFit.cover,
              color: const Color(0xFF1E60F8),
              colorBlendMode: BlendMode.overlay,
              errorBuilder: (context, error, stackTrace) {
                debugPrint('SafeTripDarkBackground: ERROR loading image: $error');
                return const SizedBox.shrink();
              },
            ),
          ),
        ),
        // Gradient overlay
        Positioned.fill(
          child: DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [
                  const Color(0xFF0F172A).withValues(alpha: 0.7),
                  const Color(0xFF1E293B).withValues(alpha: 0.5),
                ],
              ),
            ),
          ),
        ),
        // Content
        Positioned.fill(
          child: child,
        ),
      ],
    );
  }
}
