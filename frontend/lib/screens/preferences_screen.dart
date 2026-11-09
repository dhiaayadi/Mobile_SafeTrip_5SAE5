import 'dart:convert';
import 'package:flutter/material.dart';
import '../models/module4_models.dart';
import '../services/module4_api_service.dart';
import '../widgets/custom_bottom_nav_bar.dart';
import '../widgets/safetrip_background.dart';

class PreferencesScreen extends StatefulWidget {
  const PreferencesScreen({super.key});

  @override
  State<PreferencesScreen> createState() => _PreferencesScreenState();
}

class _PreferencesScreenState extends State<PreferencesScreen> {
  bool _isLoading = true;
  bool _isSaving = false;

  String _travelStyle = 'cultural';
  String _budgetRange = 'medium';
  String _preferredClimate = 'temperate';
  List<String> _selectedInterests = [];
  List<String> _selectedDietary = [];
  bool _accessibilityNeeds = false;

  final List<String> _travelStyles = [
    'cultural',
    'adventure',
    'relaxation',
    'foodie',
    'nature',
    'luxury',
    'backpacker',
  ];

  final List<String> _budgetRanges = ['budget', 'medium', 'luxury'];

  final List<String> _climates = [
    'temperate',
    'mediterranean',
    'sunny',
    'desert',
    'tropical',
  ];

  final List<String> _allInterests = [
    'History',
    'Architecture',
    'Hiking',
    'Beaches',
    'Local Markets',
    'Museums',
    'Nightlife',
    'Photography',
    'Water Sports',
    'Gastronomy',
  ];

  final List<String> _allDietary = [
    'Halal',
    'Vegetarian',
    'Vegan',
    'Gluten-Free',
    'Seafood Lover',
    'No Restrictions',
  ];

  @override
  void initState() {
    super.initState();
    _loadPreferences();
  }

  Future<void> _loadPreferences() async {
    setState(() => _isLoading = true);
    try {
      final prefs = await Module4ApiService.getPreferences();
      if (mounted) {
        setState(() {
          _travelStyle = prefs.travelStyle;
          _budgetRange = prefs.budgetRange;
          _preferredClimate = prefs.preferredClimate;
          _accessibilityNeeds = prefs.accessibilityNeeds == 1;

          // Parse interests
          try {
            if (prefs.interests.startsWith('[')) {
              final parsed = jsonDecode(prefs.interests);
              if (parsed is List) _selectedInterests = parsed.map((e) => e.toString()).toList();
            }
          } catch (_) {}

          // Parse dietary
          try {
            if (prefs.dietaryRestrictions.startsWith('[')) {
              final parsed = jsonDecode(prefs.dietaryRestrictions);
              if (parsed is List) _selectedDietary = parsed.map((e) => e.toString()).toList();
            }
          } catch (_) {}

          _isLoading = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _savePreferences() async {
    setState(() => _isSaving = true);
    try {
      final model = UserPreferenceModel(
        travelStyle: _travelStyle,
        budgetRange: _budgetRange,
        preferredClimate: _preferredClimate,
        dietaryRestrictions: jsonEncode(_selectedDietary),
        interests: jsonEncode(_selectedInterests),
        preferredLanguages: '["ar","fr","en"]',
        accessibilityNeeds: _accessibilityNeeds ? 1 : 0,
      );

      final ok = await Module4ApiService.updatePreferences(model);
      if (mounted) {
        setState(() => _isSaving = false);
        if (ok) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Preferences saved! Recommendations will now be tuned.'),
              backgroundColor: Colors.green,
            ),
          );
          Navigator.pop(context);
        } else {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Failed to save preferences'), backgroundColor: Colors.red),
          );
        }
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isSaving = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    const primaryColor = Color(0xFF1a2a5e);

    return Scaffold(
      backgroundColor: Colors.transparent,
      bottomNavigationBar: const SafeTripBottomNavBar(currentIndex: 0),
      appBar: AppBar(
        title: const Text('Travel Preferences', style: TextStyle(fontWeight: FontWeight.bold)),
        backgroundColor: Colors.white,
        elevation: 0,
        foregroundColor: primaryColor,
      ),
      body: SafeTripBackground(
        child: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                // Intro Card
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.tune, color: primaryColor, size: 28),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          'Configure your travel profile so SafeTrip can deliver tailored recommendations and contextual tips.',
                          style: TextStyle(color: Colors.grey.shade700, fontSize: 13, height: 1.4),
                        ),
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: 16),

                // Travel Style
                _buildSectionCard(
                  title: 'Travel Style',
                  subtitle: 'How do you like to explore and travel?',
                  icon: Icons.explore,
                  child: Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: _travelStyles.map((style) {
                      final isSelected = _travelStyle == style;
                      return ChoiceChip(
                        label: Text(style[0].toUpperCase() + style.substring(1)),
                        selected: isSelected,
                        selectedColor: primaryColor,
                        labelStyle: TextStyle(
                          color: isSelected ? Colors.white : Colors.black87,
                          fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                        ),
                        onSelected: (selected) {
                          if (selected) setState(() => _travelStyle = style);
                        },
                      );
                    }).toList(),
                  ),
                ),

                const SizedBox(height: 16),

                // Budget Range
                _buildSectionCard(
                  title: 'Budget Range',
                  subtitle: 'Your general spending preference for activities & stays',
                  icon: Icons.account_balance_wallet,
                  child: Row(
                    children: _budgetRanges.map((budget) {
                      final isSelected = _budgetRange == budget;
                      return Expanded(
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 4),
                          child: OutlinedButton(
                            style: OutlinedButton.styleFrom(
                              backgroundColor: isSelected ? primaryColor : Colors.white,
                              foregroundColor: isSelected ? Colors.white : Colors.black87,
                              side: BorderSide(
                                color: isSelected ? primaryColor : Colors.grey.shade300,
                              ),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                            ),
                            onPressed: () => setState(() => _budgetRange = budget),
                            child: Text(
                              budget[0].toUpperCase() + budget.substring(1),
                              style: const TextStyle(fontWeight: FontWeight.bold),
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),

                const SizedBox(height: 16),

                // Preferred Climate
                _buildSectionCard(
                  title: 'Preferred Climate',
                  subtitle: 'What weather do you enjoy most on trips?',
                  icon: Icons.wb_sunny,
                  child: Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: _climates.map((climate) {
                      final isSelected = _preferredClimate == climate;
                      return ChoiceChip(
                        label: Text(climate[0].toUpperCase() + climate.substring(1)),
                        selected: isSelected,
                        selectedColor: primaryColor,
                        labelStyle: TextStyle(
                          color: isSelected ? Colors.white : Colors.black87,
                          fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                        ),
                        onSelected: (selected) {
                          if (selected) setState(() => _preferredClimate = climate);
                        },
                      );
                    }).toList(),
                  ),
                ),

                const SizedBox(height: 16),

                // Specific Interests
                _buildSectionCard(
                  title: 'Interests & Activities',
                  subtitle: 'Select topics you want to see recommendations for',
                  icon: Icons.local_activity,
                  child: Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: _allInterests.map((interest) {
                      final isSelected = _selectedInterests.contains(interest);
                      return FilterChip(
                        label: Text(interest),
                        selected: isSelected,
                        selectedColor: const Color(0xFF22d3ee).withOpacity(0.3),
                        checkmarkColor: primaryColor,
                        labelStyle: TextStyle(
                          color: isSelected ? primaryColor : Colors.black87,
                          fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                        ),
                        onSelected: (selected) {
                          setState(() {
                            if (selected) {
                              _selectedInterests.add(interest);
                            } else {
                              _selectedInterests.remove(interest);
                            }
                          });
                        },
                      );
                    }).toList(),
                  ),
                ),

                const SizedBox(height: 16),

                // Dietary Restrictions
                _buildSectionCard(
                  title: 'Dietary Preferences',
                  subtitle: 'Helps us suggest suitable restaurant and culinary spots',
                  icon: Icons.restaurant,
                  child: Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: _allDietary.map((diet) {
                      final isSelected = _selectedDietary.contains(diet);
                      return FilterChip(
                        label: Text(diet),
                        selected: isSelected,
                        selectedColor: const Color(0xFF22d3ee).withOpacity(0.3),
                        checkmarkColor: primaryColor,
                        labelStyle: TextStyle(
                          color: isSelected ? primaryColor : Colors.black87,
                          fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                        ),
                        onSelected: (selected) {
                          setState(() {
                            if (selected) {
                              _selectedDietary.add(diet);
                            } else {
                              _selectedDietary.remove(diet);
                            }
                          });
                        },
                      );
                    }).toList(),
                  ),
                ),

                const SizedBox(height: 16),

                // Accessibility
                Container(
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: SwitchListTile(
                    title: const Text(
                      'Accessibility Needs',
                      style: TextStyle(fontWeight: FontWeight.bold),
                    ),
                    subtitle: const Text(
                      'Prioritize wheelchair accessible locations & step-free paths',
                      style: TextStyle(fontSize: 12),
                    ),
                    value: _accessibilityNeeds,
                    activeColor: primaryColor,
                    onChanged: (val) => setState(() => _accessibilityNeeds = val),
                  ),
                ),

                const SizedBox(height: 24),

                // Save Button
                ElevatedButton(
                  onPressed: _isSaving ? null : _savePreferences,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: primaryColor,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  child: _isSaving
                      ? const SizedBox(
                          height: 20,
                          width: 20,
                          child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                        )
                      : const Text(
                          'Save Preferences',
                          style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                        ),
                ),

                const SizedBox(height: 40),
              ],
            ),
      ),
    );
  }

  Widget _buildSectionCard({
    required String title,
    required String subtitle,
    required IconData icon,
    required Widget child,
  }) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.02),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, size: 20, color: const Color(0xFF1a2a5e)),
              const SizedBox(width: 8),
              Text(
                title,
                style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            subtitle,
            style: TextStyle(color: Colors.grey.shade600, fontSize: 12),
          ),
          const SizedBox(height: 12),
          child,
        ],
      ),
    );
  }
}
