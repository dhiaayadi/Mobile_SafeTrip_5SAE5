import 'dart:async';
import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import '../models/place.dart';
import '../services/place_service.dart';
import '../widgets/place_card.dart';
import '../../../services/location_service.dart';
import 'place_detail_screen.dart';
import 'edit_place_screen.dart';
import 'map_screen.dart';
import '../../../widgets/safetrip_background.dart';
import '../../../widgets/custom_bottom_nav_bar.dart';

class SearchPlacesScreen extends StatefulWidget {
  final String? initialQuery;
  const SearchPlacesScreen({super.key, this.initialQuery});

  @override
  State<SearchPlacesScreen> createState() => _SearchPlacesScreenState();
}

class _CategoryItem {
  final String id;
  final String label;
  final IconData icon;
  final Color color;

  const _CategoryItem({
    required this.id,
    required this.label,
    required this.icon,
    required this.color,
  });
}

class _SearchPlacesScreenState extends State<SearchPlacesScreen> {
  final PlaceService _placeService = PlaceService();
  final TextEditingController _searchController = TextEditingController();

  final List<_CategoryItem> _categories = const [
    _CategoryItem(id: 'all', label: 'Tous', icon: Icons.explore_rounded, color: Colors.blueAccent),
    _CategoryItem(id: 'hotel', label: 'Hôtels', icon: Icons.hotel_rounded, color: Colors.indigo),
    _CategoryItem(id: 'restaurant', label: 'Restaurants', icon: Icons.restaurant_rounded, color: Colors.orange),
    _CategoryItem(id: 'pharmacie', label: 'Pharmacies', icon: Icons.local_pharmacy_rounded, color: Colors.green),
    _CategoryItem(id: 'hopital', label: 'Hôpitaux', icon: Icons.local_hospital_rounded, color: Colors.red),
    _CategoryItem(id: 'commissariat', label: 'Commissariats', icon: Icons.local_police_rounded, color: Colors.blue),
    _CategoryItem(id: 'site_touristique', label: 'Tourisme', icon: Icons.account_balance_rounded, color: Colors.purple),
    _CategoryItem(id: 'commerce', label: 'Commerces', icon: Icons.shopping_bag_rounded, color: Colors.teal),
  ];

  String _selectedCategory = 'all';
  String _sortBy = 'distance'; // 'distance' ou 'rating'
  bool _isLoading = false;
  bool _isGridView = false; // Bascule entre ListView et GridView
  List<Place> _places = [];

  // Position GPS réelle du voyageur
  double? _userLat;
  double? _userLng;
  bool _gpsReady = false;
  StreamSubscription<Position>? _positionSubscription;

  @override
  void initState() {
    super.initState();
    if (widget.initialQuery != null && widget.initialQuery!.isNotEmpty) {
      _searchController.text = widget.initialQuery!;
    }
    _initGpsAndLoad();
    _listenToLiveGps();
  }

  @override
  void dispose() {
    _positionSubscription?.cancel();
    _searchController.dispose();
    super.dispose();
  }

  /// Écoute en direct les changements de position GPS
  /// Recalcule automatiquement les distances et temps d'arrivée à chaque déplacement !
  void _listenToLiveGps() {
    _positionSubscription = LocationService.getPositionStream(
      accuracy: LocationAccuracy.medium,
      distanceFilter: 0, // Réagit instantanément à chaque clic dans l'émulateur
    ).listen((pos) {
      if (!mounted) return;
      debugPrint('📍 GPS Auto-Update Émulateur: ${pos.latitude}, ${pos.longitude}');
      setState(() {
        _userLat = pos.latitude;
        _userLng = pos.longitude;
        _gpsReady = true;
      });
      _loadPlaces(silent: true);
    }, onError: (err) {
      debugPrint('Stream GPS error: $err');
    });
  }

  /// Initialise le GPS du voyageur puis charge les lieux avec distances réelles
  Future<void> _initGpsAndLoad() async {
    setState(() => _isLoading = true);

    final position = await LocationService.getCurrentPosition(
      timeLimit: const Duration(seconds: 5),
    );

    if (position != null && mounted) {
      setState(() {
        _userLat = position.latitude;
        _userLng = position.longitude;
        _gpsReady = true;
      });
    } else if (mounted) {
      // Fallback : centre de Tunis
      setState(() {
        _userLat = LocationService.defaultLatitude;
        _userLng = LocationService.defaultLongitude;
        _gpsReady = false;
      });
    }

    await _loadPlaces();
  }

  Future<void> _loadPlaces({bool silent = false}) async {
    if (!silent) {
      setState(() => _isLoading = true);
    }

    try {
      final results = await _placeService.searchPlaces(
        query: _searchController.text,
        categoryType: _selectedCategory,
        latitude: _userLat,
        longitude: _userLng,
      );

      // Tri local
      if (_sortBy == 'distance') {
        results.sort((a, b) => a.distance.compareTo(b.distance));
      } else {
        results.sort((a, b) => b.rating.compareTo(a.rating));
      }

      if (mounted) {
        setState(() {
          _places = results;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  // Navigation vers la page détail du lieu
  void _navigateToDetail(Place place) async {
    await Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => PlaceDetailScreen(place: place),
      ),
    );
    _loadPlaces();
  }

  /// Ouvre la carte interactive avec l'itinéraire GPS
  void _openMapWithRoute(Place place) {
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => MapScreen(place: place),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      backgroundColor: Colors.transparent,
      bottomNavigationBar: const SafeTripBottomNavBar(currentIndex: 1),
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'SafeTrip Explorer',
              style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18),
            ),
            Row(
              children: [
                Icon(
                  _placeService.isConnectedToBackend
                      ? Icons.cloud_done
                      : _gpsReady
                          ? Icons.gps_fixed_rounded
                          : Icons.dns_rounded,
                  size: 13,
                  color: _placeService.isConnectedToBackend
                      ? Colors.greenAccent
                      : _gpsReady
                          ? Colors.lightGreenAccent
                          : Colors.orangeAccent,
                ),
                const SizedBox(width: 4),
                Text(
                  _userLat != null
                      ? 'GPS : ${_userLat?.toStringAsFixed(4)}, ${_userLng?.toStringAsFixed(4)}'
                      : 'Recherche GPS...',
                  style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w400),
                ),
              ],
            ),
          ],
        ),
        actions: [
          // Bouton Bascule ListView / GridView
          IconButton(
            tooltip: _isGridView ? 'Passer en Liste' : 'Passer en Grille',
            icon: Icon(_isGridView ? Icons.view_list_rounded : Icons.grid_view_rounded),
            onPressed: () {
              setState(() {
                _isGridView = !_isGridView;
              });
            },
          ),
          IconButton(
            tooltip: 'Rafraîchir',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: _initGpsAndLoad,
          ),
          PopupMenuButton<String>(
            icon: const Icon(Icons.tune_rounded),
            tooltip: 'Trier par',
            onSelected: (value) {
              setState(() {
                _sortBy = value;
              });
              _loadPlaces();
            },
            itemBuilder: (context) => [
              PopupMenuItem(
                value: 'distance',
                child: Row(
                  children: [
                    Icon(
                      Icons.near_me_rounded,
                      color: _sortBy == 'distance' ? theme.colorScheme.primary : Colors.grey,
                      size: 18,
                    ),
                    const SizedBox(width: 8),
                    const Text('Plus proches d\'abord'),
                  ],
                ),
              ),
              PopupMenuItem(
                value: 'rating',
                child: Row(
                  children: [
                    Icon(
                      Icons.star_rounded,
                      color: _sortBy == 'rating' ? Colors.amber : Colors.grey,
                      size: 18,
                    ),
                    const SizedBox(width: 8),
                    const Text('Mieux notés d\'abord'),
                  ],
                ),
              ),
            ],
          ),
        ],
      ),
      body: SafeTripBackground(
        child: Column(
        children: [
          // 1. Barre de recherche moderne
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
            child: Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.04),
                    blurRadius: 10,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: TextField(
                controller: _searchController,
                textInputAction: TextInputAction.search,
                onChanged: (_) => _loadPlaces(),
                decoration: InputDecoration(
                  hintText: 'Rechercher un lieu, restaurant, hôpital...',
                  hintStyle: TextStyle(color: Colors.grey.shade400, fontSize: 14),
                  prefixIcon: const Icon(Icons.search_rounded, color: Colors.blueAccent),
                  suffixIcon: _searchController.text.isNotEmpty
                      ? IconButton(
                          icon: const Icon(Icons.close_rounded, size: 18),
                          onPressed: () {
                            _searchController.clear();
                            _loadPlaces();
                          },
                        )
                      : null,
                  border: InputBorder.none,
                  contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                ),
              ),
            ),
          ),

          // 2. Filtres horizontaux par catégorie
          SizedBox(
            height: 52,
            child: ListView.builder(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              scrollDirection: Axis.horizontal,
              itemCount: _categories.length,
              itemBuilder: (context, index) {
                final category = _categories[index];
                final isSelected = _selectedCategory == category.id;

                return Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 4),
                  child: FilterChip(
                    avatar: Icon(
                      category.icon,
                      size: 16,
                      color: isSelected ? Colors.white : category.color,
                    ),
                    label: Text(category.label),
                    labelStyle: TextStyle(
                      fontSize: 13,
                      fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
                      color: isSelected ? Colors.white : Colors.black87,
                    ),
                    selected: isSelected,
                    selectedColor: category.color,
                    backgroundColor: Colors.white,
                    side: BorderSide(
                      color: isSelected ? category.color : Colors.grey.shade200,
                      width: 1,
                    ),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(20),
                    ),
                    showCheckmark: false,
                    onSelected: (bool selected) {
                      setState(() {
                        _selectedCategory = category.id;
                      });
                      _loadPlaces();
                    },
                  ),
                );
              },
            ),
          ),

          // 3. Indicateur de statut & mode d'affichage
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  '${_places.length} lieu(x) trouvé(s)',
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: Colors.blueGrey.shade700,
                  ),
                ),
                Text(
                  _isGridView ? 'Mode Grille' : 'Mode Liste',
                  style: TextStyle(
                    fontSize: 11,
                    color: Colors.grey.shade600,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
          ),

          // 4. Affichage dynamique : ListView.builder OU GridView.builder
          Expanded(
            child: _isLoading
                ? const Center(child: CircularProgressIndicator())
                : _places.isEmpty
                    ? _buildEmptyState()
                    : RefreshIndicator(
                        onRefresh: _initGpsAndLoad,
                        child: _isGridView
                            // GRIDVIEW
                            ? GridView.builder(
                                padding: const EdgeInsets.fromLTRB(16, 8, 16, 20),
                                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                                  crossAxisCount: 2,
                                  childAspectRatio: 1.15,
                                  crossAxisSpacing: 10,
                                  mainAxisSpacing: 10,
                                ),
                                itemCount: _places.length,
                                itemBuilder: (context, index) {
                                  final place = _places[index];
                                  return PlaceCard(
                                    place: place,
                                    isGridMode: true,
                                    onTap: () => _navigateToDetail(place),
                                    onDirectionsTap: () => _openMapWithRoute(place),
                                  );
                                },
                              )
                            // LISTVIEW
                            : ListView.builder(
                                padding: const EdgeInsets.fromLTRB(16, 4, 16, 20),
                                itemCount: _places.length,
                                itemBuilder: (context, index) {
                                  final place = _places[index];
                                  return PlaceCard(
                                    place: place,
                                    isGridMode: false,
                                    onTap: () => _navigateToDetail(place),
                                    onDirectionsTap: () => _openMapWithRoute(place),
                                  );
                                },
                              ),
                      ),
          ),
        ],
      ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: Colors.teal,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_location_alt_rounded),
        label: const Text('Ajouter un lieu', style: TextStyle(fontWeight: FontWeight.bold)),
        onPressed: () async {
          final Place? newPlace = await Navigator.push<Place>(
            context,
            MaterialPageRoute(builder: (context) => const EditPlaceScreen()),
          );
          if (newPlace != null) {
            _loadPlaces();
          }
        },
      ),
    );
  }

  Widget _buildEmptyState() {
    return Center(
      child: SingleChildScrollView(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(Icons.search_off_rounded, size: 72, color: Colors.grey.shade400),
              const SizedBox(height: 16),
              const Text(
                'Aucun lieu trouvé',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 8),
              Text(
                'Essayez de modifier votre mot-clé ou changez de catégorie.',
                textAlign: TextAlign.center,
                style: TextStyle(color: Colors.grey.shade600, fontSize: 13),
              ),
              const SizedBox(height: 20),
              OutlinedButton.icon(
                icon: const Icon(Icons.refresh_rounded),
                label: const Text('Réinitialiser les filtres'),
                onPressed: () {
                  _searchController.clear();
                  setState(() {
                    _selectedCategory = 'all';
                  });
                  _loadPlaces();
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}
