import 'package:flutter/material.dart';
import 'package:pinput/pinput.dart';

class OtpInput extends StatelessWidget {
  final void Function(String) onCompleted;
  const OtpInput({Key? key, required this.onCompleted}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final defaultPinTheme = PinTheme(
      width: 50, height: 60,
      textStyle: const TextStyle(fontSize: 24, color: Color(0xFF1A2A5E), fontWeight: FontWeight.w600),
      decoration: BoxDecoration(
        color: const Color(0xFFEEF0F5),
        border: Border.all(color: const Color(0xFF1A2A5E).withOpacity(0.3)),
        borderRadius: BorderRadius.circular(12),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 4, offset: const Offset(0, 2))],
      ),
    );

    final focusedPinTheme = defaultPinTheme.copyDecorationWith(
      border: Border.all(color: const Color(0xFF22D3EE), width: 2),
      borderRadius: BorderRadius.circular(12),
    );

    return Pinput(
      length: 6,
      defaultPinTheme: defaultPinTheme,
      focusedPinTheme: focusedPinTheme,
      submittedPinTheme: defaultPinTheme,
      onCompleted: onCompleted,
      showCursor: true,
      autofocus: true,
    );
  }
}
