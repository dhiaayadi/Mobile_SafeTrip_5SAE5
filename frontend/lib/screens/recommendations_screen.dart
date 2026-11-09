import 'package:flutter/material.dart';
import '../models/module4_models.dart';
import '../services/module4_api_service.dart';
import '../services/weather_service.dart';
import '../services/location_service.dart';
import '../widgets/custom_bottom_nav_bar.dart';
import 'activity_detail_screen.dart';
import 'preferences_screen.dart';
import 'itinerary_planner_screen.dart';
import '../widgets/safetrip_background.dart';

class RecommendationsScreen extends StatefulWidget {
  const RecommendationsScreen({super.key});

  @override
  State<RecommendationsScreen> createState() => _RecommendationsScreenState();
}

class _RecommendationsScreenState extends State<RecommendationsScreen> {
  List<RecommendationModel> _recommendations = [];
  List<SuggestionModel> _suggestions = [];
  bool _isLoading = true;
  bool _isRefreshing = false;

  // Real-time Weather & GPS state
  WeatherData? _liveWeather;
  double? _userLatitude;
  double? _userLongitude;
  bool _isLoadingWeather = false;

  @override
  void initState() {
    super.initState();
    _loadData();
    // Lazy: Weather and GPS are fetched on demand when user taps refresh or card
  }

  Future<void> _fetchLiveWeatherAndGps() async {
    if (_isLoadingWeather) return;
    setState(() => _isLoadingWeather = true);
    try {
      final position = await LocationService.getCurrentPosition();
      final lat = position?.latitude ?? LocationService.defaultLatitude;
      final lng = position?.longitude ?? LocationService.defaultLongitude;

      final weather = await WeatherService.getWeather(
        latitude: lat,
        longitude: lng,
        locationName: position != null ? 'Votre position' : 'Tunis (Défaut)',
      );

      if (mounted) {
        setState(() {
          _liveWeather = weather;
          _userLatitude = position?.latitude;
          _userLongitude = position?.longitude;
          _isLoadingWeather = false;
        });

        // Contextual suggestions based on live weather & GPS
        final triggerType = weather.isRain ? 'weather_rainy' : 'weather_sunny';
        final weatherSuggs = await Module4ApiService.generateSuggestions(
          triggerType,
          triggerData: {
            'latitude': lat,
            'longitude': lng,
            'temp': weather.temperature,
            'condition': weather.condition,
          },
        );

        if (mounted && weatherSuggs.isNotEmpty) {
          setState(() {
            _suggestions = weatherSuggs;
          });
        }
      }
    } catch (e) {
      debugPrint('Error fetching weather/GPS: $e');
      if (mounted) setState(() => _isLoadingWeather = false);
    }
  }

  Future<void> _loadData() async {
    setState(() => _isLoading = true);
    try {
      final recs = await Module4ApiService.getRecommendations();
      final suggs = await Module4ApiService.getActiveSuggestions();
      if (mounted) {
        setState(() {
          _recommendations = recs;
          _suggestions = suggs;
          _isLoading = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _refreshRecommendations() async {
    setState(() => _isRefreshing = true);
    try {
      final recs = await Module4ApiService.refreshRecommendations();
      final suggs = await Module4ApiService.getActiveSuggestions();
      if (mounted) {
        setState(() {
          _recommendations = recs;
          _suggestions = suggs;
          _isRefreshing = false;
        });
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Recommendations refreshed based on your preferences!'),
            backgroundColor: Colors.green,
          ),
        );
      }
    } catch (e) {
      if (mounted) setState(() => _isRefreshing = false);
    }
  }

  Future<void> _dismissSuggestion(String id) async {
    try {
      await Module4ApiService.dismissSuggestion(id);
      setState(() {
        _suggestions.removeWhere((s) => s.id == id);
      });
    } catch (_) {}
  }

  Future<void> _triggerSuggestion(String type) async {
    try {
      Map<String, dynamic>? data;
      if (_userLatitude != null && _userLongitude != null) {
        data = {
          'latitude': _userLatitude,
          'longitude': _userLongitude,
          'temp': _liveWeather?.temperature ?? 22.0,
          'condition': _liveWeather?.condition ?? 'Normal',
        };
      } else if (_liveWeather != null) {
        data = {
          'temp': _liveWeather!.temperature,
          'condition': _liveWeather!.condition,
        };
      }

      final newSuggs = await Module4ApiService.generateSuggestions(type, triggerData: data);
      if (mounted) {
        setState(() {
          _suggestions = newSuggs;
        });
      }
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    const primaryColor = Color(0xFF1a2a5e);

    return Scaffold(
      backgroundColor: Colors.transparent,
      bottomNavigationBar: const SafeTripBottomNavBar(currentIndex: 0),
      appBar: AppBar(
        title: const Text('For You', style: TextStyle(fontWeight: FontWeight.bold)),
        backgroundColor: Colors.white,
        elevation: 0,
        foregroundColor: primaryColor,
        actions: [
          IconButton(
            tooltip: 'Edit Preferences',
            icon: const Icon(Icons.tune),
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => const PreferencesScreen()),
              ).then((_) => _refreshRecommendations());
            },
          ),
          IconButton(
            tooltip: 'Refresh',
            icon: _isRefreshing
                ? const SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.refresh),
            onPressed: _isRefreshing ? null : _refreshRecommendations,
          ),
        ],
      ),
      body: SafeTripBackground(
        child: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _loadData,
              child: ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  // Preferences Banner / Callout
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [Color(0xFF1a2a5e), Color(0xFF0369a1)],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                      ),
                      borderRadius: BorderRadius.circular(16),
                      boxShadow: [
                        BoxShadow(
                          color: const Color(0xFF1a2a5e).withOpacity(0.2),
                          blurRadius: 10,
                          offset: const Offset(0, 4),
                        ),
                      ],
                    ),
                    child: Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: Colors.white.withOpacity(0.15),
                            shape: BoxShape.circle,
                          ),
                          child: const Icon(Icons.auto_awesome, color: Colors.amber, size: 28),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: const [
                              Text(
                                'Personalized Suggestions',
                                style: TextStyle(
                                  color: Colors.white,
                                  fontWeight: FontWeight.bold,
                                  fontSize: 15,
                                ),
                              ),
                              SizedBox(height: 4),
                              Text(
                                'Tailored to your travel style, preferred climate & budget.',
                                style: TextStyle(color: Colors.white70, fontSize: 12),
                              ),
                            ],
                          ),
                        ),
                        TextButton(
                          onPressed: () {
                            Navigator.push(
                              context,
                              MaterialPageRoute(builder: (_) => const PreferencesScreen()),
                            ).then((_) => _refreshRecommendations());
                          },
                          style: TextButton.styleFrom(
                            backgroundColor: Colors.white,
                            foregroundColor: primaryColor,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(10),
                            ),
                          ),
                          child: const Text('Edit Style', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 16),

                  // Day Planner Shortcut Card
                  Card(
                    elevation: 1,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                    child: InkWell(
                      onTap: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(builder: (_) => const ItineraryPlannerScreen()),
                        );
                      },
                      borderRadius: BorderRadius.circular(16),
                      child: Padding(
                        padding: const EdgeInsets.all(16.0),
                        child: Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(
                                color: const Color(0xFF22d3ee).withValues(alpha: 0.15),
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: const Icon(Icons.route, color: Color(0xFF0284c7), size: 26),
                            ),
                            const SizedBox(width: 14),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: const [
                                  Text(
                                    'Planificateur de Journée Intelligent',
                                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                                  ),
                                  SizedBox(height: 3),
                                  Text(
                                    'Construisez votre planning heure par heure avec calcul des trajets.',
                                    style: TextStyle(fontSize: 12, color: Colors.black54),
                                  ),
                                ],
                              ),
                            ),
                            const Icon(Icons.arrow_forward_ios, size: 14, color: Colors.grey),
                          ],
                        ),
                      ),
                    ),
                  ),

                  const SizedBox(height: 16),

                  // Real-Time Live Weather & GPS Card
                  Card(
                    elevation: 0,
                    color: Colors.white,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                      side: BorderSide(color: Colors.grey.shade200),
                    ),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(14),
                      onTap: _isLoadingWeather ? null : _fetchLiveWeatherAndGps,
                      child: Padding(
                        padding: const EdgeInsets.all(14.0),
                        child: Row(
                          children: [
                            Icon(
                              (_liveWeather?.isRain ?? false)
                                  ? Icons.water_drop
                                  : Icons.wb_sunny,
                              color: (_liveWeather?.isRain ?? false)
                                  ? Colors.blue
                                  : Colors.amber.shade700,
                              size: 28,
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Expanded(
                                        child: Text(
                                          _liveWeather != null
                                              ? '${_liveWeather!.temperature.toStringAsFixed(1)}°C — ${_liveWeather!.condition}'
                                              : 'Météo locale & GPS',
                                          style: const TextStyle(
                                              fontWeight: FontWeight.bold, fontSize: 13),
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                      ),
                                      if (_liveWeather?.isRain ?? false) ...[
                                        const SizedBox(width: 6),
                                        Container(
                                          padding: const EdgeInsets.symmetric(
                                              horizontal: 6, vertical: 1),
                                          decoration: BoxDecoration(
                                            color: Colors.blue.shade100,
                                            borderRadius: BorderRadius.circular(8),
                                          ),
                                          child: const Text('Pluie',
                                              style: TextStyle(
                                                  fontSize: 10,
                                                  color: Colors.blue,
                                                  fontWeight: FontWeight.bold)),
                                        ),
                                      ],
                                    ],
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    _liveWeather != null
                                        ? (_userLatitude != null
                                            ? '📍 GPS : ${_userLatitude!.toStringAsFixed(3)}, ${_userLongitude!.toStringAsFixed(3)}'
                                            : '📍 GPS : Tunis (par défaut)')
                                        : 'Touchez pour actualiser en direct',
                                    style: TextStyle(fontSize: 11, color: Colors.grey.shade600),
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ],
                              ),
                            ),
                            IconButton(
                              icon: _isLoadingWeather
                                  ? const SizedBox(
                                      width: 16,
                                      height: 16,
                                      child: CircularProgressIndicator(strokeWidth: 2),
                                    )
                                  : const Icon(Icons.refresh, size: 18),
                              tooltip: 'Actualiser météo & GPS',
                              onPressed: _isLoadingWeather ? null : _fetchLiveWeatherAndGps,
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),

                  const SizedBox(height: 20),

                  // Smart Contextual Suggestions
                  if (_suggestions.isNotEmpty) ...[
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Row(
                            children: const [
                              Icon(Icons.bolt, color: Colors.orange, size: 20),
                              SizedBox(width: 6),
                              Expanded(
                                child: Text(
                                  'Suggestions Contextuelles',
                                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                            ],
                          ),
                        ),
                        PopupMenuButton<String>(
                          icon: const Icon(Icons.tune, size: 18),
                          tooltip: 'Déclencheurs contextuels',
                          onSelected: _triggerSuggestion,
                          itemBuilder: (ctx) => [
                            const PopupMenuItem(
                                value: 'weather_rainy',
                                child: Text('🌧️ Météo Pluvieuse (Intérieur)')),
                            const PopupMenuItem(
                                value: 'weather_sunny',
                                child: Text('☀️ Météo Ensoleillée (Plein air)')),
                            const PopupMenuItem(
                                value: 'nearby',
                                child: Text('📍 Lieux Proches (GPS)')),
                            const PopupMenuItem(
                                value: 'morning', child: Text('🌅 Matin')),
                            const PopupMenuItem(
                                value: 'evening', child: Text('🌆 Soirée')),
                            const PopupMenuItem(
                                value: 'weekend', child: Text('🎉 Weekend')),
                          ],
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    ..._suggestions.map((sugg) => _buildSuggestionCard(sugg)),
                    const SizedBox(height: 20),
                  ],

                  // Recommendations Section
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Top Recommended For You',
                        style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold),
                      ),
                      Text(
                        '${_recommendations.length} places',
                        style: TextStyle(color: Colors.grey.shade600, fontSize: 13),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),

                  if (_recommendations.isEmpty)
                    Container(
                      padding: const EdgeInsets.all(24),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: Column(
                        children: [
                          Icon(Icons.lightbulb_outline, size: 48, color: Colors.grey.shade400),
                          const SizedBox(height: 12),
                          const Text(
                            'No recommendations yet',
                            style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                          ),
                          const SizedBox(height: 6),
                          const Text(
                            'Configure your travel preferences to generate personalized suggestions!',
                            textAlign: TextAlign.center,
                            style: TextStyle(color: Colors.grey, fontSize: 13),
                          ),
                          const SizedBox(height: 16),
                          ElevatedButton(
                            onPressed: _refreshRecommendations,
                            style: ElevatedButton.styleFrom(
                              backgroundColor: primaryColor,
                              foregroundColor: Colors.white,
                            ),
                            child: const Text('Generate Recommendations'),
                          ),
                        ],
                      ),
                    )
                  else
                    ..._recommendations.map((rec) => _buildRecommendationCard(rec)),
                ],
              ),
            ),
      ),
    );
  }

  Widget _buildSuggestionCard(SuggestionModel sugg) {
    IconData icon;
    Color iconColor;
    if (sugg.triggerType == 'weather') {
      icon = Icons.wb_sunny;
      iconColor = Colors.orange;
    } else if (sugg.triggerType == 'time') {
      icon = Icons.access_time;
      iconColor = Colors.purple;
    } else {
      icon = Icons.near_me;
      iconColor = Colors.teal;
    }

    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: iconColor.withOpacity(0.3)),
        boxShadow: [
          BoxShadow(
            color: iconColor.withOpacity(0.06),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: iconColor.withOpacity(0.12),
              shape: BoxShape.circle,
            ),
            child: Icon(icon, color: iconColor, size: 20),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  sugg.title,
                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                ),
                const SizedBox(height: 4),
                Text(
                  sugg.message ?? '',
                  style: TextStyle(color: Colors.grey.shade700, fontSize: 13),
                ),
              ],
            ),
          ),
          IconButton(
            icon: const Icon(Icons.close, size: 16, color: Colors.grey),
            onPressed: () => _dismissSuggestion(sugg.id),
          ),
        ],
      ),
    );
  }

  Widget _buildRecommendationCard(RecommendationModel rec) {
    final activity = rec.activity;
    final matchPercent = (rec.score * 100).toInt();

    return Card(
      margin: const EdgeInsets.only(bottom: 14),
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () {
          if (activity != null) {
            Navigator.push(
              context,
              MaterialPageRoute(
                builder: (_) => ActivityDetailScreen(activity: activity),
              ),
            );
          }
        },
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Top Row: Match Score & Category
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: matchPercent >= 80 ? Colors.green.shade50 : Colors.blue.shade50,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(
                        color: matchPercent >= 80 ? Colors.green : Colors.blue,
                        width: 1,
                      ),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          Icons.verified,
                          size: 14,
                          color: matchPercent >= 80 ? Colors.green.shade700 : Colors.blue.shade700,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          '$matchPercent% Match',
                          style: TextStyle(
                            color: matchPercent >= 80 ? Colors.green.shade800 : Colors.blue.shade800,
                            fontWeight: FontWeight.bold,
                            fontSize: 12,
                          ),
                        ),
                      ],
                    ),
                  ),
                  if (activity != null)
                    Text(
                      activity.category.toUpperCase(),
                      style: TextStyle(
                        color: Colors.grey.shade600,
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 10),

              // Activity Name & Location
              Text(
                activity?.name ?? 'Suggested Destination',
                style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold),
              ),
              if (activity?.location != null) ...[
                const SizedBox(height: 4),
                Row(
                  children: [
                    const Icon(Icons.location_on, size: 14, color: Colors.redAccent),
                    const SizedBox(width: 4),
                    Text(
                      activity!.location!,
                      style: TextStyle(color: Colors.grey.shade600, fontSize: 13),
                    ),
                  ],
                ),
              ],
              const SizedBox(height: 10),

              // Reason
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: Colors.grey.shade100,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Icon(Icons.info_outline, size: 16, color: Color(0xFF1a2a5e)),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        (rec.reason != null && rec.reason!.isNotEmpty)
                            ? rec.reason!
                            : 'Matches your profile interests.',
                        style: TextStyle(color: Colors.grey.shade800, fontSize: 12),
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
}
