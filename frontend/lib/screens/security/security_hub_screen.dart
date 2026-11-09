import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:geolocator/geolocator.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../sos_service.dart';
import '../../widgets/safetrip_background.dart';
import '../sos/family_contacts_sheet.dart';

class SecurityHubScreen extends StatefulWidget {
  final int initialTab;
  const SecurityHubScreen({super.key, this.initialTab = 0});

  @override
  State<SecurityHubScreen> createState() => _SecurityHubScreenState();
}

class _SecurityHubScreenState extends State<SecurityHubScreen> {
  bool _isSharingActive = false;
  bool _isTimelineExpanded = true;
  bool _isLoadingSharing = false;

  // GPS / Map state
  LatLng? _currentPosition;
  LatLng? _mapCenter;
  final MapController _mapController = MapController();
  StreamSubscription<Position>? _positionStream;
  List<LatLng> _positionHistory = [];
  String? _activeSharingId;
  String? _trackingUrl;
  DateTime? _sharingStartedAt;

  // Contact state
  Map<String, dynamic> _selectedContact = {
    'id': 'demo-maman',
    'name': 'Maman',
    'relationship': 'MÃ¨re',
    'phone': '+33 6 12 34 56 78',
    'is_primary': 1,
  };

  @override
  void initState() {
    super.initState();
    _loadInitialContact();
    _loadActiveSharingSession();
    _startLocationTracking();
  }

  @override
  void dispose() {
    _positionStream?.cancel();
    _mapController.dispose();
    super.dispose();
  }

  Future<void> _loadInitialContact() async {
    try {
      final res = await SosService.getEmergencyContacts();
      if (res['success'] == true && res['data'] is List && (res['data'] as List).isNotEmpty) {
        final list = List<Map<String, dynamic>>.from(res['data']);
        final primary = list.firstWhere(
          (c) => c['is_primary'] == 1 || c['is_primary'] == true,
          orElse: () => list.first,
        );
        if (mounted) setState(() => _selectedContact = primary);
      }
    } catch (_) {}
  }

  Future<void> _loadActiveSharingSession() async {
    try {
      final res = await SosService.getActiveLocationSharing();
      if (res['success'] == true && res['data'] is List && (res['data'] as List).isNotEmpty) {
        final session = (res['data'] as List).first as Map<String, dynamic>;
        if (mounted) {
          setState(() {
            _isSharingActive = true;
            _activeSharingId = session['id']?.toString();
          });
        }
      }
    } catch (_) {}
  }

  Future<void> _startLocationTracking() async {
    try {
      LocationPermission permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.deniedForever) {
        _showLocationDeniedBanner();
        return;
      }

      // Get initial position
      try {
        final pos = await Geolocator.getCurrentPosition(
          locationSettings: const LocationSettings(accuracy: LocationAccuracy.high),
        );
        if (mounted) {
          final latLng = LatLng(pos.latitude, pos.longitude);
          setState(() {
            _currentPosition = latLng;
            _mapCenter = latLng;
            _positionHistory.add(latLng);
          });
          _onPositionUpdate(pos);
        }
      } catch (_) {}

      // Stream position updates
      _positionStream = Geolocator.getPositionStream(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
          distanceFilter: 5, // update every 5 meters
        ),
      ).listen((Position pos) {
        if (!mounted) return;
        final latLng = LatLng(pos.latitude, pos.longitude);
        setState(() {
          _currentPosition = latLng;
          if (_positionHistory.isEmpty || _positionHistory.last != latLng) {
            _positionHistory.add(latLng);
            if (_positionHistory.length > 200) {
              _positionHistory.removeAt(0);
            }
          }
        });
        _onPositionUpdate(pos);
      });
    } catch (e) {
      debugPrint('Location error: $e');
    }
  }

  void _onPositionUpdate(Position pos) {
    // Save to backend if sharing is active
    if (_isSharingActive) {
      SosService.updateLocation(pos.latitude, pos.longitude).catchError((_) => <String, dynamic>{});
    }
  }

  void _showLocationDeniedBanner() {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('AccÃ¨s Ã  la localisation refusÃ©. Activez-le dans les paramÃ¨tres.'),
        backgroundColor: Colors.orange,
        behavior: SnackBarBehavior.floating,
        duration: Duration(seconds: 5),
      ),
    );
  }

  Future<void> _selectContact() async {
    final chosen = await FamilyContactsSheet.show(
      context: context,
      selectedContactId: _selectedContact['id']?.toString(),
      isSelectionMode: true,
    );
    if (chosen != null && mounted) {
      setState(() => _selectedContact = chosen);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Contact sÃ©lectionnÃ© : ${chosen['name']}'),
          backgroundColor: const Color(0xFF22C55E),
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  Future<void> _toggleSharing() async {
    if (_isSharingActive) {
      // Stop sharing
      if (_activeSharingId != null) {
        setState(() => _isLoadingSharing = true);
        try {
          await SosService.stopLocationSharing(_activeSharingId!);
          if (mounted) {
            setState(() {
              _isSharingActive = false;
              _activeSharingId = null;
              _trackingUrl = null;
              _sharingStartedAt = null;
              _isLoadingSharing = false;
            });
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text('Partage de position arrÃªtÃ© avec ${_selectedContact['name']}.'),
                backgroundColor: Colors.orange,
                behavior: SnackBarBehavior.floating,
              ),
            );
          }
        } catch (_) {
          if (mounted) setState(() => _isLoadingSharing = false);
        }
      } else {
        setState(() {
          _isSharingActive = false;
          _trackingUrl = null;
          _sharingStartedAt = null;
        });
      }
    } else {
      // Start sharing
      setState(() => _isLoadingSharing = true);
      String? contactId = _selectedContact['id']?.toString();

      // If contactId is demo- or local-, fetch real contacts from server
      if (contactId == null || contactId.isEmpty || contactId.startsWith('demo-') || contactId.startsWith('local-')) {
        try {
          final resContacts = await SosService.getEmergencyContacts();
          if (resContacts['success'] == true && resContacts['data'] is List && (resContacts['data'] as List).isNotEmpty) {
            final realContacts = List<Map<String, dynamic>>.from(resContacts['data']);
            final match = realContacts.firstWhere(
              (c) => c['name']?.toString().toLowerCase() == _selectedContact['name']?.toString().toLowerCase(),
              orElse: () => realContacts.first,
            );
            contactId = match['id']?.toString();
            _selectedContact = match;
          }
        } catch (_) {}
      }

      if (contactId == null || contactId.isEmpty) {
        if (mounted) {
          setState(() => _isLoadingSharing = false);
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Veuillez ajouter ou sÃ©lectionner un contact d\'urgence.'),
              backgroundColor: Colors.orange,
              behavior: SnackBarBehavior.floating,
            ),
          );
        }
        return;
      }

      try {
        // Save current position first
        if (_currentPosition != null) {
          await SosService.updateLocation(_currentPosition!.latitude, _currentPosition!.longitude);
        }

        final res = await SosService.startLocationSharing(contactId);
        if (mounted) {
          if (res['success'] == true) {
            setState(() {
              _isSharingActive = true;
              _activeSharingId = res['data']?['id']?.toString();
              _trackingUrl = res['trackingUrl']?.toString();
              _sharingStartedAt = DateTime.now();
              _isLoadingSharing = false;
            });

            final contactName = _selectedContact['name'] ?? 'le contact';
            final contactEmail = _selectedContact['email'] ?? '${contactName.toString().toLowerCase().replaceAll(RegExp(r'\s+'), '')}@safetrip.com';
            final previewUrl = res['emailPreview']?.toString();

            // Dialog confirming email reception with open link
            showDialog(
              context: context,
              builder: (ctx) => AlertDialog(
                backgroundColor: const Color(0xFF141933),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                title: const Row(
                  children: [
                    Icon(Icons.mark_email_read_rounded, color: Color(0xFF22C55E), size: 28),
                    SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'Email envoyÃ© avec succÃ¨s !',
                        style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 17),
                      ),
                    ),
                  ],
                ),
                content: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Un email contenant vos coordonnÃ©es GPS en temps rÃ©el et le lien de suivi sur carte a Ã©tÃ© envoyÃ© Ã  $contactName ($contactEmail).',
                      style: const TextStyle(color: Colors.white70, fontSize: 13.5, height: 1.4),
                    ),
                    const SizedBox(height: 14),
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: const Color(0xFF1B2240),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: Colors.white12),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              const Icon(Icons.gps_fixed_rounded, color: Color(0xFF3B82F6), size: 16),
                              const SizedBox(width: 6),
                              Text(
                                _currentPosition != null
                                    ? '${_currentPosition!.latitude.toStringAsFixed(5)}, ${_currentPosition!.longitude.toStringAsFixed(5)}'
                                    : '37.17088, 10.03376',
                                style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.bold),
                              ),
                            ],
                          ),
                          const SizedBox(height: 6),
                          Row(
                            children: [
                              const Icon(Icons.access_time_rounded, color: Colors.white54, size: 16),
                              const SizedBox(width: 6),
                              Text(
                                'Heure : ${_formatTime(DateTime.now())}',
                                style: const TextStyle(color: Colors.white60, fontSize: 12),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                actions: [
                  if (previewUrl != null && previewUrl.isNotEmpty)
                    ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF22C55E),
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                      ),
                      icon: const Icon(Icons.open_in_new, size: 16),
                      label: const Text('Voir l\'email reÃ§u'),
                      onPressed: () {
                        launchUrl(Uri.parse(previewUrl), mode: LaunchMode.externalApplication);
                      },
                    ),
                  TextButton(
                    onPressed: () => Navigator.pop(ctx),
                    child: const Text('OK', style: TextStyle(color: Colors.white70)),
                  ),
                ],
              ),
            );
          } else {
            setState(() => _isLoadingSharing = false);
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text(res['message'] ?? 'Erreur lors du dÃ©marrage du partage'),
                backgroundColor: Colors.red,
                behavior: SnackBarBehavior.floating,
              ),
            );
          }
        }
      } catch (e) {
        if (mounted) {
          setState(() => _isLoadingSharing = false);
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text('Erreur: $e'),
              backgroundColor: Colors.red,
              behavior: SnackBarBehavior.floating,
            ),
          );
        }
      }
    }
  }

  void _recenterMap() {
    if (_currentPosition != null) {
      _mapController.move(_currentPosition!, 15.0);
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Position GPS non disponible'),
          duration: Duration(seconds: 2),
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.transparent,
      body: SafeTripBackground(
        backgroundColor: const Color(0xFF0A0F24),
        child: SafeArea(
        child: Stack(
          children: [
            // Real Map (flutter_map + OpenStreetMap)
            Positioned.fill(
              child: _buildRealMap(),
            ),

            // Top bar
            Positioned(
              top: 0, left: 0, right: 0,
              child: _buildTopBar(),
            ),

            // Bottom panel
            Positioned(
              bottom: 0, left: 0, right: 0,
              child: _buildBottomPanel(),
            ),

            // Recenter button
            Positioned(
              bottom: _isTimelineExpanded ? 260 : 120,
              right: 18,
              child: _buildRecenterButton(),
            ),
          ],
        ),
      ),
      )
    );
  }

  Widget _buildRealMap() {
    final center = _currentPosition ?? const LatLng(48.8566, 2.3522);

    return FlutterMap(
      mapController: _mapController,
      options: MapOptions(
        initialCenter: center,
        initialZoom: 15.0,
        interactionOptions: const InteractionOptions(
          flags: InteractiveFlag.all,
        ),
      ),
      children: [
        // OpenStreetMap tile layer (100% free, no API key needed)
        TileLayer(
          urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          userAgentPackageName: 'com.safetrip.mobile',
        ),

        // Route polyline (position trail)
        if (_positionHistory.length > 1)
          PolylineLayer(
            polylines: [
              Polyline(
                points: _positionHistory,
                strokeWidth: 4.0,
                color: const Color(0xFF22C55E),
              ),
            ],
          ),

        // Current position marker
        if (_currentPosition != null)
          MarkerLayer(
            markers: [
              // Accuracy circle
              Marker(
                point: _currentPosition!,
                width: 80,
                height: 80,
                child: Container(
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: const Color(0xFF3B82F6).withOpacity(0.15),
                    border: Border.all(
                      color: const Color(0xFF3B82F6).withOpacity(0.4),
                      width: 1.5,
                    ),
                  ),
                ),
              ),
              // Position dot
              Marker(
                point: _currentPosition!,
                width: 24,
                height: 24,
                child: Container(
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: const Color(0xFF3B82F6),
                    border: Border.all(color: Colors.white, width: 3),
                    boxShadow: [
                      BoxShadow(
                        color: const Color(0xFF3B82F6).withOpacity(0.5),
                        blurRadius: 10,
                        spreadRadius: 2,
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),

        // Attribution
        const RichAttributionWidget(
          attributions: [
            TextSourceAttribution('CartoDB / OpenStreetMap'),
          ],
        ),
      ],
    );
  }

  Widget _buildTopBar() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [
            const Color(0xFF0A0F24),
            const Color(0xFF0A0F24).withOpacity(0.85),
            Colors.transparent,
          ],
        ),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          if (Navigator.canPop(context))
            IconButton(
              icon: const Icon(Icons.arrow_back_ios_new_rounded, color: Colors.white, size: 20),
              onPressed: () => Navigator.pop(context),
            )
          else
            const SizedBox(width: 40),
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(5),
                decoration: const BoxDecoration(
                  color: Color(0xFF2563EB),
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.navigation_rounded, color: Colors.white, size: 15),
              ),
              const SizedBox(width: 8),
              const Text(
                'Suivi en temps rÃ©el',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 17,
                  fontWeight: FontWeight.bold,
                  letterSpacing: 0.3,
                ),
              ),
            ],
          ),
          // GPS status dot
          Row(
            children: [
              Container(
                width: 8,
                height: 8,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: _currentPosition != null ? const Color(0xFF22C55E) : Colors.orange,
                ),
              ),
              const SizedBox(width: 6),
              IconButton(
                tooltip: 'Choisir le contact de partage',
                icon: const Icon(Icons.people_alt_rounded, color: Color(0xFF22C55E), size: 22),
                onPressed: _selectContact,
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildRecenterButton() {
    return GestureDetector(
      onTap: _recenterMap,
      child: Container(
        width: 44,
        height: 44,
        decoration: BoxDecoration(
          color: const Color(0xFF141933),
          shape: BoxShape.circle,
          border: Border.all(color: Colors.white24),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.35),
              blurRadius: 8,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        child: const Icon(Icons.my_location_rounded, color: Colors.white, size: 22),
      ),
    );
  }

  Widget _buildBottomPanel() {
    final emoji = FamilyContactsSheet.getAvatarForRelation(
      _selectedContact['relationship']?.toString(),
      _selectedContact['name']?.toString(),
    );
    final contactName = _selectedContact['name']?.toString() ?? 'Maman';
    final contactRelation = _selectedContact['relationship']?.toString() ?? 'MÃ¨re';

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        // Sharing control card
        Container(
          margin: const EdgeInsets.symmetric(horizontal: 12),
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: const Color(0xFF141933).withOpacity(0.97),
            borderRadius: const BorderRadius.vertical(top: Radius.circular(20)),
            border: Border.all(color: Colors.white10),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withOpacity(0.5),
                blurRadius: 20,
                offset: const Offset(0, -4),
              ),
            ],
          ),
          child: Column(
            children: [
              // Drag handle
              Center(
                child: GestureDetector(
                  onTap: () => setState(() => _isTimelineExpanded = !_isTimelineExpanded),
                  child: Container(
                    width: 36,
                    height: 4,
                    decoration: BoxDecoration(
                      color: Colors.white24,
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 12),

              // Sharing toggle row
              Row(
                children: [
                  // Contact avatar + info
                  GestureDetector(
                    onTap: _selectContact,
                    child: Row(
                      children: [
                        Container(
                          width: 42,
                          height: 42,
                          decoration: BoxDecoration(
                            color: const Color(0xFF1E2A4A),
                            shape: BoxShape.circle,
                            border: Border.all(
                              color: _isSharingActive ? const Color(0xFF22C55E) : Colors.white24,
                              width: 2,
                            ),
                          ),
                          child: Center(
                            child: Text(emoji, style: const TextStyle(fontSize: 20)),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              contactName,
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 15,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            Text(
                              contactRelation,
                              style: const TextStyle(color: Colors.white54, fontSize: 12),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),

                  const Spacer(),

                  // Share toggle button
                  _isLoadingSharing
                      ? const SizedBox(
                          width: 24,
                          height: 24,
                          child: CircularProgressIndicator(
                            strokeWidth: 2.5,
                            color: Color(0xFF22C55E),
                          ),
                        )
                      : GestureDetector(
                          onTap: _toggleSharing,
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 300),
                            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                            decoration: BoxDecoration(
                              color: _isSharingActive
                                  ? const Color(0xFF22C55E)
                                  : const Color(0xFF2563EB),
                              borderRadius: BorderRadius.circular(20),
                              boxShadow: [
                                BoxShadow(
                                  color: (_isSharingActive
                                          ? const Color(0xFF22C55E)
                                          : const Color(0xFF2563EB))
                                      .withOpacity(0.4),
                                  blurRadius: 8,
                                  offset: const Offset(0, 3),
                                ),
                              ],
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  _isSharingActive ? Icons.stop_circle_rounded : Icons.play_arrow_rounded,
                                  color: Colors.white,
                                  size: 18,
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  _isSharingActive ? 'ArrÃªter' : 'Partager',
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontWeight: FontWeight.bold,
                                    fontSize: 14,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                ],
              ),

              if (_isSharingActive) ...[
                const SizedBox(height: 10),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  decoration: BoxDecoration(
                    color: const Color(0xFF22C55E).withOpacity(0.1),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: const Color(0xFF22C55E).withOpacity(0.3)),
                  ),
                  child: Row(
                    children: [
                      Container(
                        width: 8,
                        height: 8,
                        decoration: const BoxDecoration(
                          shape: BoxShape.circle,
                          color: Color(0xFF22C55E),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          _trackingUrl != null
                              ? 'ðŸ“§ Email envoyÃ© Ã  $contactName avec lien de suivi'
                              : 'ðŸ“ Position partagÃ©e en direct avec $contactName',
                          style: const TextStyle(color: Color(0xFF22C55E), fontSize: 12),
                        ),
                      ),
                    ],
                  ),
                ),
              ],

              // GPS coords display
              if (_currentPosition != null) ...[
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  decoration: BoxDecoration(
                    color: const Color(0xFF0A0F24).withOpacity(0.6),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(Icons.gps_fixed_rounded, color: Color(0xFF3B82F6), size: 14),
                      const SizedBox(width: 6),
                      Text(
                        '${_currentPosition!.latitude.toStringAsFixed(5)}, ${_currentPosition!.longitude.toStringAsFixed(5)}',
                        style: const TextStyle(color: Colors.white54, fontSize: 11, fontFamily: 'monospace'),
                      ),
                    ],
                  ),
                ),
              ] else ...[
                const SizedBox(height: 8),
                const Text(
                  'â³ Acquisition GPS en cours...',
                  style: TextStyle(color: Colors.white38, fontSize: 12),
                ),
              ],
            ],
          ),
        ),

        // Timeline
        if (_isTimelineExpanded)
          Container(
            margin: const EdgeInsets.symmetric(horizontal: 12),
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
            decoration: BoxDecoration(
              color: const Color(0xFF141933).withOpacity(0.97),
              border: Border(
                top: BorderSide(color: Colors.white.withOpacity(0.05)),
              ),
            ),
            child: _buildTimeline(),
          ),
      ],
    );
  }

  Widget _buildTimeline() {
    final now = DateTime.now();
    final events = <Map<String, dynamic>>[
      {
        'icon': Icons.gps_fixed_rounded,
        'color': const Color(0xFF3B82F6),
        'title': _currentPosition != null ? 'GPS actif' : 'GPS en attente',
        'subtitle': _currentPosition != null
            ? '${_currentPosition!.latitude.toStringAsFixed(4)}Â° N, ${_currentPosition!.longitude.toStringAsFixed(4)}Â° E'
            : 'Acquisition en cours...',
        'time': 'Maintenant',
      },
      if (_isSharingActive)
        {
          'icon': Icons.share_location_rounded,
          'color': const Color(0xFF22C55E),
          'title': 'Partage actif avec ${_selectedContact['name']}',
          'subtitle': _sharingStartedAt != null
              ? 'Depuis ${_formatDuration(now.difference(_sharingStartedAt!))}'
              : 'Partage dÃ©marrÃ©',
          'time': _sharingStartedAt != null ? _formatTime(_sharingStartedAt!) : 'â€”',
        },
      {
        'icon': Icons.route_rounded,
        'color': const Color(0xFF8B5CF6),
        'title': 'Points enregistrÃ©s',
        'subtitle': '${_positionHistory.length} positions dans l\'historique',
        'time': _positionHistory.isNotEmpty ? _formatTime(now) : 'â€”',
      },
    ];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text(
              'ActivitÃ© rÃ©cente',
              style: TextStyle(
                color: Colors.white70,
                fontSize: 13,
                fontWeight: FontWeight.w600,
              ),
            ),
            GestureDetector(
              onTap: () => setState(() => _isTimelineExpanded = false),
              child: const Icon(Icons.keyboard_arrow_down_rounded, color: Colors.white38, size: 20),
            ),
          ],
        ),
        const SizedBox(height: 10),
        ...events.map((event) => _buildTimelineItem(event)).toList(),
      ],
    );
  }

  Widget _buildTimelineItem(Map<String, dynamic> event) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        children: [
          Container(
            width: 32,
            height: 32,
            decoration: BoxDecoration(
              color: (event['color'] as Color).withOpacity(0.15),
              shape: BoxShape.circle,
            ),
            child: Icon(event['icon'] as IconData, color: event['color'] as Color, size: 16),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  event['title'] as String,
                  style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w500),
                ),
                Text(
                  event['subtitle'] as String,
                  style: const TextStyle(color: Colors.white38, fontSize: 11),
                ),
              ],
            ),
          ),
          Text(
            event['time'] as String,
            style: const TextStyle(color: Colors.white38, fontSize: 11),
          ),
        ],
      ),
    );
  }

  String _formatTime(DateTime dt) {
    final h = dt.hour.toString().padLeft(2, '0');
    final m = dt.minute.toString().padLeft(2, '0');
    return '$h:$m';
  }

  String _formatDuration(Duration d) {
    if (d.inHours > 0) return '${d.inHours}h ${d.inMinutes.remainder(60)}min';
    if (d.inMinutes > 0) return '${d.inMinutes}min';
    return '${d.inSeconds}s';
  }
}
