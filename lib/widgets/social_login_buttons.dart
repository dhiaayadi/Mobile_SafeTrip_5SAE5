import 'package:flutter/material.dart';

class SocialLoginButtons extends StatelessWidget {
  final VoidCallback onGoogleTap;
  final VoidCallback onAppleTap;
  final VoidCallback onFacebookTap;

  const SocialLoginButtons({
    Key? key,
    required this.onGoogleTap,
    required this.onAppleTap,
    required this.onFacebookTap,
  }) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        _buildBtn(Colors.white, onGoogleTap, _googleIcon()),
        const SizedBox(width: 20),
        _buildBtn(Colors.black, onAppleTap, const Icon(Icons.apple, color: Colors.white, size: 30)),
        const SizedBox(width: 20),
        _buildBtn(const Color(0xFF1877F2), onFacebookTap, const Icon(Icons.facebook, color: Colors.white, size: 30)),
      ],
    );
  }

  Widget _buildBtn(Color color, VoidCallback onTap, Widget icon) {
    return Material(
      color: color,
      shape: const CircleBorder(),
      elevation: 2,
      child: InkWell(
        onTap: onTap,
        customBorder: const CircleBorder(),
        child: Container(width: 60, height: 60, alignment: Alignment.center, child: icon),
      ),
    );
  }

  Widget _googleIcon() => const Text('G',
      style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: Color(0xFF4285F4)));
}
