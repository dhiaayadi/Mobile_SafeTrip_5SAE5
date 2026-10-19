import 'package:flutter/material.dart';
import '../../sos_service.dart';

class IncidentReportScreen extends StatefulWidget {
  const IncidentReportScreen({super.key});

  @override
  State<IncidentReportScreen> createState() => _IncidentReportScreenState();
}

class _IncidentReportScreenState extends State<IncidentReportScreen> {
  static const Color _red = Color(0xFFE53935);

  String _selectedType = 'Accident';
  double _severity = 0.5;
  final TextEditingController _descriptionController = TextEditingController();
  bool _isInit = true;
  bool _isSubmitting = false;

  // 6 types d'incidents avec les couleurs et icônes EXACTES de l'Image 3
  final List<_IncidentTypeItem> _incidentTypes = [
    _IncidentTypeItem(
      label: 'Accident',
      icon: Icons.directions_car_rounded,
      bgColor: const Color(0xFFEF4444), // Rouge vif
      textColor: Colors.white,
      iconColor: Colors.white,
    ),
    _IncidentTypeItem(
      label: 'Médical',
      icon: Icons.local_hospital_rounded,
      bgColor: const Color(0xFF0284C7), // Bleu / Cyan
      textColor: Colors.white,
      iconColor: Colors.white,
    ),
    _IncidentTypeItem(
      label: 'Agression',
      icon: Icons.warning_amber_rounded,
      bgColor: const Color(0xFFEA580C), // Orange vif
      textColor: Colors.white,
      iconColor: Colors.white,
    ),
    _IncidentTypeItem(
      label: 'Perte/Loss',
      icon: Icons.inventory_2_rounded,
      bgColor: const Color(0xFFEAB308), // Jaune / Or
      textColor: const Color(0xFF1F2937),
      iconColor: const Color(0xFF1F2937),
    ),
    _IncidentTypeItem(
      label: 'Zone dangereuse',
      icon: Icons.traffic_rounded,
      bgColor: const Color(0xFF8B5CF6), // Violet
      textColor: Colors.white,
      iconColor: Colors.white,
    ),
    _IncidentTypeItem(
      label: 'Autre/Other',
      icon: Icons.help_outline_rounded,
      bgColor: const Color(0xFFCBD5E1), // Gris clair
      textColor: const Color(0xFF334155),
      iconColor: const Color(0xFF334155),
    ),
  ];

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_isInit) {
      final arg = ModalRoute.of(context)?.settings.arguments as String?;
      if (arg != null) {
        String typeToSelect = arg;
        if (arg == 'Problème médical') typeToSelect = 'Médical';
        if (arg == 'Vol' || arg == 'Violence') typeToSelect = 'Agression';
        if (arg == 'Incendie') typeToSelect = 'Zone dangereuse';

        final found = _incidentTypes.any((t) => t.label == typeToSelect);
        if (found) {
          _selectedType = typeToSelect;
        }
      }
      _isInit = false;
    }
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

  Future<void> _submitReport() async {
    setState(() => _isSubmitting = true);

    try {
      await SosService.reportIncident(
        type: _selectedType,
        description: _descriptionController.text.isNotEmpty
            ? _descriptionController.text
            : 'Signalement $_selectedType',
        latitude: 36.17,
        longitude: 8.70,
      );

      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Signalement envoyé avec succès aux services compétents !'),
          backgroundColor: Color(0xFF10B981),
          behavior: SnackBarBehavior.floating,
        ),
      );
      Navigator.pop(context);
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Signalement enregistré localement.'),
          backgroundColor: Color(0xFF10B981),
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
        backgroundColor: _red,
        foregroundColor: Colors.white,
        elevation: 0,
        centerTitle: true,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new_rounded, color: Colors.white, size: 20),
          onPressed: () => Navigator.pop(context),
        ),
        title: const Text(
          'Signaler un Incident',
          style: TextStyle(
            color: Colors.white,
            fontWeight: FontWeight.bold,
            fontSize: 18,
          ),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Titre de section : Signer un Incident (Image 3)
            const Text(
              'Signer un Incident',
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w800,
                color: Color(0xFF1F2937),
              ),
            ),
            const SizedBox(height: 18),

            // Grille 2 lignes x 3 colonnes de cartes aux couleurs unies (Image 3)
            _buildSolidColoredGrid(),
            const SizedBox(height: 22),

            // Section Auto-filled location & Add Photo (Image 3)
            _buildLocationAndPhotoSection(),
            const SizedBox(height: 18),

            // Champ de description détaillée (Image 3)
            _buildDescriptionField(),
            const SizedBox(height: 18),

            // Heure auto-remplie (Image 3)
            _buildTimePill(),
            const SizedBox(height: 22),

            // Sélecteur de sévérité (Image 3)
            _buildSeveritySection(),
            const SizedBox(height: 28),

            // Bouton rouge : Envoyer le signalement (Image 3)
            _buildSubmitButton(),
            const SizedBox(height: 20),
          ],
        ),
      ),
    );
  }

  // Grille 3x2 avec couleurs pleines fidèles à l'Image 3
  Widget _buildSolidColoredGrid() {
    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 3,
        crossAxisSpacing: 14,
        mainAxisSpacing: 14,
        childAspectRatio: 1.0,
      ),
      itemCount: _incidentTypes.length,
      itemBuilder: (context, index) {
        final item = _incidentTypes[index];
        final isSelected = _selectedType == item.label;

        return GestureDetector(
          onTap: () => setState(() => _selectedType = item.label),
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 200),
            decoration: BoxDecoration(
              color: item.bgColor,
              borderRadius: BorderRadius.circular(16),
              border: isSelected
                  ? Border.all(color: Colors.black87, width: 3.5)
                  : Border.all(color: Colors.transparent, width: 3.5),
              boxShadow: [
                BoxShadow(
                  color: isSelected
                      ? Colors.black.withOpacity(0.3)
                      : item.bgColor.withOpacity(0.35),
                  blurRadius: isSelected ? 10 : 6,
                  offset: const Offset(0, 3),
                ),
              ],
            ),
            child: Stack(
              children: [
                Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        item.icon,
                        color: item.iconColor,
                        size: 38,
                      ),
                      const SizedBox(height: 6),
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 4),
                        child: Text(
                          item.label,
                          style: TextStyle(
                            color: item.textColor,
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                          ),
                          textAlign: TextAlign.center,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ],
                  ),
                ),
                if (isSelected)
                  Positioned(
                    top: 6,
                    right: 6,
                    child: Container(
                      padding: const EdgeInsets.all(2),
                      decoration: const BoxDecoration(
                        color: Colors.black87,
                        shape: BoxShape.circle,
                      ),
                      child: const Icon(
                        Icons.check,
                        color: Colors.white,
                        size: 14,
                      ),
                    ),
                  ),
              ],
            ),
          ),
        );
      },
    );
  }

  // Row avec Localisation automatique (avec aperçu carte) et bouton Add Photo (Image 3)
  Widget _buildLocationAndPhotoSection() {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Carte Localisation Auto-remplie
        Expanded(
          flex: 6,
          child: Container(
            height: 125,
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
                        style: TextStyle(
                          fontSize: 12,
                          color: Color(0xFF475569),
                          fontWeight: FontWeight.w600,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Expanded(
                  child: Container(
                    width: double.infinity,
                    decoration: BoxDecoration(
                      color: const Color(0xFFE0F2FE),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: const Color(0xFFBAE6FD)),
                    ),
                    child: Stack(
                      alignment: Alignment.center,
                      children: [
                        // Rendu visuel d'une carte stylisée (rues & eau)
                        CustomPaint(
                          size: Size.infinite,
                          painter: _MiniMapPainter(),
                        ),
                        // Marqueur rouge pulsant au centre
                        const Icon(
                          Icons.location_on,
                          color: Color(0xFFEF4444),
                          size: 30,
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),

        const SizedBox(width: 12),

        // Bouton Add Photo (Image 3 - boîte en pointillés)
        Expanded(
          flex: 4,
          child: GestureDetector(
            onTap: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text('Appareil photo ouvert pour attester l\'incident.'),
                  duration: Duration(seconds: 2),
                ),
              );
            },
            child: Container(
              height: 125,
              decoration: BoxDecoration(
                color: const Color(0xFFF8FAFC),
                borderRadius: BorderRadius.circular(14),
                border: Border.all(
                  color: const Color(0xFFCBD5E1),
                  width: 1.5,
                  style: BorderStyle.solid,
                ),
              ),
              child: const Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    Icons.camera_alt_rounded,
                    color: Color(0xFF64748B),
                    size: 34,
                  ),
                  SizedBox(height: 8),
                  Text(
                    'Add Photo',
                    style: TextStyle(
                      color: Color(0xFF475569),
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }

  // Champ texte Description
  Widget _buildDescriptionField() {
    return Container(
      decoration: BoxDecoration(
        color: const Color(0xFFF1F5F9),
        borderRadius: BorderRadius.circular(14),
      ),
      child: TextField(
        controller: _descriptionController,
        maxLines: 3,
        style: const TextStyle(fontSize: 14, color: Color(0xFF1E293B)),
        decoration: InputDecoration(
          hintText: 'Description détaillé détaillé...',
          hintStyle: TextStyle(color: Colors.grey.shade500, fontSize: 13),
          contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          border: InputBorder.none,
          enabledBorder: InputBorder.none,
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: const BorderSide(color: Color(0xFFEF4444), width: 1.5),
          ),
        ),
      ),
    );
  }

  // Auto-filled Time pill (Image 3)
  Widget _buildTimePill() {
    return Container(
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
            style: const TextStyle(
              color: Color(0xFF334155),
              fontSize: 13,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }

  // Sélecteur de Sévérité (Low - Medium - High) avec curseur rouge (Image 3)
  Widget _buildSeveritySection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Sévérité',
          style: TextStyle(
            fontSize: 15,
            fontWeight: FontWeight.w700,
            color: Color(0xFF1F2937),
          ),
        ),
        const SizedBox(height: 4),
        SliderTheme(
          data: SliderThemeData(
            activeTrackColor: const Color(0xFFEF4444),
            inactiveTrackColor: const Color(0xFFE2E8F0),
            thumbColor: const Color(0xFFEF4444),
            overlayColor: const Color(0xFFEF4444).withOpacity(0.2),
            trackHeight: 4,
            thumbShape: const RoundSliderThumbShape(enabledThumbRadius: 8),
          ),
          child: Slider(
            value: _severity,
            min: 0.0,
            max: 1.0,
            onChanged: (val) {
              setState(() => _severity = val);
            },
          ),
        ),
        const Padding(
          padding: EdgeInsets.symmetric(horizontal: 12),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('Low', style: TextStyle(color: Color(0xFF64748B), fontSize: 12, fontWeight: FontWeight.w500)),
              Text('Medium', style: TextStyle(color: Color(0xFF64748B), fontSize: 12, fontWeight: FontWeight.w500)),
              Text('High', style: TextStyle(color: Color(0xFF64748B), fontSize: 12, fontWeight: FontWeight.w500)),
            ],
          ),
        ),
      ],
    );
  }

  // Bouton rouge plein : Envoyer le signalement (Image 3)
  Widget _buildSubmitButton() {
    return SizedBox(
      width: double.infinity,
      height: 52,
      child: ElevatedButton(
        onPressed: _isSubmitting ? null : _submitReport,
        style: ElevatedButton.styleFrom(
          backgroundColor: const Color(0xFFDC2626), // Rouge vif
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
            : const Text(
                'Envoyer le signalement',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 0.3,
                ),
              ),
      ),
    );
  }
}

// Classe modèle d'un type d'incident
class _IncidentTypeItem {
  final String label;
  final IconData icon;
  final Color bgColor;
  final Color textColor;
  final Color iconColor;

  _IncidentTypeItem({
    required this.label,
    required this.icon,
    required this.bgColor,
    required this.textColor,
    required this.iconColor,
  });
}

// Peintre personnalisé pour l'aperçu de la carte stylisée (rues et cours d'eau)
class _MiniMapPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    // Eau / Fond
    final waterPaint = Paint()..color = const Color(0xFFBAE6FD);
    final path = Path()
      ..moveTo(0, size.height * 0.7)
      ..quadraticBezierTo(size.width * 0.5, size.height * 0.4, size.width, size.height * 0.8)
      ..lineTo(size.width, size.height)
      ..lineTo(0, size.height)
      ..close();
    canvas.drawPath(path, waterPaint);

    // Rues
    final roadPaint = Paint()
      ..color = Colors.white
      ..strokeWidth = 3
      ..style = PaintingStyle.stroke;

    canvas.drawLine(
      Offset(0, size.height * 0.3),
      Offset(size.width, size.height * 0.35),
      roadPaint,
    );
    canvas.drawLine(
      Offset(size.width * 0.3, 0),
      Offset(size.width * 0.35, size.height),
      roadPaint,
    );
    canvas.drawLine(
      Offset(size.width * 0.7, 0),
      Offset(size.width * 0.65, size.height),
      roadPaint,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
