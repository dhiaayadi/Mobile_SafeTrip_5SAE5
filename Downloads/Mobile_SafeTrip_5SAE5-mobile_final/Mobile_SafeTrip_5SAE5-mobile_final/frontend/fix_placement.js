const fs = require('fs');
let s = fs.readFileSync('lib/screens/sos/sos_screen.dart', 'utf8');

// 1. Remove _buildBottomNavigationBar from _PulseRingPainter (at the end of file)
const bottomNavIndex = s.indexOf('  // ── Bottom Navigation Bar identique au Dashboard avec SOS actif ──');
if (bottomNavIndex !== -1) {
  s = s.slice(0, bottomNavIndex) + '}\n';
}

// 2. Insert bottom navigation bar methods inside _SosScreenState, right before class _PulseRingPainter
const painterMarker = '// Peintre d\'ondes concentriques lisses\nclass _PulseRingPainter extends CustomPainter {';

const bottomNavMethods = `
  // ── Bottom Navigation Bar identique au Dashboard avec SOS actif ──
  Widget _buildBottomNavigationBar(Color primaryColor) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.05),
            blurRadius: 16,
            offset: const Offset(0, -4),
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
                icon: Icons.home_rounded,
                label: 'Accueil',
                isSelected: false,
                onTap: () {
                  Navigator.of(context).pushAndRemoveUntil(
                    MaterialPageRoute(builder: (_) => const DashboardScreen(initialTabIndex: 0)),
                    (route) => false,
                  );
                },
                activeColor: primaryColor,
              ),
              _buildBottomNavItem(
                icon: Icons.map_outlined,
                label: 'Carte',
                isSelected: false,
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const SearchPlacesScreen()),
                  );
                },
                activeColor: primaryColor,
              ),
              // Bouton SOS central exactement selon la capture d'écran
              GestureDetector(
                onTap: () {},
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Stack(
                      clipBehavior: Clip.none,
                      children: [
                        Container(
                          padding: const EdgeInsets.all(6),
                          decoration: BoxDecoration(
                            color: const Color(0xFFEF4444).withOpacity(0.12),
                            shape: BoxShape.circle,
                          ),
                          child: const Icon(Icons.emergency_rounded, color: Color(0xFFEF4444), size: 24),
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
                    const Text(
                      'SOS',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        color: Color(0xFFEF4444),
                      ),
                    ),
                    const SizedBox(height: 2),
                    Container(
                      width: 16,
                      height: 2.5,
                      decoration: BoxDecoration(
                        color: const Color(0xFFEF4444),
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ],
                ),
              ),
              _buildBottomNavItem(
                icon: Icons.chat_bubble_outline_rounded,
                label: 'Messages',
                isSelected: false,
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const TravelJournalsScreen()),
                  );
                },
                activeColor: primaryColor,
              ),
              _buildBottomNavItem(
                icon: Icons.person_outline_rounded,
                label: 'Profil',
                isSelected: false,
                onTap: () {
                  Navigator.of(context).pushAndRemoveUntil(
                    MaterialPageRoute(builder: (_) => const DashboardScreen(initialTabIndex: 4)),
                    (route) => false,
                  );
                },
                activeColor: primaryColor,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildBottomNavItem({
    required IconData icon,
    required String label,
    required bool isSelected,
    required VoidCallback onTap,
    required Color activeColor,
  }) {
    return InkWell(
      onTap: onTap,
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

// Peintre d'ondes concentriques lisses
class _PulseRingPainter extends CustomPainter {`;

if (s.includes(painterMarker)) {
  s = s.replace(painterMarker, bottomNavMethods);
  console.log('Successfully placed bottomNavMethods inside _SosScreenState!');
} else {
  console.log('painterMarker not found!');
}

fs.writeFileSync('lib/screens/sos/sos_screen.dart', s, 'utf8');
