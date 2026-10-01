import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../theme/app_colors.dart';
import '../services/auth_notifier.dart';
import '../services/api_service.dart';

class DashboardScreen extends ConsumerStatefulWidget {
  const DashboardScreen({super.key});

  @override
  ConsumerState<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends ConsumerState<DashboardScreen> with SingleTickerProviderStateMixin {
  late AnimationController _animController;
  late Animation<double> _scaleAnimation;
  
  @override
  void initState() {
    super.initState();
    _animController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 600),
    );
    _scaleAnimation = CurvedAnimation(parent: _animController, curve: Curves.easeOutBack);
    _animController.forward();
  }

  @override
  void dispose() {
    _animController.dispose();
    super.dispose();
  }

  void _showEditProfileDialog() {
    final authState = ref.read(authNotifierProvider);
    final nameController = TextEditingController(text: authState.user?.fullName ?? 'Utilisateur');
    
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Profil'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: TextEditingController(text: authState.user?.email ?? ''),
              enabled: false,
              decoration: const InputDecoration(labelText: 'Email', filled: true),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: nameController,
              decoration: const InputDecoration(labelText: 'Nom complet'),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Annuler'),
          ),
          ElevatedButton(
            onPressed: () async {
              await ref.read(apiServiceProvider).updateProfile(nameController.text);
              if (mounted) Navigator.pop(context);
            },
            child: const Text('Sauvegarder'),
          ),
        ],
      ),
    );
  }

  void _showChangePasswordDialog() {
    final currentController = TextEditingController();
    final newController = TextEditingController();
    final confirmController = TextEditingController();

    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Changer le mot de passe'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: currentController,
              obscureText: true,
              decoration: const InputDecoration(labelText: 'Mot de passe actuel'),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: newController,
              obscureText: true,
              decoration: const InputDecoration(labelText: 'Nouveau mot de passe'),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: confirmController,
              obscureText: true,
              decoration: const InputDecoration(labelText: 'Confirmer'),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Annuler'),
          ),
          ElevatedButton(
            onPressed: () async {
              if (newController.text.length >= 8 && newController.text == confirmController.text) {
                await ref.read(apiServiceProvider).changePassword(
                  currentController.text,
                  newController.text,
                );
                if (mounted) Navigator.pop(context);
              }
            },
            child: const Text('Sauvegarder'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authNotifierProvider);
    final user = authState.user;
    final isLocalProvider = user?.provider == 'local';
    
    return Scaffold(
      backgroundColor: AppColors.bgPrimary,
      appBar: AppBar(
        backgroundColor: Colors.white,
        title: RichText(
          text: const TextSpan(
            children: [
              TextSpan(text: 'Safe', style: TextStyle(color: AppColors.navy, fontWeight: FontWeight.bold, fontSize: 24)),
              TextSpan(text: 'Trip', style: TextStyle(color: AppColors.cyan, fontWeight: FontWeight.bold, fontSize: 24)),
            ],
          ),
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 16.0),
            child: PopupMenuButton(
              child: CircleAvatar(
                backgroundColor: AppColors.navy,
                child: Container(
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    border: Border.all(color: AppColors.cyan, width: 2),
                  ),
                  child: Center(
                    child: Text(
                      user?.fullName.isNotEmpty == true ? user!.fullName[0].toUpperCase() : 'U',
                      style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
                    ),
                  ),
                ),
              ),
              itemBuilder: (context) => <PopupMenuEntry<String>>[
                PopupMenuItem(
                  onTap: _showEditProfileDialog,
                  child: const Text('Profil'),
                ),
                if (isLocalProvider)
                  PopupMenuItem(
                    onTap: _showChangePasswordDialog,
                    child: const Text('Changer le mot de passe'),
                  ),
                const PopupMenuDivider(),
                PopupMenuItem(
                  onTap: () {
                    ref.read(authNotifierProvider.notifier).logout();
                    context.go('/login');
                  },
                  child: const Text('Déconnexion', style: TextStyle(color: AppColors.error)),
                ),
              ],
            ),
          ),
        ],
      ),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24.0),
          child: ScaleTransition(
            scale: _scaleAnimation,
            child: Card(
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
              elevation: 10,
              child: Padding(
                padding: const EdgeInsets.all(32.0),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.check_circle_outline, size: 80, color: AppColors.success),
                    const SizedBox(height: 16),
                    Text(
                      'Bienvenue, ${user?.fullName ?? 'Utilisateur'} !',
                      style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: AppColors.navy),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 32),
                    _buildInfoRow(Icons.email, user?.email ?? 'email@example.com'),
                    const SizedBox(height: 16),
                    _buildInfoRow(Icons.shield, 'Compte ${user?.provider ?? 'Local'}'),
                    const SizedBox(height: 16),
                    _buildInfoRow(Icons.calendar_today, 'Membre depuis le 12/09/2023'),
                    const SizedBox(height: 48),
                    OutlinedButton(
                      style: OutlinedButton.styleFrom(
                        foregroundColor: AppColors.error,
                        side: const BorderSide(color: AppColors.error),
                        minimumSize: const Size(double.infinity, 50),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      onPressed: () {
                        ref.read(authNotifierProvider.notifier).logout();
                        context.go('/login');
                      },
                      child: const Text('Déconnexion', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildInfoRow(IconData icon, String text) {
    return Row(
      children: [
        Icon(icon, color: AppColors.cyan),
        const SizedBox(width: 16),
        Expanded(
          child: Text(
            text,
            style: const TextStyle(fontSize: 16, color: AppColors.navyDark),
          ),
        ),
      ],
    );
  }
}
