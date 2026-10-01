import 'package:flutter/material.dart';

class AppColors {
  static const Color navyDark = Color(0xFF1A2044);
  static const Color navy = Color(0xFF1A2A5E);
  static const Color navyMid = Color(0xFF1E3A6E);
  static const Color blue = Color(0xFF2C7BB6);
  static const Color cyan = Color(0xFF22D3EE);
  static const Color cyanLight = Color(0xFF67E8F9);

  static const Color bgPrimary = Color(0xFFE8EAF0);
  static const Color bgSecondary = Color(0xFFEEF0F5);
  static const Color cardBg = Colors.white;

  static const Color textPrimary = Color(0xFF1A2044);
  static const Color textSecondary = Color(0xFF6B7280);
  static const Color textPlaceholder = Color(0xFF9CA3AF);

  static const Color border = Color(0xFFD1D5DB);

  static const Color error = Color(0xFFEF4444);
  static const Color success = Color(0xFF22C55E);
  static const Color warning = Color(0xFFEAB308);

  static const LinearGradient primaryGradient = LinearGradient(
    colors: [navy, blue],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  static const LinearGradient accentGradient = LinearGradient(
    colors: [cyan, blue],
    begin: Alignment.centerLeft,
    end: Alignment.centerRight,
  );
}
