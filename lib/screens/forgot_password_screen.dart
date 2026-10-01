import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../widgets/floating_text_field.dart';
import '../widgets/animated_button.dart';
import '../widgets/otp_input.dart';
import '../widgets/countdown_timer_button.dart';
import '../widgets/password_strength_bar.dart';
import '../theme/app_colors.dart';
import '../services/api_service.dart';

class ForgotPasswordScreen extends ConsumerStatefulWidget {
  const ForgotPasswordScreen({super.key});

  @override
  ConsumerState<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends ConsumerState<ForgotPasswordScreen> with SingleTickerProviderStateMixin {
  final PageController _pageController = PageController();
  final _emailController = TextEditingController();
  final _newPasswordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();
  
  bool _isLoading = false;
  bool _obscurePassword = true;
  bool _obscureConfirm = true;
  
  late AnimationController _checkController;

  @override
  void initState() {
    super.initState();
    _checkController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 1),
    );
  }

  @override
  void dispose() {
    _pageController.dispose();
    _emailController.dispose();
    _newPasswordController.dispose();
    _confirmPasswordController.dispose();
    _checkController.dispose();
    super.dispose();
  }

  void _nextPage() {
    _pageController.nextPage(
      duration: const Duration(milliseconds: 300),
      curve: Curves.easeInOut,
    );
  }

  void _prevPage() {
    _pageController.previousPage(
      duration: const Duration(milliseconds: 300),
      curve: Curves.easeInOut,
    );
  }

  void _submitEmail() async {
    if (_emailController.text.isEmpty || !_emailController.text.contains('@')) return;
    setState(() => _isLoading = true);
    try {
      await ref.read(apiServiceProvider).forgotPassword(_emailController.text);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Code démo : 123456')),
        );
        _nextPage();
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  void _verifyOtp() {
    // Assuming OTP is validated
    _nextPage();
  }

  void _resetPassword() async {
    if (_newPasswordController.text != _confirmPasswordController.text) return;
    setState(() => _isLoading = true);
    try {
      await ref.read(apiServiceProvider).resetPassword(
        _emailController.text,
        '123456',
        _newPasswordController.text,
      );
      if (mounted) {
        _nextPage();
        _checkController.forward();
        Timer(const Duration(seconds: 2), () {
          if (mounted) context.go('/login');
        });
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bgPrimary,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back, color: AppColors.navy),
          onPressed: () {
            if (_pageController.page == 0) {
              context.pop();
            } else {
              _prevPage();
            }
          },
        ),
      ),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24.0),
          child: PageView(
            controller: _pageController,
            physics: const NeverScrollableScrollPhysics(),
            children: [
              _buildStep1(),
              _buildStep2(),
              _buildStep3(),
              _buildStep4(),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildStep1() {
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        const Icon(Icons.lock_reset, size: 80, color: AppColors.navy),
        const SizedBox(height: 24),
        const Text(
          'Mot de passe oublié',
          style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: AppColors.navy),
        ),
        const SizedBox(height: 8),
        const Text(
          'Entrez votre email pour recevoir un code',
          textAlign: TextAlign.center,
          style: TextStyle(color: Colors.grey),
        ),
        const SizedBox(height: 32),
        FloatingTextField(
          controller: _emailController,
          label: 'Email',
          keyboardType: TextInputType.emailAddress,
        ),
        const SizedBox(height: 24),
        AnimatedButton(
          label: 'Envoyer le code',
          isLoading: _isLoading,
          onPressed: _submitEmail,
        ),
        const SizedBox(height: 16),
        TextButton(
          onPressed: () => context.go('/login'),
          child: const Text('Retour à la connexion'),
        ),
      ],
    );
  }

  Widget _buildStep2() {
    final maskedEmail = _emailController.text.isNotEmpty 
        ? '${_emailController.text.substring(0, 3)}***@***.com' 
        : '';
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        const Text(
          'Vérification',
          style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: AppColors.navy),
        ),
        const SizedBox(height: 8),
        Text(
          'Code envoyé à $maskedEmail',
          textAlign: TextAlign.center,
          style: const TextStyle(color: Colors.grey),
        ),
        const SizedBox(height: 32),
        OtpInput(onCompleted: (val) {}),
        const SizedBox(height: 24),
        CountdownTimerButton(
          onPressed: () => ref.read(apiServiceProvider).forgotPassword(_emailController.text),
        ),
        const SizedBox(height: 16),
        AnimatedButton(
          label: 'Vérifier',
          onPressed: _verifyOtp,
        ),
      ],
    );
  }

  Widget _buildStep3() {
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        const Text(
          'Nouveau mot de passe',
          style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: AppColors.navy),
        ),
        const SizedBox(height: 32),
        FloatingTextField(
          controller: _newPasswordController,
          label: 'Nouveau mot de passe',
          obscureText: _obscurePassword,
          onChanged: (val) => setState(() {}),
        ),
        const SizedBox(height: 8),
        PasswordStrengthBar(password: _newPasswordController.text),
        const SizedBox(height: 16),
        FloatingTextField(
          controller: _confirmPasswordController,
          label: 'Confirmer le mot de passe',
          obscureText: _obscureConfirm,
        ),
        const SizedBox(height: 24),
        AnimatedButton(
          label: 'Réinitialiser',
          isLoading: _isLoading,
          onPressed: _resetPassword,
        ),
      ],
    );
  }

  Widget _buildStep4() {
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        AnimatedBuilder(
          animation: _checkController,
          builder: (context, child) {
            return CustomPaint(
              size: const Size(100, 100),
              painter: CheckmarkPainter(_checkController.value),
            );
          },
        ),
        const SizedBox(height: 24),
        const Text(
          'Mot de passe réinitialisé !',
          style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: AppColors.navy),
        ),
        const SizedBox(height: 8),
        const Text(
          'Redirection vers la connexion...',
          style: TextStyle(color: Colors.grey),
        ),
      ],
    );
  }
}

class CheckmarkPainter extends CustomPainter {
  final double progress;

  CheckmarkPainter(this.progress);

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = AppColors.success
      ..style = PaintingStyle.stroke
      ..strokeWidth = 6.0
      ..strokeCap = StrokeCap.round;

    final path = Path();
    path.addArc(Rect.fromLTWH(0, 0, size.width, size.height), 0, 3.14 * 2 * progress);
    
    if (progress > 0.5) {
      final checkProgress = (progress - 0.5) * 2;
      final checkPath = Path();
      checkPath.moveTo(size.width * 0.25, size.height * 0.5);
      checkPath.lineTo(size.width * 0.45, size.height * 0.7);
      checkPath.lineTo(size.width * 0.75, size.height * 0.3);
      
      final metrics = checkPath.computeMetrics();
      final extractPath = Path();
      for (var metric in metrics) {
        extractPath.addPath(metric.extractPath(0.0, metric.length * checkProgress), Offset.zero);
      }
      canvas.drawPath(extractPath, paint);
    }
    
    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(covariant CheckmarkPainter oldDelegate) {
    return oldDelegate.progress != progress;
  }
}
