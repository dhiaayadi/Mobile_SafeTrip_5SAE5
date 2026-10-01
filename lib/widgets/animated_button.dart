import 'package:flutter/material.dart';

class AnimatedButton extends StatefulWidget {
  final String label;
  final VoidCallback? onPressed;
  final bool isLoading;
  final bool isSuccess;
  final double width;

  const AnimatedButton({
    Key? key,
    required this.label,
    required this.onPressed,
    this.isLoading = false,
    this.isSuccess = false,
    this.width = double.infinity,
  }) : super(key: key);

  @override
  State<AnimatedButton> createState() => _AnimatedButtonState();
}

class _AnimatedButtonState extends State<AnimatedButton> with SingleTickerProviderStateMixin {
  late AnimationController _shimmerController;

  @override
  void initState() {
    super.initState();
    _shimmerController = AnimationController(vsync: this, duration: const Duration(seconds: 2))..repeat();
  }

  @override
  void dispose() { _shimmerController.dispose(); super.dispose(); }

  @override
  Widget build(BuildContext context) {
    return AnimatedContainer(
      duration: const Duration(milliseconds: 300),
      width: widget.isSuccess ? 60 : widget.width,
      height: 56,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(30),
        gradient: widget.isSuccess ? null : const LinearGradient(
          colors: [Color(0xFF1A2A5E), Color(0xFF2C7BB6)],
        ),
        color: widget.isSuccess ? const Color(0xFF22C55E) : null,
        boxShadow: [
          BoxShadow(color: const Color(0xFF1A2A5E).withOpacity(0.3), blurRadius: 12, offset: const Offset(0, 4)),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: (widget.isLoading || widget.isSuccess) ? null : widget.onPressed,
          borderRadius: BorderRadius.circular(30),
          child: Center(
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 300),
              child: widget.isSuccess
                  ? const Icon(Icons.check, color: Colors.white, size: 30, key: ValueKey('success'))
                  : widget.isLoading
                      ? const SizedBox(width: 28, height: 28, key: ValueKey('loading'),
                          child: CircularProgressIndicator(color: Colors.white, strokeWidth: 3))
                      : Text(widget.label, key: const ValueKey('label'),
                          style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.bold)),
            ),
          ),
        ),
      ),
    );
  }
}
