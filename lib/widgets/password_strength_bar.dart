import 'package:flutter/material.dart';

class PasswordStrengthBar extends StatelessWidget {
  final String password;
  const PasswordStrengthBar({Key? key, required this.password}) : super(key: key);

  int _calculateStrength() {
    int score = 0;
    if (password.length >= 8) score++;
    if (password.contains(RegExp(r'[A-Z]')) && password.contains(RegExp(r'[a-z]'))) score++;
    if (password.contains(RegExp(r'[0-9]'))) score++;
    if (password.contains(RegExp(r'[!@#\$%\^&\*(),.?":{}|<>]'))) score++;
    return score;
  }

  Color _getColor(int score) {
    switch (score) {
      case 1: return const Color(0xFFEF4444);
      case 2: return const Color(0xFFF59E0B);
      case 3: return const Color(0xFF3B82F6);
      case 4: return const Color(0xFF22C55E);
      default: return const Color(0xFFE8EAF0);
    }
  }

  String _getLabel(int score) {
    switch (score) {
      case 1: return 'Faible';
      case 2: return 'Moyen';
      case 3: return 'Bon';
      case 4: return 'Fort';
      default: return '';
    }
  }

  @override
  Widget build(BuildContext context) {
    final score = _calculateStrength();
    final color = _getColor(score);
    final label = _getLabel(score);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: List.generate(4, (index) => Expanded(
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 300),
              margin: const EdgeInsets.symmetric(horizontal: 2),
              height: 4,
              decoration: BoxDecoration(
                color: index < score ? color : const Color(0xFFE8EAF0),
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          )),
        ),
        if (score > 0)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Text(label, style: TextStyle(color: color, fontSize: 12, fontWeight: FontWeight.bold)),
          ),
      ],
    );
  }
}
