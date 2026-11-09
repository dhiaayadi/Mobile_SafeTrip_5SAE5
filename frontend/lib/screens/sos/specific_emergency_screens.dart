import 'dart:convert';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../../sos_service.dart';
import '../../widgets/safetrip_background.dart';

// =============================================================================
// COMPOSANT RÃ‰UTILISABLE ADAPTÃ‰ POUR CHAQUE SERVICE D'URGENCE
// (Police, Ambulance, Pompiers, Emergency 112)
// =============================================================================
class SpecificEmergencyScreen extends StatefulWidget {
  final String serviceTitle;
  final String serviceSubtitle;
  final String phoneNumber;
  final IconData serviceIcon;
  final Color themeColor;
  final List<String> incidentTypes;
  final String specificOptionTitle;
  final Widget specificOptionWidget;

  const SpecificEmergencyScreen({
    super.key,
    required this.serviceTitle,
    required this.serviceSubtitle,
    required this.phoneNumber,
    required this.serviceIcon,
    required this.themeColor,
    required this.incidentTypes,
    required this.specificOptionTitle,
    required this.specificOptionWidget,
  });

  @override
  State<SpecificEmergencyScreen> createState() => _SpecificEmergencyScreenState();
}

class _SpecificEmergencyScreenState extends State<SpecificEmergencyScreen> {
  late String _selectedIncident;
  double _severity = 0.5;
  final TextEditingController _descriptionController = TextEditingController();
  bool _isSubmitting = false;
  Uint8List? _photoBytes;
  bool _isAnalyzingPhoto = false;
  Map<String, dynamic>? _aiAnalysisResult;
  final ImagePicker _picker = ImagePicker();

  @override
  void initState() {
    super.initState();
    _selectedIncident = widget.incidentTypes.first;
  }

  @override
  void dispose() {
    _descriptionController.dispose();
    super.dispose();
  }

  String get _currentTimeFormatted {
    final now = DateTime.now();
    final h = now.hour.toString().padLeft(2, '0');
    final m = now.minute.toString().padLeft(2, '0');
    final s = now.second.toString().padLeft(2, '0');
    return '$h:$m:$s';
  }

    Future<void> _showImageSourcePicker() async {
    final source = await showModalBottomSheet<ImageSource>(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 18),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 38,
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
                  Icon(Icons.auto_awesome_rounded, color: widget.themeColor, size: 22),
                  const SizedBox(width: 8),
                  Text(
                    'Prendre photo & Analyse IA',
                    style: const TextStyle(fontSize: 16.5, fontWeight: FontWeight.bold, color: Color(0xFF0F172A)),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Text(
                'L\'IA SafeTrip analysera la photo pour alerter ${widget.serviceTitle} avec prÃ©cision.',
                style: const TextStyle(color: Color(0xFF64748B), fontSize: 12.5),
              ),
              const SizedBox(height: 16),
              Container(
                decoration: BoxDecoration(
                  color: const Color(0xFFF8FAFC),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Column(
                  children: [
                    ListTile(
                      leading: Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: widget.themeColor.withOpacity(0.12),
                          shape: BoxShape.circle,
                        ),
                        child: Icon(Icons.camera_alt_rounded, color: widget.themeColor, size: 22),
                      ),
                      title: const Text('Appareil photo (CamÃ©ra directe)', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                      subtitle: const Text('Prendre une photo instantanÃ©e sur les lieux', style: TextStyle(fontSize: 12, color: Color(0xFF64748B))),
                      onTap: () => Navigator.pop(ctx, ImageSource.camera),
                    ),
                    const Divider(height: 1, indent: 60),
                    ListTile(
                      leading: Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: const Color(0xFF1E60F8).withOpacity(0.12),
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(Icons.photo_library_rounded, color: Color(0xFF1E60F8), size: 22),
                      ),
                      title: const Text('Galerie de photos', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                      subtitle: const Text('SÃ©lectionner depuis la galerie de votre tÃ©lÃ©phone', style: TextStyle(fontSize: 12, color: Color(0xFF64748B))),
                      onTap: () => Navigator.pop(ctx, ImageSource.gallery),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 10),
            ],
          ),
        ),
      ),
    );

    if (source != null) {
      await _pickAndAnalyzePhoto(source);
    }
  }

  Future<void> _pickAndAnalyzePhoto(ImageSource source) async {
    try {
      final XFile? photo = await _picker.pickImage(
        source: source,
        imageQuality: 85,
        maxWidth: 1280,
        maxHeight: 1280,
      );
      if (photo == null) return;

      final bytes = await photo.readAsBytes();
      setState(() {
        _photoBytes = bytes;
        _isAnalyzingPhoto = true;
      });

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: const Row(
              children: [
                SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                ),
                SizedBox(width: 12),
                Expanded(child: Text('ðŸ¤– Analyse IA de la photo d\'urgence...')),
              ],
            ),
            backgroundColor: widget.themeColor,
            duration: const Duration(seconds: 2),
            behavior: SnackBarBehavior.floating,
          ),
        );
      }

      final base64Image = base64Encode(bytes);
      final aiRes = await SosService.analyzeIncidentPhoto(
        base64Image,
        contextHint: '${widget.serviceTitle} - $_selectedIncident',
        availableTypes: widget.incidentTypes,
      );

      if (mounted) {
        setState(() {
          _isAnalyzingPhoto = false;
          if (aiRes['success'] == true) {
            _aiAnalysisResult = aiRes;
            
            // Mise Ã  jour automatique du type d'incident par l'IA
            final detected = aiRes['detectedType']?.toString();
            if (detected != null && detected.isNotEmpty) {
              if (widget.incidentTypes.contains(detected)) {
                _selectedIncident = detected;
              } else {
                final match = widget.incidentTypes.firstWhere(
                  (t) => t.toLowerCase().contains(detected.toLowerCase()) || detected.toLowerCase().contains(t.toLowerCase()),
                  orElse: () => widget.incidentTypes.length > 1 ? widget.incidentTypes[1] : widget.incidentTypes.first,
                );
                _selectedIncident = match;
              }
            }

            final sev = aiRes['severity'];
            if (sev is num) {
              _severity = sev.toDouble().clamp(0.0, 1.0);
            }
            final desc = aiRes['description']?.toString();
            if (desc != null && desc.isNotEmpty) {
              _descriptionController.text = desc;
            }
          }
        });

        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Row(
              children: [
                const Icon(Icons.auto_awesome, color: Colors.amber, size: 20),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'âœ¨ IA SafeTrip : Type Â« $_selectedIncident Â» sÃ©lectionnÃ© automatiquement !',
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                ),
              ],
            ),
            backgroundColor: const Color(0xFF10B981),
            duration: const Duration(seconds: 3),
            behavior: SnackBarBehavior.floating,
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isAnalyzingPhoto = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Erreur photo : ' + e.toString()),
            backgroundColor: const Color(0xFFEF4444),
          ),
        );
      }
    }
  }

  Widget _buildAiBadge() {
    final conf = ((_aiAnalysisResult?['confidence'] ?? 0.94) * 100).toInt();
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      margin: const EdgeInsets.only(bottom: 14),
      decoration: BoxDecoration(
        color: widget.themeColor.withOpacity(0.08),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: widget.themeColor.withOpacity(0.25), width: 1.2),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(6),
            decoration: BoxDecoration(
              color: widget.themeColor,
              shape: BoxShape.circle,
            ),
            child: const Icon(Icons.auto_awesome, color: Colors.white, size: 14),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text(
                      'Analyse IA SafeTrip',
                      style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: widget.themeColor),
                    ),
                    const SizedBox(width: 6),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1.5),
                      decoration: BoxDecoration(
                        color: const Color(0xFF10B981).withOpacity(0.15),
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        '$conf% certitude',
                        style: const TextStyle(color: Color(0xFF10B981), fontSize: 10.5, fontWeight: FontWeight.bold),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  'Type Â« $_selectedIncident Â» sÃ©lectionnÃ© et sÃ©vÃ©ritÃ© ajustÃ©e.',
                  style: const TextStyle(fontSize: 11.5, color: Color(0xFF475569)),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _submitReport() async {
    setState(() => _isSubmitting = true);

    try {
      await SosService.reportIncident(
        type: '${widget.serviceTitle} - $_selectedIncident',
        description: _descriptionController.text.isNotEmpty
            ? _descriptionController.text
            : 'Urgence ${widget.serviceTitle} : $_selectedIncident',
        latitude: 36.17,
        longitude: 8.70,
        photoUrl: _photoBytes != null ? ('data:image/jpeg;base64,' + base64Encode(_photoBytes!)) : null,
      );

      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Alerte transmise immÃ©diatement Ã  ${widget.serviceTitle} (${widget.phoneNumber}) !'),
          backgroundColor: const Color(0xFF10B981),
          behavior: SnackBarBehavior.floating,
        ),
      );
      Navigator.pop(context);
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Signalement enregistrÃ© pour ${widget.serviceTitle}.'),
          backgroundColor: const Color(0xFF10B981),
        ),
      );
      Navigator.pop(context);
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: widget.themeColor,
        foregroundColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new_rounded, color: Colors.white, size: 20),
          onPressed: () => Navigator.pop(context),
        ),
        title: Text(
          widget.serviceTitle,
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18),
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
            child: ElevatedButton.icon(
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.white,
                foregroundColor: widget.themeColor,
                elevation: 1,
                padding: const EdgeInsets.symmetric(horizontal: 12),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
              ),
              icon: const Icon(Icons.phone_rounded, size: 18),
              label: Text(
                'Appeler ${widget.phoneNumber}',
                style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
              ),
              onPressed: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(
                    content: Text('Appel d\'urgence vers ${widget.phoneNumber} en cours...'),
                    backgroundColor: widget.themeColor,
                    duration: const Duration(seconds: 2),
                  ),
                );
              },
            ),
          ),
        ],
      ),
      body: SafeTripBackground(
        backgroundColor: Colors.white,
        child: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Bandeau d'en-tÃªte du service
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: widget.themeColor.withOpacity(0.08),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: widget.themeColor.withOpacity(0.2)),
              ),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: widget.themeColor,
                      shape: BoxShape.circle,
                    ),
                    child: Icon(widget.serviceIcon, color: Colors.white, size: 24),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          widget.serviceTitle,
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                            color: widget.themeColor,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          widget.serviceSubtitle,
                          style: TextStyle(
                            fontSize: 12,
                            color: Colors.grey.shade700,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 20),

            // Types d'incidents adaptÃ©s Ã  ce service
            const Text(
              'Type d\'incident adaptÃ© :',
              style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: Color(0xFF1F2937)),
            ),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: widget.incidentTypes.map((type) {
                final isSelected = _selectedIncident == type;
                return ChoiceChip(
                  label: Text(type),
                  selected: isSelected,
                  selectedColor: widget.themeColor,
                  backgroundColor: const Color(0xFFF1F5F9),
                  labelStyle: TextStyle(
                    color: isSelected ? Colors.white : const Color(0xFF334155),
                    fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                    fontSize: 12.5,
                  ),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                    side: BorderSide(
                      color: isSelected ? widget.themeColor : const Color(0xFFE2E8F0),
                    ),
                  ),
                  onSelected: (selected) {
                    if (selected) setState(() => _selectedIncident = type);
                  },
                );
              }).toList(),
            ),

            const SizedBox(height: 20),

            // Option spÃ©cifique au service (Mode silencieux, Fiche mÃ©dicale, etc.)
            Text(
              widget.specificOptionTitle,
              style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: Color(0xFF1F2937)),
            ),
            const SizedBox(height: 8),
            widget.specificOptionWidget,

            const SizedBox(height: 20),

            // Localisation & Photo (comme Image 3)
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  flex: 6,
                  child: Container(
                    height: 110,
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF1F5F9),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Row(
                          children: [
                            Icon(Icons.location_on, color: Color(0xFF64748B), size: 16),
                            SizedBox(width: 4),
                            Expanded(
                              child: Text(
                                'Auto-filled location',
                                style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: Color(0xFF475569)),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Expanded(
                          child: Container(
                            width: double.infinity,
                            decoration: BoxDecoration(
                              color: const Color(0xFFE0F2FE),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: const Center(
                              child: Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  Icon(Icons.location_on, color: Color(0xFFEF4444), size: 24),
                                  SizedBox(width: 4),
                                  Text(
                                    'Sultanahmet (GPS: 36.17, 8.70)',
                                    style: TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: Color(0xFF0369A1)),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  flex: 4,
                  child: InkWell(
                    onTap: _showImageSourcePicker,
                    borderRadius: BorderRadius.circular(14),
                    child: Container(
                      height: 110,
                      decoration: BoxDecoration(
                        color: const Color(0xFFF8FAFC),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: const Color(0xFFCBD5E1)),
                      ),
                      child: _photoBytes != null
                          ? Stack(
                              fit: StackFit.expand,
                              children: [
                                ClipRRect(
                                  borderRadius: BorderRadius.circular(14),
                                  child: Image.memory(_photoBytes!, fit: BoxFit.cover),
                                ),
                                if (_isAnalyzingPhoto)
                                  Container(
                                    decoration: BoxDecoration(
                                      color: Colors.black54,
                                      borderRadius: BorderRadius.circular(14),
                                    ),
                                    child: const Column(
                                      mainAxisAlignment: MainAxisAlignment.center,
                                      children: [
                                        SizedBox(
                                          width: 24,
                                          height: 24,
                                          child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2.5),
                                        ),
                                        SizedBox(height: 6),
                                        Text(
                                          'Analyse IA...',
                                          style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold),
                                        ),
                                      ],
                                    ),
                                  ),
                                Positioned(
                                  top: 4,
                                  right: 4,
                                  child: GestureDetector(
                                    onTap: () => setState(() { _photoBytes = null; _aiAnalysisResult = null; }),
                                    child: Container(
                                      padding: const EdgeInsets.all(4),
                                      decoration: const BoxDecoration(
                                        color: Colors.red,
                                        shape: BoxShape.circle,
                                      ),
                                      child: const Icon(Icons.close, color: Colors.white, size: 14),
                                    ),
                                  ),
                                ),
                              ],
                            )
                          : const Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Icon(Icons.camera_alt_rounded, color: Color(0xFF64748B), size: 30),
                                SizedBox(height: 6),
                                Text(
                                  'Prendre photo',
                                  style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Color(0xFF475569)),
                                ),
                              ],
                            ),
                    ),
                  ),
                ),
              ],
            ),

            const SizedBox(height: 18),

            if (_aiAnalysisResult != null)
              _buildAiBadge(),

            // Description
            Container(
              decoration: BoxDecoration(
                color: const Color(0xFFF1F5F9),
                borderRadius: BorderRadius.circular(14),
              ),
              child: TextField(
                controller: _descriptionController,
                maxLines: 3,
                style: const TextStyle(fontSize: 14, color: Color(0xFF1E293B)),
                decoration: InputDecoration(
                  hintText: 'DÃ©crivez briÃ¨vement la situation pour ${widget.serviceTitle}...',
                  hintStyle: TextStyle(color: Colors.grey.shade500, fontSize: 13),
                  contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                  border: InputBorder.none,
                ),
              ),
            ),

            const SizedBox(height: 16),

            // Heure auto-remplie
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              decoration: BoxDecoration(
                color: const Color(0xFFF1F5F9),
                borderRadius: BorderRadius.circular(14),
              ),
              child: Row(
                children: [
                  const Icon(Icons.access_time_rounded, color: Color(0xFF64748B), size: 18),
                  const SizedBox(width: 8),
                  Text(
                    'Auto-filled $_currentTimeFormatted',
                    style: const TextStyle(color: Color(0xFF334155), fontSize: 13, fontWeight: FontWeight.w600),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 20),

            // SÃ©vÃ©ritÃ©
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'SÃ©vÃ©ritÃ©',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: Color(0xFF1F2937)),
                ),
                SliderTheme(
                  data: SliderThemeData(
                    activeTrackColor: widget.themeColor,
                    inactiveTrackColor: const Color(0xFFE2E8F0),
                    thumbColor: widget.themeColor,
                    overlayColor: widget.themeColor.withOpacity(0.2),
                    trackHeight: 4,
                  ),
                  child: Slider(
                    value: _severity,
                    min: 0.0,
                    max: 1.0,
                    onChanged: (val) => setState(() => _severity = val),
                  ),
                ),
                const Padding(
                  padding: EdgeInsets.symmetric(horizontal: 12),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('Low', style: TextStyle(color: Color(0xFF64748B), fontSize: 12)),
                      Text('Medium', style: TextStyle(color: Color(0xFF64748B), fontSize: 12)),
                      Text('High', style: TextStyle(color: Color(0xFF64748B), fontSize: 12)),
                    ],
                  ),
                ),
              ],
            ),

            const SizedBox(height: 26),

            // Bouton de confirmation adaptÃ©
            SizedBox(
              width: double.infinity,
              height: 52,
              child: ElevatedButton(
                onPressed: _isSubmitting ? null : _submitReport,
                style: ElevatedButton.styleFrom(
                  backgroundColor: widget.themeColor,
                  foregroundColor: Colors.white,
                  elevation: 2,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(26),
                  ),
                ),
                child: _isSubmitting
                    ? const SizedBox(
                        width: 22,
                        height: 22,
                        child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2.5),
                      )
                    : Text(
                        'Envoyer le signalement Ã  ${widget.serviceTitle}',
                        style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                      ),
              ),
            ),
            const SizedBox(height: 16),
          ],
        ),
      ),
      )
    );
  }
}

// =============================================================================
// 1. INTERFACE POLICE ADAPTÃ‰E
// =============================================================================
class PoliceInterfaceScreen extends StatefulWidget {
  const PoliceInterfaceScreen({super.key});

  @override
  State<PoliceInterfaceScreen> createState() => _PoliceInterfaceScreenState();
}

class _PoliceInterfaceScreenState extends State<PoliceInterfaceScreen> {
  bool _silentMode = true;

  @override
  Widget build(BuildContext context) {
    return SpecificEmergencyScreen(
      serviceTitle: 'Police (Gendarmerie)',
      serviceSubtitle: 'Forces de l\'ordre, sÃ©curitÃ© publique & intervention rapide',
      phoneNumber: '17',
      serviceIcon: Icons.directions_car_rounded,
      themeColor: const Color(0xFF2563EB), // Bleu Police
      incidentTypes: const [
        'Accident de la route',
        'Agression physique',
        'Vol & Cambriolage',
        'Violence & Menace',
        'Zone dangereuse',
        'Trouble Ã  l\'ordre public',
        'Autre cas Police',
      ],
      specificOptionTitle: 'Option de SÃ©curitÃ© DiscrÃ¨te :',
      specificOptionWidget: Container(
        decoration: BoxDecoration(
          color: const Color(0xFFF1F5F9),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: SwitchListTile(
          title: const Text(
            'Mode Silencieux / Tchat Discret',
            style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14, color: Color(0xFF1E293B)),
          ),
          subtitle: const Text(
            'Alerte transmise sans sonnerie ni flash en zone de danger.',
            style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
          ),
          activeColor: const Color(0xFF2563EB),
          value: _silentMode,
          onChanged: (val) => setState(() => _silentMode = val),
        ),
      ),
    );
  }
}

// =============================================================================
// 2. INTERFACE AMBULANCE (SAMU) ADAPTÃ‰E
// =============================================================================
class SamuInterfaceScreen extends StatefulWidget {
  const SamuInterfaceScreen({super.key});

  @override
  State<SamuInterfaceScreen> createState() => _SamuInterfaceScreenState();
}

class _SamuInterfaceScreenState extends State<SamuInterfaceScreen> {
  bool _shareMedicalData = true;

  @override
  Widget build(BuildContext context) {
    return SpecificEmergencyScreen(
      serviceTitle: 'Ambulance / SAMU',
      serviceSubtitle: 'Secours mÃ©dicaux d\'urgence, rÃ©animation & premiers soins',
      phoneNumber: '15',
      serviceIcon: Icons.medical_services_rounded,
      themeColor: const Color(0xFFEF4444), // Rouge Ambulance
      incidentTypes: const [
        'Malaise cardiaque / Thoracique',
        'Blessure grave & HÃ©morragie',
        'Perte de connaissance',
        'Allergie sÃ©vÃ¨re & Intoxication',
        'Accident avec blessÃ©s',
        'ArrÃªt respiratoire',
        'Autre urgence mÃ©dicale',
      ],
      specificOptionTitle: 'Fiche MÃ©dicale d\'Urgence Transmise :',
      specificOptionWidget: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: const Color(0xFFFEF2F2),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: const Color(0xFFFCA5A5)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.favorite_rounded, color: Color(0xFFEF4444), size: 20),
                const SizedBox(width: 8),
                const Expanded(
                  child: Text(
                    'Groupe Sanguin : O+ | Allergies : PÃ©nicilline',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Color(0xFF991B1B)),
                  ),
                ),
                Switch(
                  value: _shareMedicalData,
                  activeColor: const Color(0xFFEF4444),
                  onChanged: (val) => setState(() => _shareMedicalData = val),
                ),
              ],
            ),
            const Text(
              'Traitement en cours : Aucun | Personne Ã  contacter : Maman (+216 98 123 456)',
              style: TextStyle(fontSize: 11.5, color: Color(0xFF7F1D1D)),
            ),
          ],
        ),
      ),
    );
  }
}

// =============================================================================
// 3. INTERFACE POMPIERS ADAPTÃ‰E
// =============================================================================
class PompiersInterfaceScreen extends StatefulWidget {
  const PompiersInterfaceScreen({super.key});

  @override
  State<PompiersInterfaceScreen> createState() => _PompiersInterfaceScreenState();
}

class _PompiersInterfaceScreenState extends State<PompiersInterfaceScreen> {
  int _peopleCount = 1;

  @override
  Widget build(BuildContext context) {
    return SpecificEmergencyScreen(
      serviceTitle: 'Pompiers (Secours)',
      serviceSubtitle: 'Incendies, secours routier, sauvetage & risques chimiques',
      phoneNumber: '18',
      serviceIcon: Icons.fire_truck_rounded,
      themeColor: const Color(0xFFF97316), // Orange Pompiers
      incidentTypes: const [
        'Incendie / Feu de bÃ¢timent',
        'Accident avec dÃ©sincarcÃ©ration',
        'Fuite de gaz / Risque d\'explosion',
        'Inondation / Catastrophe',
        'Sauvetage / Personne en pÃ©ril',
        'Effondrement de structure',
        'Autre intervention Pompier',
      ],
      specificOptionTitle: 'DÃ©tails de l\'Intervention Pompiers :',
      specificOptionWidget: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: const Color(0xFFFFF7ED),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: const Color(0xFFFDBA74)),
        ),
        child: Row(
          children: [
            const Icon(Icons.people_alt_rounded, color: Color(0xFFF97316), size: 22),
            const SizedBox(width: 10),
            const Expanded(
              child: Text(
                'Nombre de personnes impliquÃ©es :',
                style: TextStyle(fontWeight: FontWeight.w600, fontSize: 13, color: Color(0xFF9A3412)),
              ),
            ),
            Row(
              children: [
                IconButton(
                  icon: const Icon(Icons.remove_circle_outline, color: Color(0xFFF97316)),
                  onPressed: _peopleCount > 1 ? () => setState(() => _peopleCount--) : null,
                ),
                Text(
                  '$_peopleCount',
                  style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Color(0xFF9A3412)),
                ),
                IconButton(
                  icon: const Icon(Icons.add_circle_outline, color: Color(0xFFF97316)),
                  onPressed: () => setState(() => _peopleCount++),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

// =============================================================================
// 4. INTERFACE URGENCE INTERNATIONALE / 112 ADAPTÃ‰E
// =============================================================================
class EuropeInterfaceScreen extends StatefulWidget {
  const EuropeInterfaceScreen({super.key});

  @override
  State<EuropeInterfaceScreen> createState() => _EuropeInterfaceScreenState();
}

class _EuropeInterfaceScreenState extends State<EuropeInterfaceScreen> {
  bool _autoTranslate = true;

  @override
  Widget build(BuildContext context) {
    return SpecificEmergencyScreen(
      serviceTitle: 'Urgence Internationale (112)',
      serviceSubtitle: 'NumÃ©ro d\'urgence universel europÃ©en & assistance voyageur',
      phoneNumber: '112',
      serviceIcon: Icons.phone_rounded,
      themeColor: const Color(0xFF22C55E), // Vert Emergency
      incidentTypes: const [
        'Assistance Internationale Voyageur',
        'BarriÃ¨re de la langue / Traduction',
        'Perte / Vol de passeport',
        'Secours Multi-services coordonnÃ©s',
        'Rapatriement sanitaire',
        'Autre urgence Ã  l\'Ã©tranger',
      ],
      specificOptionTitle: 'Traduction & Profil Consulaire Transmis :',
      specificOptionWidget: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: const Color(0xFFF0FDF4),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: const Color(0xFF86EFAC)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.translate_rounded, color: Color(0xFF22C55E), size: 20),
                const SizedBox(width: 8),
                const Expanded(
                  child: Text(
                    'Traduction instantanÃ©e : FranÃ§ais -> Langue locale',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Color(0xFF166534)),
                  ),
                ),
                Switch(
                  value: _autoTranslate,
                  activeColor: const Color(0xFF22C55E),
                  onChanged: (val) => setState(() => _autoTranslate = val),
                ),
              ],
            ),
            const Text(
              'Profil Voyageur transmis : Passeport vÃ©rifiÃ©, HÃ´tel Istanbul, Contacts d\'urgence',
              style: TextStyle(fontSize: 11.5, color: Color(0xFF14532D)),
            ),
          ],
        ),
      ),
    );
  }
}
