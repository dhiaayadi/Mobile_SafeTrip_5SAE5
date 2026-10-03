import 'package:flutter/material.dart';
import '../api_service.dart';
import '../auth_service.dart';
import '../widgets/logo_widget.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _isLoading = false;
  bool _obscurePassword = true;

  Future<void> _login() async {
    setState(() => _isLoading = true);
    try {
      final result = await ApiService.login(
        _emailController.text,
        _passwordController.text,
      );
      if (!mounted) return;
      if (result['success'] == true) {
        await ApiService.saveToken(result['token']);
        _showToast(result['message'] ?? 'Connexion réussie', true);
        Navigator.of(context).pushReplacementNamed('/dashboard');
      } else {
        _showToast(result['message'] ?? 'Erreur', false);
      }
    } catch (e) {
      if (!mounted) return;
      _showToast('Erreur serveur', false);
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _socialLogin(String provider) async {
    setState(() => _isLoading = true);
    try {
      Map<String, dynamic> result;
      
      if (provider == 'google') {
        result = await AuthService.signInWithGoogle();
      } else if (provider == 'facebook') {
        result = await AuthService.signInWithFacebook();
      } else if (provider == 'apple') {
        result = await AuthService.signInWithApple();
      } else {
        result = {'success': false, 'message': 'Provider inconnu'};
      }

      if (!mounted) return;
      if (result['success'] == true) {
        // Token is already saved in AuthService
        _showToast(result['message'] ?? 'Connexion réussie', true);
        Navigator.of(context).pushReplacementNamed('/dashboard');
      } else {
        _showToast(result['message'] ?? 'Erreur', false);
      }
    } catch (e) {
      if (!mounted) return;
      _showToast('Erreur serveur', false);
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  void _showToast(String message, bool success) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Row(
          children: [
            Icon(success ? Icons.check_circle : Icons.error, color: Colors.white),
            const SizedBox(width: 10),
            Text(message),
          ],
        ),
        backgroundColor: success ? Colors.green.shade600 : Colors.red.shade600,
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        margin: const EdgeInsets.only(top: 24, right: 24, left: 24, bottom: 24),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24.0),
          child: Column(
            children: [
              const SizedBox(height: 20),
              // Header Logo
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: const [
                  SafeTripLogo(size: 40),
                  SizedBox(width: 12),
                  Text(
                    'SafeTrip',
                    style: TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.w700,
                      color: Color(0xFF1a2a5e),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 40),
              
              // Login Card
              Container(
                padding: const EdgeInsets.all(32),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(24),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.05),
                      blurRadius: 24,
                      offset: const Offset(0, 8),
                    ),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text(
                      'Welcome Back',
                      style: TextStyle(
                        fontSize: 28,
                        fontWeight: FontWeight.w800,
                        color: Color(0xFF1a2a5e),
                      ),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 32),
                    
                    TextField(
                      controller: _emailController,
                      decoration: const InputDecoration(
                        labelText: 'Email',
                        prefixIcon: Icon(Icons.email_outlined),
                      ),
                      keyboardType: TextInputType.emailAddress,
                    ),
                    const SizedBox(height: 20),
                    
                    TextField(
                      controller: _passwordController,
                      decoration: InputDecoration(
                        labelText: 'Password',
                        prefixIcon: const Icon(Icons.lock_outline),
                        suffixIcon: IconButton(
                          icon: Icon(_obscurePassword ? Icons.visibility_off : Icons.visibility),
                          onPressed: () => setState(() => _obscurePassword = !_obscurePassword),
                        ),
                      ),
                      obscureText: _obscurePassword,
                    ),
                    
                    Align(
                      alignment: Alignment.centerRight,
                      child: TextButton(
                        onPressed: () => Navigator.of(context).pushNamed('/forgot-password'),
                        style: TextButton.styleFrom(
                          foregroundColor: const Color(0xFF1e5a94),
                        ),
                        child: const Text('Forgot Password?'),
                      ),
                    ),
                    const SizedBox(height: 16),
                    
                    Container(
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(12),
                        gradient: const LinearGradient(
                          colors: [Color(0xFF1a2a5e), Color(0xFF22d3ee)],
                        ),
                      ),
                      child: ElevatedButton(
                        onPressed: _isLoading ? null : _login,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.transparent,
                          shadowColor: Colors.transparent,
                          padding: const EdgeInsets.symmetric(vertical: 16),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        child: _isLoading 
                          ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                          : const Text('Login', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.white)),
                      ),
                    ),
                    
                    const SizedBox(height: 24),
                    Row(
                      children: [
                        Expanded(child: Divider(color: Colors.grey.shade200)),
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 16),
                          child: Text('Log in with', style: TextStyle(color: Colors.grey.shade500, fontSize: 12)),
                        ),
                        Expanded(child: Divider(color: Colors.grey.shade200)),
                      ],
                    ),
                    const SizedBox(height: 24),
                    
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        _socialButton(Icons.g_mobiledata, const Color(0xFF4285F4), () => _socialLogin('google'), isGoogle: true),
                        const SizedBox(width: 16),
                        _socialButton(Icons.apple, Colors.black, () => _socialLogin('apple')),
                        const SizedBox(width: 16),
                        _socialButton(Icons.facebook, const Color(0xFF1877F2), () => _socialLogin('facebook')),
                      ],
                    ),
                    const SizedBox(height: 32),
                    
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const Text("Don't have an account?", style: TextStyle(color: Colors.grey)),
                        TextButton(
                          onPressed: () => Navigator.of(context).pushNamed('/signup'),
                          style: TextButton.styleFrom(foregroundColor: const Color(0xFF22d3ee)),
                          child: const Text('Sign Up', style: TextStyle(fontWeight: FontWeight.bold)),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _socialButton(IconData icon, Color bgColor, VoidCallback onPressed, {bool isGoogle = false}) {
    return InkWell(
      onTap: _isLoading ? null : onPressed,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        width: 60,
        height: 60,
        decoration: BoxDecoration(
          color: bgColor,
          borderRadius: BorderRadius.circular(12),
          boxShadow: [
            BoxShadow(
              color: bgColor.withOpacity(0.3),
              blurRadius: 8,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: isGoogle
            ? const Center(
                child: Text('G', style: TextStyle(color: Colors.white, fontSize: 24, fontWeight: FontWeight.bold)),
              )
            : Icon(icon, color: Colors.white, size: 32),
      ),
    );
  }
}
