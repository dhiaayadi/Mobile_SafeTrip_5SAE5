import 'dart:math';
import 'package:flutter/material.dart';

class FloatingTextField extends StatefulWidget {
  final String label;
  final TextEditingController controller;
  final bool obscureText;
  final TextInputType keyboardType;
  final String? Function(String?)? validator;
  final String? errorText;
  final ValueChanged<String>? onChanged;
  final IconData? prefixIcon;

  const FloatingTextField({
    Key? key,
    required this.label,
    required this.controller,
    this.obscureText = false,
    this.keyboardType = TextInputType.text,
    this.validator,
    this.errorText,
    this.onChanged,
    this.prefixIcon,
  }) : super(key: key);

  @override
  State<FloatingTextField> createState() => _FloatingTextFieldState();
}

class _FloatingTextFieldState extends State<FloatingTextField> with TickerProviderStateMixin {
  late FocusNode _focusNode;
  bool _isObscured = true;
  late AnimationController _shakeController;
  late Animation<double> _shakeAnimation;

  @override
  void initState() {
    super.initState();
    _isObscured = widget.obscureText;
    _focusNode = FocusNode();
    _focusNode.addListener(() { setState(() {}); });

    _shakeController = AnimationController(vsync: this, duration: const Duration(milliseconds: 500));
    _shakeAnimation = Tween<double>(begin: 0, end: 10)
        .chain(CurveTween(curve: Curves.elasticIn))
        .animate(_shakeController);
  }

  @override
  void didUpdateWidget(covariant FloatingTextField oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.errorText != null && widget.errorText != oldWidget.errorText) {
      _shakeController.forward(from: 0);
    }
  }

  @override
  void dispose() {
    _focusNode.dispose();
    _shakeController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _shakeAnimation,
      builder: (context, child) {
        return Transform.translate(
          offset: Offset(widget.errorText != null ? sin(_shakeAnimation.value * pi * 4) * 5 : 0, 0),
          child: child,
        );
      },
      child: Container(
        margin: const EdgeInsets.symmetric(vertical: 8),
        child: TextFormField(
          controller: widget.controller,
          focusNode: _focusNode,
          obscureText: widget.obscureText ? _isObscured : false,
          keyboardType: widget.keyboardType,
          validator: widget.validator,
          onChanged: widget.onChanged,
          style: const TextStyle(color: Color(0xFF1A2A5E)),
          decoration: InputDecoration(
            labelText: widget.label,
            labelStyle: TextStyle(
              color: _focusNode.hasFocus ? const Color(0xFF22D3EE) : const Color(0xFF1A2A5E).withOpacity(0.6),
            ),
            prefixIcon: widget.prefixIcon != null
                ? Icon(widget.prefixIcon, color: const Color(0xFF1A2A5E).withOpacity(0.6))
                : null,
            suffixIcon: widget.obscureText
                ? IconButton(
                    icon: Icon(
                      _isObscured ? Icons.visibility_off : Icons.visibility,
                      color: const Color(0xFF1A2A5E).withOpacity(0.6),
                    ),
                    onPressed: () { setState(() { _isObscured = !_isObscured; }); },
                  )
                : null,
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: BorderSide(color: const Color(0xFF1A2A5E).withOpacity(0.2)),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: Color(0xFF22D3EE), width: 2),
            ),
            errorText: widget.errorText,
            errorStyle: const TextStyle(color: Color(0xFFEF4444)),
            filled: true,
            fillColor: const Color(0xFFEEF0F5),
          ),
        ),
      ),
    );
  }
}
