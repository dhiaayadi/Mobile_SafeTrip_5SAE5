import 'package:flutter/material.dart';
import '../api_service.dart';
import 'recommendations_screen.dart';
import 'travel_journals_screen.dart';
import 'favorites_screen.dart';
import 'preferences_screen.dart';
import 'itinerary_planner_screen.dart';
import 'my_itineraries_screen.dart';
import '../modules/exploration/screens/search_places_screen.dart';
import '../modules/exploration/screens/place_detail_screen.dart';
import '../modules/exploration/models/place.dart';
import '../modules/exploration/services/place_service.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  int _currentIndex = 0;
  Map<String, dynamic>? _user;
  bool _isLoading = true;
  List<Place> _popularPlaces = [];

  @override
  void initState() {
    super.initState();
    _loadUser();
    _loadPopularPlaces();
  }

  Future<void> _loadPopularPlaces() async {
    try {
      final places = await PlaceService().searchPlaces();
      if (!mounted) return;
      // Tri par meilleure note moyenne (rating DESC) puis par nombre d'avis (reviewsCount DESC)
      places.sort((a, b) {
        final rCmp = b.rating.compareTo(a.rating);
        if (rCmp != 0) return rCmp;
        return b.reviewsCount.compareTo(a.reviewsCount);
      });
      setState(() {
        _popularPlaces = places;
      });
    } catch (e) {
      debugPrint('Erreur chargement destinations populaires: $e');
    }
  }

  Future<void> _navigateToAndRefresh(Widget screen) async {
    await Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => screen),
    );
    if (mounted) {
      _loadPopularPlaces();
    }
  }

  Future<void> _loadUser() async {
    try {
      final result = await ApiService.getMe();
      if (mounted) {
        setState(() {
          if (result['success'] == true) {
            _user = result['user'];
          }
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _logout() async {
    await ApiService.logout();
    if (mounted) {
      Navigator.of(context).pushReplacementNamed('/login');
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }

    const primaryColor = Color(0xFF1E60F8);

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: _currentIndex == 4
          ? AppBar(
              title: const Text('My Profile', style: TextStyle(fontWeight: FontWeight.bold)),
              backgroundColor: Colors.white,
              foregroundColor: const Color(0xFF0F172A),
              elevation: 0,
              actions: [
                IconButton(
                  tooltip: 'Logout',
                  icon: const Icon(Icons.logout),
                  onPressed: _logout,
                ),
              ],
            )
          : null,
      body: _currentIndex == 4 ? _buildProfileTab() : _buildHomeTab(primaryColor),
      bottomNavigationBar: _buildBottomNavigationBar(primaryColor),
    );
  }

  // ── Bottom Navigation Bar matching the Mockup ──
  Widget _buildBottomNavigationBar(Color primaryColor) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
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
                isSelected: _currentIndex == 0,
                onTap: () => setState(() => _currentIndex = 0),
                activeColor: primaryColor,
              ),
              _buildBottomNavItem(
                icon: Icons.map_outlined,
                label: 'Carte',
                isSelected: _currentIndex == 1,
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const SearchPlacesScreen()),
                  );
                },
                activeColor: primaryColor,
              ),
              // Floating central + button
              GestureDetector(
                onTap: () => _openVoyageursModal(context, primaryColor),
                child: Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    color: primaryColor,
                    shape: BoxShape.circle,
                    boxShadow: [
                      BoxShadow(
                        color: primaryColor.withValues(alpha: 0.4),
                        blurRadius: 10,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  child: const Icon(Icons.add_rounded, color: Colors.white, size: 28),
                ),
              ),
              _buildBottomNavItem(
                icon: Icons.chat_bubble_outline_rounded,
                label: 'Messages',
                isSelected: _currentIndex == 3,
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
                isSelected: _currentIndex == 4,
                onTap: () => setState(() => _currentIndex = 4),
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

  // ── Home Tab matching Mockup ──
  Widget _buildHomeTab(Color primaryColor) {
    final firstName = (_user?['fullName'] ?? 'Fatma').split(' ').first;

    return SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // ── Top Bar: Logo + Notifications + Profile Avatar ──
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                // Logo & Title "SafeTrip"
                Row(
                  children: [
                    Container(
                      width: 38,
                      height: 38,
                      decoration: BoxDecoration(
                        color: const Color(0xFF1E60F8),
                        borderRadius: BorderRadius.circular(12),
                        boxShadow: [
                          BoxShadow(
                            color: const Color(0xFF1E60F8).withValues(alpha: 0.3),
                            blurRadius: 8,
                            offset: const Offset(0, 3),
                          ),
                        ],
                      ),
                      child: const Center(
                        child: Icon(Icons.location_on_rounded, color: Colors.white, size: 22),
                      ),
                    ),
                    const SizedBox(width: 10),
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

                // Notifications + Avatar
                Row(
                  children: [
                    // Notification bell with red badge
                    Stack(
                      children: [
                        IconButton(
                          icon: const Icon(Icons.notifications_none_rounded, size: 24, color: Color(0xFF1E293B)),
                          onPressed: () {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text('Aucune nouvelle alerte pour le moment'),
                                duration: Duration(seconds: 2),
                              ),
                            );
                          },
                        ),
                        Positioned(
                          right: 12,
                          top: 10,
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
                    const SizedBox(width: 4),
                    // User Avatar with Initial "F"
                    GestureDetector(
                      onTap: () => setState(() => _currentIndex = 4),
                      child: CircleAvatar(
                        radius: 17,
                        backgroundColor: const Color(0xFF1E60F8),
                        child: Text(
                          firstName.isNotEmpty ? firstName[0].toUpperCase() : 'F',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 14,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),

            const SizedBox(height: 18),

            // ── Greeting Header ──
            Text(
              'Bonjour $firstName 👏',
              style: const TextStyle(
                fontSize: 22,
                fontWeight: FontWeight.w800,
                color: Color(0xFF0F172A),
                letterSpacing: -0.3,
              ),
            ),
            const SizedBox(height: 4),
            const Text(
              'Prête pour une nouvelle aventure en toute sécurité ?',
              style: TextStyle(
                fontSize: 13,
                color: Color(0xFF64748B),
                fontWeight: FontWeight.w400,
              ),
            ),

            const SizedBox(height: 18),

            // ── Search Bar with filter icon ──
            _buildSearchBar(),

            const SizedBox(height: 20),

            // ── 4 Quick Actions (Destinations, Favoris, Journal, Itinéraires) ──
            _buildQuickActionsRow(),

            const SizedBox(height: 20),

            // ── 2 Cartes côte à côte : Urgence SOS & Sécurité ──
            _buildEmergencyAndSecurityRow(),

            const SizedBox(height: 24),

            // ── Destinations populaires (Triées par meilleures notes d'avis) ──
            _buildPopularDestinationsSection(),

            const SizedBox(height: 22),

            // ── Carte Donner votre avis (Testez le recalcul automatique en direct) ──
            _buildGiveReviewCard(),

            const SizedBox(height: 16),
          ],
        ),
      ),
    );
  }

  // ── Barre de recherche avec icône filtres ──
  Widget _buildSearchBar() {
    return GestureDetector(
      onTap: () => _navigateToAndRefresh(const SearchPlacesScreen()),
      child: Container(
        height: 52,
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: const Color(0xFFE2E8F0)),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.03),
              blurRadius: 8,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        padding: const EdgeInsets.symmetric(horizontal: 14),
        child: Row(
          children: [
            const Icon(Icons.search_rounded, color: Color(0xFF94A3B8), size: 22),
            const SizedBox(width: 10),
            const Expanded(
              child: Text(
                'Rechercher une destination, un pays, une ville…',
                style: TextStyle(
                  color: Color(0xFF94A3B8),
                  fontSize: 13,
                  fontWeight: FontWeight.w400,
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ),
            Container(
              padding: const EdgeInsets.all(6),
              decoration: BoxDecoration(
                color: const Color(0xFFF1F5F9),
                borderRadius: BorderRadius.circular(10),
              ),
              child: const Icon(Icons.tune_rounded, color: Color(0xFF0F172A), size: 18),
            ),
          ],
        ),
      ),
    );
  }

  // ── 4 Quick Actions Row: Destinations, Favoris, Journal, Itinéraires ──
  Widget _buildQuickActionsRow() {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        _buildActionCategoryItem(
          label: 'Destinations',
          icon: Icons.navigation_rounded,
          bgColor: const Color(0xFFEFF6FF),
          iconColor: const Color(0xFF2563EB),
          onTap: () => _navigateToAndRefresh(const SearchPlacesScreen()),
        ),
        _buildActionCategoryItem(
          label: 'Favoris',
          icon: Icons.favorite_rounded,
          bgColor: const Color(0xFFFFF1F2),
          iconColor: const Color(0xFFF43F5E),
          onTap: () => _navigateToAndRefresh(const FavoritesScreen()),
        ),
        _buildActionCategoryItem(
          label: 'Journal',
          icon: Icons.menu_book_rounded,
          bgColor: const Color(0xFFFFFBEB),
          iconColor: const Color(0xFFD97706),
          onTap: () => _navigateToAndRefresh(const TravelJournalsScreen()),
        ),
        _buildActionCategoryItem(
          label: 'Itinéraires',
          icon: Icons.map_outlined,
          bgColor: const Color(0xFFFAF5FF),
          iconColor: const Color(0xFFA855F7),
          onTap: () => _navigateToAndRefresh(const MyItinerariesScreen()),
        ),
      ],
    );
  }

  Widget _buildActionCategoryItem({
    required String label,
    required IconData icon,
    required Color bgColor,
    required Color iconColor,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Column(
        children: [
          Container(
            width: 58,
            height: 58,
            decoration: BoxDecoration(
              color: bgColor,
              borderRadius: BorderRadius.circular(18),
            ),
            child: Icon(icon, color: iconColor, size: 26),
          ),
          const SizedBox(height: 8),
          Text(
            label,
            style: const TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: Color(0xFF334155),
            ),
          ),
        ],
      ),
    );
  }

  // ── Deux cartes côte à côte : Urgence SOS & Sécurité ──
  Widget _buildEmergencyAndSecurityRow() {
    return Row(
      children: [
        // Carte Urgence SOS (Rouge, URGENT)
        Expanded(
          child: GestureDetector(
            onTap: _showSosDialog,
            child: Container(
              height: 118,
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFFEF4444), Color(0xFFDC2626)],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: BorderRadius.circular(20),
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFFEF4444).withValues(alpha: 0.35),
                    blurRadius: 10,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Container(
                        padding: const EdgeInsets.all(6),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.22),
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(Icons.warning_amber_rounded, color: Colors.white, size: 18),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.22),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: const Text(
                          'URGENT',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 9.5,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.4,
                          ),
                        ),
                      ),
                    ],
                  ),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Urgence SOS',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        'Appel & alerte rapide',
                        style: TextStyle(
                          color: Colors.white.withValues(alpha: 0.9),
                          fontSize: 11,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(width: 12),
        // Carte Sécurité (Bleu, INFO)
        Expanded(
          child: GestureDetector(
            onTap: () => _navigateToAndRefresh(const RecommendationsScreen()),
            child: Container(
              height: 118,
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFF2563EB), Color(0xFF1D4ED8)],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: BorderRadius.circular(20),
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFF2563EB).withValues(alpha: 0.35),
                    blurRadius: 10,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Container(
                        padding: const EdgeInsets.all(6),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.22),
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(Icons.shield_outlined, color: Colors.white, size: 18),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.22),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: const Text(
                          'INFO',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 9.5,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.4,
                          ),
                        ),
                      ),
                    ],
                  ),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Sécurité',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        'Conseils & zones sûres',
                        style: TextStyle(
                          color: Colors.white.withValues(alpha: 0.9),
                          fontSize: 11,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }

  // ── Destinations populaires Section (Top 3 triées par note puis nb avis) ──
  Widget _buildPopularDestinationsSection() {
    final displayPlaces = _popularPlaces.isNotEmpty
        ? _popularPlaces.take(3).toList()
        : _getFallbackPlaces();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text(
              'Destinations populaires',
              style: TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w800,
                color: Color(0xFF0F172A),
              ),
            ),
            GestureDetector(
              onTap: () => _navigateToAndRefresh(const SearchPlacesScreen()),
              child: const Row(
                children: [
                  Text(
                    'Voir tout',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: Color(0xFF2563EB),
                    ),
                  ),
                  SizedBox(width: 2),
                  Icon(Icons.arrow_forward_ios_rounded, size: 11, color: Color(0xFF2563EB)),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 2),
        const Text(
          'Triées par meilleures notes d\'avis',
          style: TextStyle(
            fontSize: 11.5,
            color: Color(0xFF94A3B8),
            fontWeight: FontWeight.w500,
          ),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            for (int i = 0; i < displayPlaces.length; i++) ...[
              if (i > 0) const SizedBox(width: 8),
              Expanded(
                child: _buildPopularDestinationCard(displayPlaces[i], i),
              ),
            ],
          ],
        ),
      ],
    );
  }

  Widget _buildPopularDestinationCard(Place place, int index) {
    return GestureDetector(
      onTap: () => _navigateToAndRefresh(PlaceDetailScreen(place: place)),
      child: Container(
        height: 165,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(18),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.08),
              blurRadius: 8,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(18),
          child: Stack(
            fit: StackFit.expand,
            children: [
              // Image
              Image.network(
                _getPlaceImage(place, index),
                fit: BoxFit.cover,
                errorBuilder: (context, error, stackTrace) => Container(
                  color: const Color(0xFF1E293B),
                  child: const Icon(Icons.landscape_rounded, color: Colors.white54),
                ),
              ),

              // Gradient Overlay
              Container(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [
                      Colors.black.withValues(alpha: 0.1),
                      Colors.transparent,
                      Colors.black.withValues(alpha: 0.85),
                    ],
                    stops: const [0.0, 0.45, 1.0],
                  ),
                ),
              ),

              // Star badge in top right (table reviews)
              Positioned(
                top: 8,
                right: 8,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                  decoration: BoxDecoration(
                    color: Colors.black.withValues(alpha: 0.55),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.star_rounded, color: Colors.amber, size: 12),
                      const SizedBox(width: 2),
                      Text(
                        _formatRating(place.rating),
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 10.5,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                ),
              ),

              // Place name and country in bottom
              Positioned(
                left: 8,
                right: 8,
                bottom: 8,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Row(
                      children: [
                        const Icon(Icons.location_on_rounded, color: Color(0xFF60A5FA), size: 12),
                        const SizedBox(width: 2),
                        Expanded(
                          child: Text(
                            place.name,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ],
                    ),
                    Padding(
                      padding: const EdgeInsets.only(left: 14),
                      child: Text(
                        _getPlaceCountry(place),
                        style: TextStyle(
                          color: Colors.white.withValues(alpha: 0.8),
                          fontSize: 10,
                          fontWeight: FontWeight.w500,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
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

  // ── Carte Donner votre avis (Testez le recalcul automatique en direct) ──
  Widget _buildGiveReviewCard() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.02),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: const BoxDecoration(
              color: Color(0xFF1E60F8),
              shape: BoxShape.circle,
            ),
            child: const Center(
              child: Icon(Icons.reviews_rounded, color: Colors.amber, size: 20),
            ),
          ),
          const SizedBox(width: 12),
          const Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  'Donner votre avis',
                  style: TextStyle(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w700,
                    color: Color(0xFF0F172A),
                  ),
                ),
                SizedBox(height: 2),
                Text(
                  'Testez le recalcul automatique en direct',
                  style: TextStyle(
                    fontSize: 11,
                    color: Color(0xFF64748B),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          ElevatedButton(
            onPressed: _openQuickEvaluate,
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF1E60F8),
              foregroundColor: Colors.white,
              elevation: 0,
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
            ),
            child: const Text(
              'Évaluer',
              style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
            ),
          ),
        ],
      ),
    );
  }

  void _openQuickEvaluate() async {
    final places = _popularPlaces.isNotEmpty ? _popularPlaces : _getFallbackPlaces();
    final selectedPlace = await showModalBottomSheet<Place>(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 36,
                  height: 4,
                  decoration: BoxDecoration(
                    color: Colors.grey.shade300,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              const SizedBox(height: 12),
              const Text(
                'Évaluer une destination',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
              ),
              const SizedBox(height: 4),
              const Text(
                'Donnez votre avis pour tester le recalcul automatique des notes en direct.',
                style: TextStyle(fontSize: 12, color: Colors.grey),
              ),
              const SizedBox(height: 10),
              Flexible(
                child: ListView(
                  shrinkWrap: true,
                  children: [
                    ...places.take(5).map(
                      (p) => ListTile(
                        leading: const CircleAvatar(
                          backgroundColor: Color(0xFFEFF6FF),
                          child: Icon(Icons.location_on, color: Color(0xFF2563EB), size: 20),
                        ),
                        title: Text(p.name, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                        subtitle: Text('${_formatRating(p.rating)} ★ (${p.reviewsCount} avis) • ${_getPlaceCountry(p)}'),
                        trailing: const Icon(Icons.arrow_forward_ios_rounded, size: 14),
                        onTap: () => Navigator.pop(ctx, p),
                      ),
                    ),
                    ListTile(
                      leading: const CircleAvatar(
                        backgroundColor: Color(0xFFECFDF5),
                        child: Icon(Icons.search, color: Color(0xFF10B981), size: 20),
                      ),
                      title: const Text('Rechercher un autre lieu…', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                      trailing: const Icon(Icons.arrow_forward_ios_rounded, size: 14),
                      onTap: () {
                        Navigator.pop(ctx);
                        _navigateToAndRefresh(const SearchPlacesScreen());
                      },
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );

    if (selectedPlace != null && mounted) {
      await PlaceDetailScreen.showReviewDialog(context, selectedPlace);
      if (mounted) {
        _loadPopularPlaces();
      }
    }
  }

  void _showSosDialog() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: Row(
          children: const [
            Icon(Icons.warning_amber_rounded, color: Color(0xFFEF4444), size: 28),
            SizedBox(width: 8),
            Text('Urgence & Secours', style: TextStyle(fontWeight: FontWeight.bold)),
          ],
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Numéros d\'urgence en Tunisie :', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
            const SizedBox(height: 12),
            _emergencyTile('Police Secours', '197', Icons.local_police_rounded, const Color(0xFF1E40AF)),
            const SizedBox(height: 8),
            _emergencyTile('Protection Civile', '198', Icons.fire_truck_rounded, const Color(0xFFDC2626)),
            const SizedBox(height: 8),
            _emergencyTile('SAMU (Urgences Médicales)', '190', Icons.medical_services_rounded, const Color(0xFF059669)),
            const SizedBox(height: 8),
            _emergencyTile('Garde Nationale', '193', Icons.shield_rounded, const Color(0xFFD97706)),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Fermer', style: TextStyle(color: Colors.grey)),
          ),
        ],
      ),
    );
  }

  Widget _emergencyTile(String label, String number, IconData icon, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: color.withValues(alpha: 0.2)),
      ),
      child: Row(
        children: [
          Icon(icon, color: color, size: 20),
          const SizedBox(width: 10),
          Expanded(
            child: Text(label, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 12)),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            decoration: BoxDecoration(
              color: color,
              borderRadius: BorderRadius.circular(8),
            ),
            child: Text(
              number,
              style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13),
            ),
          ),
        ],
      ),
    );
  }

  String _getPlaceImage(Place place, int index) {
    if (place.imageUrl != null && place.imageUrl!.trim().isNotEmpty) {
      return place.imageUrl!;
    }
    const fallbacks = [
      'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=600&q=80',
    ];
    return fallbacks[index % fallbacks.length];
  }

  String _getPlaceCountry(Place place) {
    final addr = place.address.trim();
    if (addr.toLowerCase().contains('japon')) return 'Japon';
    if (addr.toLowerCase().contains('turquie')) return 'Turquie';
    if (addr.toLowerCase().contains('italie')) return 'Italie';
    if (addr.toLowerCase().contains('france')) return 'France';
    if (addr.isNotEmpty) {
      final parts = addr.split(',');
      if (parts.length >= 2) {
        final last = parts.last.trim();
        if (last.isNotEmpty) return last;
      }
    }
    return 'Tunisie';
  }

  String _formatRating(double rating) {
    if (rating <= 0) return '0';
    if (rating % 1 == 0) return rating.toInt().toString();
    return rating.toStringAsFixed(1);
  }

  List<Place> _getFallbackPlaces() {
    return [
      Place(
        id: 'tokyo',
        name: 'Tokyo',
        type: 'site_touristique',
        address: 'Tokyo, Japon',
        latitude: 35.6762,
        longitude: 139.6503,
        distance: 0,
        rating: 5.0,
        reviewsCount: 12,
        imageUrl: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=600&q=80',
      ),
      Place(
        id: 'istanbul',
        name: 'Istanbul',
        type: 'site_touristique',
        address: 'Istanbul, Turquie',
        latitude: 41.0082,
        longitude: 28.9784,
        distance: 0,
        rating: 4.7,
        reviewsCount: 9,
        imageUrl: 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=600&q=80',
      ),
      Place(
        id: 'rome',
        name: 'Rome',
        type: 'site_touristique',
        address: 'Rome, Italie',
        latitude: 41.9028,
        longitude: 12.4964,
        distance: 0,
        rating: 4.7,
        reviewsCount: 8,
        imageUrl: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=600&q=80',
      ),
    ];
  }

  // ── Modal Bottom Sheet for Voyageurs: Expériences & Services ──
  void _openVoyageursModal(BuildContext context, Color primaryColor) {
    final features = <_M4Feature>[
      _M4Feature(
        icon: Icons.auto_awesome,
        label: 'For You',
        subtitle: 'Recommandations',
        onTap: () {
          Navigator.pop(context);
          Navigator.push(context, MaterialPageRoute(builder: (_) => const RecommendationsScreen()));
        },
      ),
      _M4Feature(
        icon: Icons.route_rounded,
        label: 'Day Planner',
        subtitle: 'Planification',
        onTap: () {
          Navigator.pop(context);
          Navigator.push(context, MaterialPageRoute(builder: (_) => const ItineraryPlannerScreen()));
        },
      ),
      _M4Feature(
        icon: Icons.map_outlined,
        label: 'Mes Itinéraires',
        subtitle: 'Plannings sauvegardés',
        onTap: () {
          Navigator.pop(context);
          Navigator.push(context, MaterialPageRoute(builder: (_) => const MyItinerariesScreen()));
        },
      ),
      _M4Feature(
        icon: Icons.book_rounded,
        label: 'Journals',
        subtitle: 'Carnet voyage',
        onTap: () {
          Navigator.pop(context);
          Navigator.push(context, MaterialPageRoute(builder: (_) => const TravelJournalsScreen()));
        },
      ),
      _M4Feature(
        icon: Icons.favorite_rounded,
        label: 'Favorites',
        subtitle: 'Mes favoris',
        onTap: () {
          Navigator.pop(context);
          Navigator.push(context, MaterialPageRoute(builder: (_) => const FavoritesScreen()));
        },
      ),
    ];

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        return Container(
          decoration: const BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
          ),
          padding: EdgeInsets.fromLTRB(18, 12, 18, MediaQuery.of(ctx).padding.bottom + 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: Colors.grey.shade300,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF3E8FF),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(Icons.travel_explore, color: Color(0xFF7C3AED), size: 22),
                  ),
                  const SizedBox(width: 12),
                  const Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Voyageurs — Expériences & Services',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w700,
                            color: Color(0xFF1a2a5e),
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        SizedBox(height: 2),
                        Text(
                          'Explorer, planifier, noter vos voyages…',
                          style: TextStyle(color: Colors.grey, fontSize: 12),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close_rounded, size: 20),
                    onPressed: () => Navigator.pop(ctx),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              LayoutBuilder(
                builder: (context, constraints) {
                  const crossAxisCount = 2;
                  const spacing = 10.0;
                  final itemWidth = ((constraints.maxWidth - spacing) / crossAxisCount).floorToDouble();
                  return Wrap(
                    spacing: spacing,
                    runSpacing: 10,
                    children: features.map((f) {
                      return SizedBox(
                        width: itemWidth,
                        child: InkWell(
                          borderRadius: BorderRadius.circular(14),
                          onTap: f.onTap,
                          child: Container(
                            padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 10),
                            decoration: BoxDecoration(
                              color: const Color(0xFFF8FAFC),
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(color: Colors.grey.shade200),
                            ),
                            child: Row(
                              children: [
                                Container(
                                  padding: const EdgeInsets.all(8),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFF7C3AED).withValues(alpha: 0.12),
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                  child: Icon(f.icon, color: const Color(0xFF7C3AED), size: 20),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Text(
                                        f.label,
                                        style: const TextStyle(
                                          fontSize: 12,
                                          fontWeight: FontWeight.w700,
                                          color: Color(0xFF1E293B),
                                        ),
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                      const SizedBox(height: 2),
                                      Text(
                                        f.subtitle,
                                        style: TextStyle(
                                          fontSize: 10,
                                          color: Colors.grey.shade600,
                                        ),
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  );
                },
              ),
            ],
          ),
        );
      },
    );
  }


  Widget _buildProfileTab() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(24.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          CircleAvatar(
            radius: 50,
            backgroundColor: Colors.blue.shade100,
            child: Text(
              (_user?['fullName'] ?? 'U')[0].toUpperCase(),
              style: const TextStyle(fontSize: 40, color: Color(0xFF1a2a5e), fontWeight: FontWeight.bold),
            ),
          ),
          const SizedBox(height: 12),
          Text(
            _user?['fullName'] ?? 'User',
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
          ),
          Text(
            _user?['email'] ?? '',
            textAlign: TextAlign.center,
            style: TextStyle(color: Colors.grey.shade600, fontSize: 13),
          ),
          const SizedBox(height: 24),

          // Travel Preferences Card Shortcut
          Card(
            elevation: 1,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
            child: ListTile(
              leading: Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: const Color(0xFF1a2a5e).withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: const Icon(Icons.tune, color: Color(0xFF1a2a5e)),
              ),
              title: const Text(
                'Travel Preferences',
                style: TextStyle(fontWeight: FontWeight.bold),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
              subtitle: const Text(
                'Travel style, budget, climate, dietary & interests',
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
              trailing: const Icon(Icons.arrow_forward_ios, size: 14),
              onTap: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => const PreferencesScreen()),
                );
              },
            ),
          ),

          const SizedBox(height: 24),
          _ProfileForm(user: _user, onUpdated: _loadUser),
          const Divider(height: 48),
          const _PasswordForm(),
        ],
      ),
    );
  }
}

class _ProfileForm extends StatefulWidget {
  final Map<String, dynamic>? user;
  final VoidCallback onUpdated;
  const _ProfileForm({this.user, required this.onUpdated});

  @override
  State<_ProfileForm> createState() => _ProfileFormState();
}

class _ProfileFormState extends State<_ProfileForm> {
  late TextEditingController _nameController;
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    _nameController = TextEditingController(text: widget.user?['fullName']);
  }

  Future<void> _updateProfile() async {
    setState(() => _isLoading = true);
    try {
      final result = await ApiService.updateProfile(_nameController.text);
      if (!mounted) return;
      if (result['success'] == true) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Profil mis à jour'), backgroundColor: Colors.green),
        );
        widget.onUpdated();
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(result['message'] ?? 'Erreur'), backgroundColor: Colors.red),
        );
      }
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Erreur serveur'), backgroundColor: Colors.red),
      );
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const Text('Update Profile', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
        const SizedBox(height: 16),
        TextField(
          controller: _nameController,
          decoration: const InputDecoration(labelText: 'Full Name'),
        ),
        const SizedBox(height: 16),
        ElevatedButton(
          onPressed: _isLoading ? null : _updateProfile,
          child: _isLoading 
            ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
            : const Text('Save Profile'),
        ),
      ],
    );
  }
}

class _PasswordForm extends StatefulWidget {
  const _PasswordForm();

  @override
  State<_PasswordForm> createState() => _PasswordFormState();
}

class _PasswordFormState extends State<_PasswordForm> {
  final _currentController = TextEditingController();
  final _newController = TextEditingController();
  bool _isLoading = false;

  Future<void> _changePassword() async {
    setState(() => _isLoading = true);
    try {
      final result = await ApiService.changePassword(_currentController.text, _newController.text);
      if (!mounted) return;
      if (result['success'] == true) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Mot de passe modifié'), backgroundColor: Colors.green),
        );
        _currentController.clear();
        _newController.clear();
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(result['message'] ?? 'Erreur'), backgroundColor: Colors.red),
        );
      }
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Erreur serveur'), backgroundColor: Colors.red),
      );
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const Text('Change Password', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
        const SizedBox(height: 16),
        TextField(
          controller: _currentController,
          decoration: const InputDecoration(labelText: 'Current Password'),
          obscureText: true,
        ),
        const SizedBox(height: 16),
        TextField(
          controller: _newController,
          decoration: const InputDecoration(labelText: 'New Password'),
          obscureText: true,
        ),
        const SizedBox(height: 16),
        ElevatedButton(
          onPressed: _isLoading ? null : _changePassword,
          child: _isLoading 
            ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
            : const Text('Change Password'),
        ),
      ],
    );
  }
}

class _M4Feature {
  final IconData icon;
  final String label;
  final String subtitle;
  final VoidCallback onTap;
  const _M4Feature({
    required this.icon,
    required this.label,
    required this.subtitle,
    required this.onTap,
  });
}

