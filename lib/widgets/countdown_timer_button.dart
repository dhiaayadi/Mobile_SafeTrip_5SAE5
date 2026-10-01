import 'dart:async';
import 'package:flutter/material.dart';

class CountdownTimerButton extends StatefulWidget {
  final VoidCallback onPressed;
  const CountdownTimerButton({Key? key, required this.onPressed}) : super(key: key);

  @override
  State<CountdownTimerButton> createState() => _CountdownTimerButtonState();
}

class _CountdownTimerButtonState extends State<CountdownTimerButton> {
  int _secondsRemaining = 60;
  Timer? _timer;
  bool _isActive = false;

  @override
  void initState() { super.initState(); _startTimer(); }

  void _startTimer() {
    setState(() { _isActive = false; _secondsRemaining = 60; });
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (_secondsRemaining > 0) {
        setState(() { _secondsRemaining--; });
      } else {
        _timer?.cancel();
        if (mounted) setState(() { _isActive = true; });
      }
    });
  }

  @override
  void dispose() { _timer?.cancel(); super.dispose(); }

  @override
  Widget build(BuildContext context) {
    return TextButton(
      onPressed: _isActive ? () { widget.onPressed(); _startTimer(); } : null,
      child: Text(
        _isActive ? 'Renvoyer le code' : 'Renvoyer dans ${_secondsRemaining}s',
        style: TextStyle(fontWeight: FontWeight.w600, color: _isActive ? const Color(0xFF2C7BB6) : Colors.grey),
      ),
    );
  }
}
