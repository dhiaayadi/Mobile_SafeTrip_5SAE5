const fs = require('fs');
let s = fs.readFileSync('lib/screens/sos/sos_screen.dart', 'utf8');

// 1. Add navigation imports
const importTarget = "import 'incident_report_screen.dart';";
const newImports = `import 'incident_report_screen.dart';
import '../dashboard_screen.dart';
import '../travel_journals_screen.dart';
import '../../modules/exploration/screens/search_places_screen.dart';`;

if (s.includes(importTarget)) {
  s = s.replace(importTarget, newImports);
  console.log('Added imports');
} else {
  console.log('importTarget not found');
}

// 2. Change English texts
s = s.replace("'Need Help?'", "'Besoin d\\'aide ?'");
s = s.replace("'Press and hold for 3 seconds'", "'Appuyez et maintenez pendant 3 secondes'");

// 3. Put logo on the left
const oldHeaderRegex = /Padding\(\s*padding: const EdgeInsets\.symmetric\(horizontal: 16\),\s*child: Row\(\s*mainAxisAlignment: MainAxisAlignment\.spaceBetween,\s*children: \[\s*if \(Navigator\.canPop\(context\)\)[\s\S]*?IconButton\(\s*tooltip: 'Contacts d\\'urgence de famille'[\s\S]*?\),\s*\),\s*\],\s*\),\s*\),/;

const newHeader = `Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 16),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Row(
                                  children: [
                                    if (Navigator.canPop(context)) ...[
                                      IconButton(
                                        icon: const Icon(Icons.arrow_back_ios_new_rounded, color: Color(0xFF1E60F8), size: 20),
                                        onPressed: () => Navigator.pop(context),
                                      ),
                                      const SizedBox(width: 4),
                                    ],
                                    Container(
                                      width: 38,
                                      height: 38,
                                      decoration: BoxDecoration(
                                        color: const Color(0xFF1E60F8),
                                        borderRadius: BorderRadius.circular(10),
                                        boxShadow: [
                                          BoxShadow(
                                            color: const Color(0xFF1E60F8).withOpacity(0.3),
                                            blurRadius: 6,
                                            offset: const Offset(0, 2),
                                          ),
                                        ],
                                      ),
                                      child: const Center(
                                        child: Icon(Icons.location_on_rounded, color: Colors.white, size: 22),
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    const Text(
                                      'SafeTrip',
                                      style: TextStyle(
                                        fontSize: 22,
                                        fontWeight: FontWeight.w900,
                                        color: Color(0xFF0F172A),
                                        letterSpacing: -0.5,
                                      ),
                                    ),
                                  ],
                                ),
                                Container(
                                  decoration: BoxDecoration(
                                    color: const Color(0xFF1E60F8).withOpacity(0.08),
                                    shape: BoxShape.circle,
                                  ),
                                  child: IconButton(
                                    tooltip: 'Contacts d\\'urgence de famille',
                                    icon: const Icon(Icons.people_alt_rounded, color: Color(0xFF1E60F8), size: 22),
                                    onPressed: _openFamilyContactsSheet,
                                  ),
                                ),
                              ],
                            ),
                          ),`;

if (oldHeaderRegex.test(s)) {
  s = s.replace(oldHeaderRegex, newHeader);
  console.log('Replaced header with logo on the left');
} else {
  console.log('oldHeaderRegex did not match');
}

// 4. Add bottomNavigationBar to Scaffold
const scaffoldEnd = "    return Scaffold(\n      backgroundColor: const Color(0xFFF8FAFC), // Fond clair comme mes amis\n      body: SafeArea(";
const scaffoldEndNew = "    return Scaffold(\n      backgroundColor: const Color(0xFFF8FAFC), // Fond clair comme mes amis\n      bottomNavigationBar: _buildBottomNavigationBar(const Color(0xFF1E60F8)),\n      body: SafeArea(";

if (s.includes(scaffoldEnd)) {
  s = s.replace(scaffoldEnd, scaffoldEndNew);
  console.log('Added bottomNavigationBar to Scaffold');
} else {
  console.log('scaffoldEnd not found');
}

// 5. Add _buildBottomNavigationBar & _buildBottomNavItem methods at the bottom of _SosScreenState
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
`;

// Replace the closing brace of _SosScreenState
s = s.trimEnd();
if (s.endsWith('}')) {
  s = s.slice(0, -1) + bottomNavMethods;
  console.log('Added bottomNavMethods before final brace');
} else {
  console.log('File does not end with }');
}

fs.writeFileSync('lib/screens/sos/sos_screen.dart', s, 'utf8');
console.log('Successfully written updated sos_screen.dart');
