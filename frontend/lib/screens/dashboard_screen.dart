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
import 'sos/sos_screen.dart';
import 'security/security_hub_screen.dart';

class DashboardScreen extends StatefulWidget {
  final int initialTabIndex;
  const DashboardScreen({super.key, this.initialTabIndex = 0});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  int _currentIndex = 0;
  Map<String, dynamic>? _user;
  bool _isLoading = true;
  List<Place> _popularPlaces = [];
  bool _notificationsEnabled = true;
  bool _locationSharingEnabled = true;

  @override
  void initState() {
    super.initState();
    _currentIndex = widget.initialTabIndex;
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
    // 1. Chargement instantané depuis le cache local
    final cached = await ApiService.getUser();
    if (cached != null && mounted) {
      setState(() {
        _user = cached;
        _isLoading = false;
      });
    }

    // 2. Synchronisation avec le backend
    try {
      final result = await ApiService.getMe();
      if (mounted) {
        setState(() {
          if (result['success'] == true && result['user'] != null) {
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
      appBar: null,
      body: _currentIndex == 4 ? _buildProfileTab() : _buildHomeTab(primaryColor),
      bottomNavigationBar: _buildBottomNavigationBar(primaryColor),
    );
  }

  // ── Bottom Navigation Bar conservant le travail de vos amis avec l'icône SOS ──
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
              // Bouton SOS central exactement selon la capture d'écran
              GestureDetector(
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const SosScreen()),
                  );
                },
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Stack(
                      clipBehavior: Clip.none,
                      children: [
                        Container(
                          padding: const EdgeInsets.all(6),
                          decoration: BoxDecoration(
                            color: const Color(0xFFEF4444).withValues(alpha: 0.12),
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
                        color: Color(0xFF64748B),
                      ),
                    ),
                  ],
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
    final rawName = (_user?['fullName'] ?? _user?['full_name'] ?? '').toString().trim();
    final displayName = rawName.isNotEmpty ? rawName : 'Voyageur';
    final firstName = displayName.split(' ').first;
    final initial = (firstName.isNotEmpty ? firstName[0] : (displayName.isNotEmpty ? displayName[0] : 'V')).toUpperCase();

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
                    // User Avatar with Initial
                    GestureDetector(
                      onTap: () => setState(() => _currentIndex = 4),
                      child: CircleAvatar(
                        radius: 17,
                        backgroundColor: const Color(0xFF1E60F8),
                        child: Text(
                          initial,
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
              'Bonjour $displayName 👏',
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
            onTap: () {
              Navigator.of(context).push(MaterialPageRoute(builder: (_) => const SosScreen()));
            },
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
            onTap: () {
              Navigator.of(context).push(MaterialPageRoute(builder: (_) => const SecurityHubScreen()));
            },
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
      _M4Feature(
        icon: Icons.emergency_rounded,
        label: 'Urgence SOS',
        subtitle: 'Alerte & Contacts',
        onTap: () {
          Navigator.pop(context);
          Navigator.push(context, MaterialPageRoute(builder: (_) => const SosScreen()));
        },
      ),
      _M4Feature(
        icon: Icons.shield_rounded,
        label: 'Sécurité & GPS',
        subtitle: 'Suivi temps réel',
        onTap: () {
          Navigator.pop(context);
          Navigator.push(context, MaterialPageRoute(builder: (_) => const SecurityHubScreen()));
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
    final rawName = (_user?['fullName'] ?? _user?['full_name'] ?? '').toString().trim();
    final displayName = rawName.isNotEmpty ? rawName : 'Voyageur';
    final email = (_user?['email'] ?? '').toString().trim();
    final provider = (_user?['provider'] ?? 'local').toString();
    final initial = displayName.isNotEmpty ? displayName[0].toUpperCase() : 'U';

    return SafeArea(
      top: false,
      child: SingleChildScrollView(
        child: Column(
          children: [
            // ── 1. Hero Profile Header avec Dégradé & Avatar ──
            _buildHeroProfileCard(
              displayName: displayName,
              email: email,
              initial: initial,
              provider: provider,
            ),

            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20.0, vertical: 16.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // ── 2. Barre d'accès rapide (Stats / Raccourcis) ──
                  Row(
                    children: [
                      Expanded(
                        child: _buildQuickStatCard(
                          icon: Icons.favorite_rounded,
                          color: const Color(0xFFEF4444),
                          title: 'Favoris',
                          subtitle: 'Mes lieux',
                          onTap: () => Navigator.push(
                            context,
                            MaterialPageRoute(builder: (_) => const FavoritesScreen()),
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: _buildQuickStatCard(
                          icon: Icons.route_rounded,
                          color: const Color(0xFF1E60F8),
                          title: 'Trajets',
                          subtitle: 'Itinéraires',
                          onTap: () => Navigator.push(
                            context,
                            MaterialPageRoute(builder: (_) => const MyItinerariesScreen()),
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: _buildQuickStatCard(
                          icon: Icons.menu_book_rounded,
                          color: const Color(0xFFF59E0B),
                          title: 'Journal',
                          subtitle: 'Souvenirs',
                          onTap: () => Navigator.push(
                            context,
                            MaterialPageRoute(builder: (_) => const TravelJournalsScreen()),
                          ),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 24),

                  // ── 3. Section Sécurité & Urgences ──
                  _buildSectionTitle('SÉCURITÉ & SANTÉ'),
                  const SizedBox(height: 8),
                  _buildCardContainer([
                    _buildProfileTile(
                      icon: Icons.emergency_rounded,
                      iconColor: const Color(0xFFEF4444),
                      iconBgColor: const Color(0xFFFEF2F2),
                      title: 'Contacts d\'urgence & Bouton SOS',
                      subtitle: 'Alertes en direct et numéros des proches',
                      onTap: () => Navigator.push(
                        context,
                        MaterialPageRoute(builder: (_) => const SosScreen()),
                      ),
                    ),
                    const Divider(height: 1, indent: 56, endIndent: 16),
                    _buildProfileTile(
                      icon: Icons.shield_rounded,
                      iconColor: const Color(0xFF0EA5E9),
                      iconBgColor: const Color(0xFFF0F9FF),
                      title: 'Hub de Sécurité & Zones Sûres',
                      subtitle: 'Cartes, vigilance et numéros d\'assistance',
                      onTap: () => Navigator.push(
                        context,
                        MaterialPageRoute(builder: (_) => const SecurityHubScreen()),
                      ),
                    ),
                  ]),

                  const SizedBox(height: 24),

                  // ── 4. Section Voyage & Personnalisation ──
                  _buildSectionTitle('VOYAGE & EXPÉRIENCES'),
                  const SizedBox(height: 8),
                  _buildCardContainer([
                    _buildProfileTile(
                      icon: Icons.tune_rounded,
                      iconColor: const Color(0xFF8B5CF6),
                      iconBgColor: const Color(0xFFF5F3FF),
                      title: 'Préférences de voyage IA',
                      subtitle: 'Style, budget, climat & centres d\'intérêt',
                      onTap: () => Navigator.push(
                        context,
                        MaterialPageRoute(builder: (_) => const PreferencesScreen()),
                      ),
                    ),
                    const Divider(height: 1, indent: 56, endIndent: 16),
                    _buildProfileTile(
                      icon: Icons.travel_explore_rounded,
                      iconColor: const Color(0xFF10B981),
                      iconBgColor: const Color(0xFFECFDF5),
                      title: 'Destinations & Lieux touristiques',
                      subtitle: 'Découvrir la Tunisie et consulter les avis',
                      onTap: () => Navigator.push(
                        context,
                        MaterialPageRoute(builder: (_) => const SearchPlacesScreen()),
                      ),
                    ),
                  ]),

                  const SizedBox(height: 24),

                  // ── 5. Section Gestion du Compte ──
                  _buildSectionTitle('COMPTE & CONFIDENTIALITÉ'),
                  const SizedBox(height: 8),
                  _buildCardContainer([
                    _buildProfileTile(
                      icon: Icons.person_outline_rounded,
                      iconColor: const Color(0xFF1E60F8),
                      iconBgColor: const Color(0xFFEFF6FF),
                      title: 'Modifier mes coordonnées',
                      subtitle: 'Mettre à jour votre nom complet',
                      onTap: () => _showEditProfileModal(context),
                    ),
                    const Divider(height: 1, indent: 56, endIndent: 16),
                    _buildProfileTile(
                      icon: Icons.lock_outline_rounded,
                      iconColor: const Color(0xFF64748B),
                      iconBgColor: const Color(0xFFF1F5F9),
                      title: 'Sécurité du mot de passe',
                      subtitle: 'Modifier votre mot de passe d\'accès',
                      onTap: () => _showChangePasswordModal(context),
                    ),
                    const Divider(height: 1, indent: 56, endIndent: 16),
                    SwitchListTile(
                      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                      secondary: Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFEF3C7),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: const Icon(Icons.notifications_active_outlined, color: Color(0xFFD97706), size: 20),
                      ),
                      title: const Text(
                        'Notifications d\'alerte',
                        style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14, color: Color(0xFF0F172A)),
                      ),
                      subtitle: const Text(
                        'Alertes météo et sécurité en temps réel',
                        style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                      ),
                      value: _notificationsEnabled,
                      activeThumbColor: const Color(0xFF1E60F8),
                      activeTrackColor: const Color(0xFF93C5FD),
                      onChanged: (val) {
                        setState(() => _notificationsEnabled = val);
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text(val ? 'Notifications activées' : 'Notifications désactivées'),
                            duration: const Duration(seconds: 1),
                          ),
                        );
                      },
                    ),
                    const Divider(height: 1, indent: 56, endIndent: 16),
                    SwitchListTile(
                      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                      secondary: Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: const Color(0xFFE0E7FF),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: const Icon(Icons.location_on_outlined, color: Color(0xFF4338CA), size: 20),
                      ),
                      title: const Text(
                        'Partage de position GPS',
                        style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14, color: Color(0xFF0F172A)),
                      ),
                      subtitle: const Text(
                        'Recommandé pour l\'assistance SOS immédiate',
                        style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                      ),
                      value: _locationSharingEnabled,
                      activeThumbColor: const Color(0xFF1E60F8),
                      activeTrackColor: const Color(0xFF93C5FD),
                      onChanged: (val) {
                        setState(() => _locationSharingEnabled = val);
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text(val ? 'Partage GPS activé' : 'Partage GPS désactivé'),
                            duration: const Duration(seconds: 1),
                          ),
                        );
                      },
                    ),
                  ]),

                  const SizedBox(height: 24),

                  // ── 6. Section Application & Support ──
                  _buildSectionTitle('APPLICATION & SUPPORT'),
                  const SizedBox(height: 8),
                  _buildCardContainer([
                    _buildProfileTile(
                      icon: Icons.info_outline_rounded,
                      iconColor: const Color(0xFF475569),
                      iconBgColor: const Color(0xFFF8FAFC),
                      title: 'À propos de SafeTrip',
                      subtitle: 'Version 1.0.0 • Guide & sécurité',
                      onTap: _showAboutDialog,
                    ),
                    const Divider(height: 1, indent: 56, endIndent: 16),
                    _buildProfileTile(
                      icon: Icons.support_agent_rounded,
                      iconColor: const Color(0xFF1E60F8),
                      iconBgColor: const Color(0xFFEFF6FF),
                      title: 'Assistance & Support 24/7',
                      subtitle: 'Contacter notre équipe technique',
                      onTap: _showSupportDialog,
                    ),
                  ]),

                  const SizedBox(height: 28),

                  // ── 7. Bouton Déconnexion Professionnel ──
                  OutlinedButton.icon(
                    icon: const Icon(Icons.logout_rounded, color: Color(0xFFEF4444), size: 20),
                    label: const Text(
                      'Se déconnecter',
                      style: TextStyle(color: Color(0xFFEF4444), fontWeight: FontWeight.w700, fontSize: 15),
                    ),
                    style: OutlinedButton.styleFrom(
                      backgroundColor: const Color(0xFFFEF2F2),
                      side: BorderSide(color: const Color(0xFFEF4444).withValues(alpha: 0.3)),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                      padding: const EdgeInsets.symmetric(vertical: 16),
                    ),
                    onPressed: _showLogoutConfirmationDialog,
                  ),

                  const SizedBox(height: 36),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ── Carte d'en-tête (Hero) du profil ──
  Widget _buildHeroProfileCard({
    required String displayName,
    required String email,
    required String initial,
    required String provider,
  }) {
    String providerLabel = 'Membre SafeTrip';
    if (provider.toLowerCase() == 'google') providerLabel = 'Compte Google';
    if (provider.toLowerCase() == 'facebook') providerLabel = 'Compte Facebook';

    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFF1E60F8), Color(0xFF0F172A)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.only(
          bottomLeft: Radius.circular(32),
          bottomRight: Radius.circular(32),
        ),
      ),
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 28),
          child: Column(
            children: [
              // Barre supérieure du header
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  IconButton(
                    icon: const Icon(Icons.arrow_back_ios_new_rounded, color: Colors.white, size: 20),
                    onPressed: () => setState(() => _currentIndex = 0),
                  ),
                  const Text(
                    'Mon Profil',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 18,
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.3,
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.logout_rounded, color: Colors.white, size: 22),
                    tooltip: 'Déconnexion',
                    onPressed: _showLogoutConfirmationDialog,
                  ),
                ],
              ),

              const SizedBox(height: 12),

              // Avatar avec anneau blanc et badge
              Stack(
                alignment: Alignment.bottomRight,
                children: [
                  Container(
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(color: Colors.white, width: 3.5),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.25),
                          blurRadius: 14,
                          offset: const Offset(0, 6),
                        ),
                      ],
                    ),
                    child: CircleAvatar(
                      radius: 44,
                      backgroundColor: Colors.white,
                      child: Text(
                        initial,
                        style: const TextStyle(
                          fontSize: 38,
                          fontWeight: FontWeight.w900,
                          color: Color(0xFF1E60F8),
                        ),
                      ),
                    ),
                  ),
                  GestureDetector(
                    onTap: () => _showEditProfileModal(context),
                    child: Container(
                      padding: const EdgeInsets.all(7),
                      decoration: BoxDecoration(
                        color: const Color(0xFF1E60F8),
                        shape: BoxShape.circle,
                        border: Border.all(color: Colors.white, width: 2),
                      ),
                      child: const Icon(Icons.edit_rounded, color: Colors.white, size: 14),
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 14),

              // Nom de l'utilisateur
              Text(
                displayName,
                textAlign: TextAlign.center,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 22,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -0.3,
                ),
              ),

              const SizedBox(height: 4),

              // Email
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.mail_outline_rounded, color: Colors.white70, size: 14),
                  const SizedBox(width: 6),
                  Text(
                    email.isNotEmpty ? email : 'Non renseigné',
                    style: const TextStyle(color: Colors.white70, fontSize: 13),
                  ),
                ],
              ),

              const SizedBox(height: 14),

              // Badges : Vérifié + Type de connexion
              Wrap(
                alignment: WrapAlignment.center,
                spacing: 8,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: const Color(0xFF10B981).withValues(alpha: 0.2),
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: const Color(0xFF10B981).withValues(alpha: 0.6)),
                    ),
                    child: const Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(Icons.check_circle_rounded, color: Color(0xFF10B981), size: 13),
                        SizedBox(width: 5),
                        Text(
                          'Compte Vérifié',
                          style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w700),
                        ),
                      ],
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Text(
                      providerLabel,
                      style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w600),
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 16),

              // Bouton Modifier profil élégant
              OutlinedButton.icon(
                icon: const Icon(Icons.edit_outlined, size: 14, color: Colors.white),
                label: const Text('Modifier le profil', style: TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w700)),
                style: OutlinedButton.styleFrom(
                  side: const BorderSide(color: Colors.white60),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                  padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 8),
                ),
                onPressed: () => _showEditProfileModal(context),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // ── Carte stat rapide ──
  Widget _buildQuickStatCard({
    required IconData icon,
    required Color color,
    required String title,
    required String subtitle,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 10),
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
        child: Column(
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: color.withValues(alpha: 0.12),
                shape: BoxShape.circle,
              ),
              child: Icon(icon, color: color, size: 20),
            ),
            const SizedBox(height: 8),
            Text(
              title,
              style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13, color: Color(0xFF0F172A)),
            ),
            const SizedBox(height: 2),
            Text(
              subtitle,
              style: const TextStyle(fontSize: 11, color: Color(0xFF64748B)),
            ),
          ],
        ),
      ),
    );
  }

  // ── Titre de section ──
  Widget _buildSectionTitle(String title) {
    return Text(
      title,
      style: const TextStyle(
        fontSize: 11,
        fontWeight: FontWeight.w800,
        color: Color(0xFF64748B),
        letterSpacing: 1.1,
      ),
    );
  }

  // ── Conteneur de groupe de cartes ──
  Widget _buildCardContainer(List<Widget> children) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.02),
            blurRadius: 10,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        children: children,
      ),
    );
  }

  // ── Ligne / Tuile d'option de profil ──
  Widget _buildProfileTile({
    required IconData icon,
    required Color iconColor,
    required Color iconBgColor,
    required String title,
    required String subtitle,
    required VoidCallback onTap,
  }) {
    return ListTile(
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
      leading: Container(
        padding: const EdgeInsets.all(9),
        decoration: BoxDecoration(
          color: iconBgColor,
          borderRadius: BorderRadius.circular(12),
        ),
        child: Icon(icon, color: iconColor, size: 20),
      ),
      title: Text(
        title,
        style: const TextStyle(
          fontWeight: FontWeight.w700,
          fontSize: 14,
          color: Color(0xFF0F172A),
        ),
      ),
      subtitle: Text(
        subtitle,
        style: const TextStyle(
          fontSize: 12,
          color: Color(0xFF64748B),
        ),
      ),
      trailing: const Icon(Icons.arrow_forward_ios_rounded, size: 14, color: Color(0xFF94A3B8)),
      onTap: onTap,
    );
  }

  // ── Dialogue Modal Moderne : Modifier le Profil ──
  void _showEditProfileModal(BuildContext context) {
    final rawName = (_user?['fullName'] ?? _user?['full_name'] ?? '').toString().trim();
    final nameController = TextEditingController(text: rawName);
    bool isSaving = false;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            return Container(
              decoration: const BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.only(
                  topLeft: Radius.circular(24),
                  topRight: Radius.circular(24),
                ),
              ),
              padding: EdgeInsets.fromLTRB(
                24,
                20,
                24,
                MediaQuery.of(context).viewInsets.bottom + 24,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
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
                  const Text(
                    'Modifier mon profil',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: Color(0xFF0F172A)),
                  ),
                  const SizedBox(height: 4),
                  const Text(
                    'Votre nom sera affiché sur l\'accueil et sur vos avis partagés.',
                    style: TextStyle(fontSize: 13, color: Color(0xFF64748B)),
                  ),
                  const SizedBox(height: 20),
                  TextField(
                    controller: nameController,
                    decoration: InputDecoration(
                      labelText: 'Nom complet',
                      prefixIcon: const Icon(Icons.person_outline_rounded, color: Color(0xFF1E60F8)),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                  ),
                  const SizedBox(height: 16),
                  TextField(
                    controller: TextEditingController(text: _user?['email'] ?? ''),
                    readOnly: true,
                    decoration: InputDecoration(
                      labelText: 'Adresse e-mail (Identifiant)',
                      prefixIcon: const Icon(Icons.mail_outline_rounded, color: Color(0xFF64748B)),
                      suffixIcon: const Tooltip(
                        message: 'L\'email ne peut pas être modifié',
                        child: Icon(Icons.lock_outline_rounded, size: 18, color: Color(0xFF94A3B8)),
                      ),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
                      filled: true,
                      fillColor: const Color(0xFFF8FAFC),
                    ),
                  ),
                  const SizedBox(height: 24),
                  ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF1E60F8),
                      foregroundColor: Colors.white,
                      elevation: 0,
                      padding: const EdgeInsets.symmetric(vertical: 16),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                    onPressed: isSaving
                        ? null
                        : () async {
                            final newName = nameController.text.trim();
                            if (newName.isEmpty) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(content: Text('Veuillez entrer un nom valide'), backgroundColor: Colors.red),
                              );
                              return;
                            }
                            setModalState(() => isSaving = true);
                            try {
                              final result = await ApiService.updateProfile(newName);
                              if (!mounted) return;
                              if (result['success'] == true) {
                                Navigator.pop(ctx);
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(content: Text('Profil mis à jour avec succès'), backgroundColor: Colors.green),
                                );
                                _loadUser();
                              } else {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(content: Text(result['message'] ?? 'Erreur'), backgroundColor: Colors.red),
                                );
                              }
                            } catch (_) {
                              if (!mounted) return;
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(content: Text('Erreur de connexion serveur'), backgroundColor: Colors.red),
                              );
                            } finally {
                              setModalState(() => isSaving = false);
                            }
                          },
                    child: isSaving
                        ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                        : const Text('Enregistrer les modifications', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  // ── Dialogue Modal Moderne : Changer de Mot de Passe ──
  void _showChangePasswordModal(BuildContext context) {
    final currentController = TextEditingController();
    final newController = TextEditingController();
    final confirmController = TextEditingController();
    bool isSaving = false;
    bool obscureCurrent = true;
    bool obscureNew = true;
    bool obscureConfirm = true;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            return Container(
              decoration: const BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.only(
                  topLeft: Radius.circular(24),
                  topRight: Radius.circular(24),
                ),
              ),
              padding: EdgeInsets.fromLTRB(
                24,
                20,
                24,
                MediaQuery.of(context).viewInsets.bottom + 24,
              ),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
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
                    const Text(
                      'Changer de mot de passe',
                      style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: Color(0xFF0F172A)),
                    ),
                    const SizedBox(height: 4),
                    const Text(
                      'Votre nouveau mot de passe doit comporter au moins 8 caractères.',
                      style: TextStyle(fontSize: 13, color: Color(0xFF64748B)),
                    ),
                    const SizedBox(height: 20),
                    TextField(
                      controller: currentController,
                      obscureText: obscureCurrent,
                      decoration: InputDecoration(
                        labelText: 'Mot de passe actuel',
                        prefixIcon: const Icon(Icons.lock_outline_rounded, color: Color(0xFF64748B)),
                        suffixIcon: IconButton(
                          icon: Icon(obscureCurrent ? Icons.visibility_off : Icons.visibility, color: Colors.grey),
                          onPressed: () => setModalState(() => obscureCurrent = !obscureCurrent),
                        ),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                    ),
                    const SizedBox(height: 16),
                    TextField(
                      controller: newController,
                      obscureText: obscureNew,
                      decoration: InputDecoration(
                        labelText: 'Nouveau mot de passe',
                        prefixIcon: const Icon(Icons.key_rounded, color: Color(0xFF1E60F8)),
                        suffixIcon: IconButton(
                          icon: Icon(obscureNew ? Icons.visibility_off : Icons.visibility, color: Colors.grey),
                          onPressed: () => setModalState(() => obscureNew = !obscureNew),
                        ),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                    ),
                    const SizedBox(height: 16),
                    TextField(
                      controller: confirmController,
                      obscureText: obscureConfirm,
                      decoration: InputDecoration(
                        labelText: 'Confirmer le nouveau mot de passe',
                        prefixIcon: const Icon(Icons.check_circle_outline_rounded, color: Color(0xFF1E60F8)),
                        suffixIcon: IconButton(
                          icon: Icon(obscureConfirm ? Icons.visibility_off : Icons.visibility, color: Colors.grey),
                          onPressed: () => setModalState(() => obscureConfirm = !obscureConfirm),
                        ),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                    ),
                    const SizedBox(height: 24),
                    ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF1E60F8),
                        foregroundColor: Colors.white,
                        elevation: 0,
                        padding: const EdgeInsets.symmetric(vertical: 16),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                      onPressed: isSaving
                          ? null
                          : () async {
                              final current = currentController.text;
                              final newPass = newController.text;
                              final confirm = confirmController.text;

                              if (current.isEmpty || newPass.isEmpty) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(content: Text('Veuillez remplir tous les champs'), backgroundColor: Colors.red),
                                );
                                return;
                              }
                              if (newPass.length < 8) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(content: Text('Le nouveau mot de passe doit faire au moins 8 caractères'), backgroundColor: Colors.red),
                                );
                                return;
                              }
                              if (newPass != confirm) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(content: Text('Les deux mots de passe ne correspondent pas'), backgroundColor: Colors.red),
                                );
                                return;
                              }

                              setModalState(() => isSaving = true);
                              try {
                                final result = await ApiService.changePassword(current, newPass);
                                if (!mounted) return;
                                if (result['success'] == true) {
                                  Navigator.pop(ctx);
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    const SnackBar(content: Text('Mot de passe modifié avec succès'), backgroundColor: Colors.green),
                                  );
                                } else {
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    SnackBar(content: Text(result['message'] ?? 'Erreur'), backgroundColor: Colors.red),
                                  );
                                }
                              } catch (_) {
                                if (!mounted) return;
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(content: Text('Erreur de connexion serveur'), backgroundColor: Colors.red),
                                );
                              } finally {
                                setModalState(() => isSaving = false);
                              }
                            },
                      child: isSaving
                          ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                          : const Text('Mettre à jour le mot de passe', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  // ── Dialogue Confirmation Déconnexion ──
  void _showLogoutConfirmationDialog() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: const Row(
          children: [
            Icon(Icons.logout_rounded, color: Color(0xFFEF4444)),
            SizedBox(width: 10),
            Text('Déconnexion', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
          ],
        ),
        content: const Text(
          'Êtes-vous sûr de vouloir vous déconnecter de votre compte SafeTrip ?',
          style: TextStyle(fontSize: 14, color: Color(0xFF475569)),
        ),
        actionsPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Annuler', style: TextStyle(color: Color(0xFF64748B), fontWeight: FontWeight.bold)),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFFEF4444),
              foregroundColor: Colors.white,
              elevation: 0,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
            onPressed: () {
              Navigator.pop(ctx);
              _logout();
            },
            child: const Text('Se déconnecter', style: TextStyle(fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );
  }

  // ── Dialogue À Propos ──
  void _showAboutDialog() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
        title: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: const Color(0xFF1E60F8).withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(12),
              ),
              child: const Icon(Icons.shield_rounded, color: Color(0xFF1E60F8), size: 24),
            ),
            const SizedBox(width: 12),
            const Text('SafeTrip Mobile', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 18)),
          ],
        ),
        content: const Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Version 1.0.0 (Release 2026)',
              style: TextStyle(fontWeight: FontWeight.w700, color: Color(0xFF1E60F8), fontSize: 13),
            ),
            SizedBox(height: 10),
            Text(
              'SafeTrip est votre plateforme intelligente de voyage et d\'assistance. Elle combine la découverte touristique en Tunisie, la planification d\'itinéraires par IA et la sécurité active avec bouton d\'urgence SOS.',
              style: TextStyle(fontSize: 13, color: Color(0xFF475569), height: 1.45),
            ),
            SizedBox(height: 14),
            Divider(),
            SizedBox(height: 6),
            Text(
              'Plateforme sécurisée • Tous droits réservés',
              style: TextStyle(fontSize: 12, color: Color(0xFF94A3B8)),
            ),
          ],
        ),
        actions: [
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF1E60F8),
              foregroundColor: Colors.white,
              elevation: 0,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
            ),
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Fermer', style: TextStyle(fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );
  }

  // ── Dialogue Support / Assistance ──
  void _showSupportDialog() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
        title: const Row(
          children: [
            Icon(Icons.support_agent_rounded, color: Color(0xFF1E60F8), size: 26),
            SizedBox(width: 10),
            Text('Support 24/7', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
          ],
        ),
        content: const Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Notre équipe d\'assistance voyageur est à votre disposition en permanence.',
              style: TextStyle(fontSize: 13, color: Color(0xFF475569)),
            ),
            SizedBox(height: 14),
            Row(
              children: [
                Icon(Icons.email_outlined, color: Color(0xFF1E60F8), size: 18),
                SizedBox(width: 8),
                Text('contact@safetrip.com', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
              ],
            ),
            SizedBox(height: 8),
            Row(
              children: [
                Icon(Icons.phone_outlined, color: Color(0xFF10B981), size: 18),
                SizedBox(width: 8),
                Text('+216 71 000 000 (Tunisie)', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
              ],
            ),
          ],
        ),
        actions: [
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF1E60F8),
              foregroundColor: Colors.white,
              elevation: 0,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
            ),
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Compris', style: TextStyle(fontWeight: FontWeight.bold)),
          ),
        ],
      ),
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

