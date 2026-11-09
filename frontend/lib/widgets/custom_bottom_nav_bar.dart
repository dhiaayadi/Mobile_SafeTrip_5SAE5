import 'package:flutter/material.dart';
import '../screens/dashboard_screen.dart';
import '../screens/travel_journals_screen.dart';
import '../screens/sos/sos_screen.dart';
import '../modules/exploration/screens/search_places_screen.dart';

/// Reusable Bottom Navigation Bar for SafeTrip Mobile.
/// Contains 5 items: Accueil, Carte, SOS (central red button with badge), Journal, Profil.
class SafeTripBottomNavBar extends StatelessWidget {
  final int currentIndex;
  final Color primaryColor;
  final ValueChanged<int>? onTap;

  const SafeTripBottomNavBar({
    super.key,
    this.currentIndex = 0,
    this.primaryColor = const Color(0xFF1E60F8),
    this.onTap,
  });

  void _handleTap(BuildContext context, int index) {
    if (onTap != null) {
      onTap!(index);
      return;
    }

    switch (index) {
      case 0: // Accueil
        if (context.findAncestorWidgetOfExactType<DashboardScreen>() != null && currentIndex == 0) {
          return;
        }
        Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const DashboardScreen(initialTabIndex: 0)),
          (route) => false,
        );
        break;
      case 1: // Carte
        if (context.findAncestorWidgetOfExactType<SearchPlacesScreen>() != null) {
          return;
        }
        if (Navigator.of(context).canPop()) {
          Navigator.of(context).pop();
          return;
        }
        Navigator.of(context).push(
          MaterialPageRoute(builder: (_) => const SearchPlacesScreen()),
        );
        break;
      case 2: // SOS
        if (context.findAncestorWidgetOfExactType<SosScreen>() != null) {
          return;
        }
        Navigator.of(context).push(
          MaterialPageRoute(builder: (_) => const SosScreen()),
        );
        break;
      case 3: // Journal
        if (context.findAncestorWidgetOfExactType<TravelJournalsScreen>() != null) {
          return;
        }
        Navigator.of(context).push(
          MaterialPageRoute(builder: (_) => const TravelJournalsScreen()),
        );
        break;
      case 4: // Profil
        if (context.findAncestorWidgetOfExactType<DashboardScreen>() != null && currentIndex == 4) {
          return;
        }
        Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const DashboardScreen(initialTabIndex: 4)),
          (route) => false,
        );
        break;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: const BorderRadius.only(
          topLeft: Radius.circular(20),
          topRight: Radius.circular(20),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.06),
            blurRadius: 20,
            spreadRadius: 0,
            offset: const Offset(0, -6),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceAround,
            children: [
              _buildBottomNavItem(
                context: context,
                index: 0,
                icon: Icons.home_rounded,
                label: 'Accueil',
                isSelected: currentIndex == 0,
                activeColor: primaryColor,
              ),
              _buildBottomNavItem(
                context: context,
                index: 1,
                icon: Icons.map_outlined,
                label: 'Carte',
                isSelected: currentIndex == 1,
                activeColor: primaryColor,
              ),
              // Bouton SOS central avec badge rouge
              _buildSosButton(context),
              _buildBottomNavItem(
                context: context,
                index: 3,
                icon: Icons.book_outlined,
                label: 'Journal',
                isSelected: currentIndex == 3,
                activeColor: primaryColor,
              ),
              _buildBottomNavItem(
                context: context,
                index: 4,
                icon: Icons.person_outline_rounded,
                label: 'Profil',
                isSelected: currentIndex == 4,
                activeColor: primaryColor,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSosButton(BuildContext context) {
    final isSosSelected = currentIndex == 2;
    return InkWell(
      onTap: () => _handleTap(context, 2),
      borderRadius: BorderRadius.circular(12),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Stack(
            clipBehavior: Clip.none,
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [Color(0xFFEF4444), Color(0xFFDC2626)],
                  ),
                  shape: BoxShape.circle,
                  boxShadow: [
                    BoxShadow(
                      color: const Color(0xFFEF4444).withValues(alpha: 0.4),
                      blurRadius: 12,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: const Icon(
                  Icons.emergency_rounded,
                  color: Colors.white,
                  size: 22,
                ),
              ),
              Positioned(
                right: -1,
                top: -1,
                child: Container(
                  width: 8,
                  height: 8,
                  decoration: const BoxDecoration(
                    color: Color(0xFFEF4444),
                    shape: BoxShape.circle,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 2),
          Text(
            'SOS',
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w700,
              color: isSosSelected ? const Color(0xFFEF4444) : const Color(0xFF64748B),
            ),
          ),
          const SizedBox(height: 2),
          if (isSosSelected)
            Container(
              width: 16,
              height: 2.5,
              decoration: BoxDecoration(
                color: const Color(0xFFEF4444),
                borderRadius: BorderRadius.circular(2),
              ),
            )
          else
            const SizedBox(height: 2.5),
        ],
      ),
    );
  }

  Widget _buildBottomNavItem({
    required BuildContext context,
    required int index,
    required IconData icon,
    required String label,
    required bool isSelected,
    required Color activeColor,
  }) {
    return InkWell(
      onTap: () => _handleTap(context, index),
      borderRadius: BorderRadius.circular(12),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              icon,
              size: 22,
              color: isSelected ? activeColor : const Color(0xFF64748B),
            ),
            const SizedBox(height: 2),
            Text(
              label,
              style: TextStyle(
                fontSize: 11,
                fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                color: isSelected ? activeColor : const Color(0xFF64748B),
              ),
            ),
            const SizedBox(height: 2),
            if (isSelected)
              Container(
                width: 16,
                height: 2.5,
                decoration: BoxDecoration(
                  color: activeColor,
                  borderRadius: BorderRadius.circular(2),
                ),
              )
            else
              const SizedBox(height: 2.5),
          ],
        ),
      ),
    );
  }
}
