import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:url_launcher/url_launcher.dart';
import '../models/module4_models.dart';
import '../services/module4_api_service.dart';
import '../services/storage_service.dart';
import '../widgets/custom_bottom_nav_bar.dart';
import '../widgets/safetrip_background.dart';

class JournalDetailScreen extends StatefulWidget {
  final TravelJournalModel journal;

  const JournalDetailScreen({super.key, required this.journal});

  @override
  State<JournalDetailScreen> createState() => _JournalDetailScreenState();
}

class _JournalDetailScreenState extends State<JournalDetailScreen> {
  late TravelJournalModel _journal;
  List<MemoryModel> _memories = [];
  bool _isLoading = true;

  final Map<String, IconData> _moodIcons = {
    'happy': Icons.sentiment_very_satisfied,
    'excited': Icons.celebration,
    'relaxed': Icons.spa,
    'amazed': Icons.auto_awesome,
    'nostalgic': Icons.history_edu,
  };

  final Map<String, Color> _moodColors = {
    'happy': Colors.orange,
    'excited': Colors.purple,
    'relaxed': Colors.green,
    'amazed': Colors.amber,
    'nostalgic': Colors.blueGrey,
  };

  @override
  void initState() {
    super.initState();
    _journal = widget.journal;
    _loadMemories();
  }

  Future<void> _loadMemories() async {
    setState(() => _isLoading = true);
    try {
      final list = await Module4ApiService.getMemories(_journal.id);
      if (mounted) {
        setState(() {
          _memories = list;
          _isLoading = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  void _showAddMemoryDialog() {
    final titleController = TextEditingController();
    final descController = TextEditingController();
    final locController = TextEditingController(text: _journal.destination ?? '');
    final photoController = TextEditingController();
    String selectedMood = 'happy';
    bool isUploadingImage = false;
    String? uploadedImageUrl;

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (context, setDialogState) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          title: const Text('Add a Trip Memory (Souvenir)'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                TextField(
                  controller: titleController,
                  decoration: const InputDecoration(labelText: 'Title / Souvenir name *'),
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  value: selectedMood,
                  decoration: const InputDecoration(labelText: 'Mood / Feeling'),
                  items: _moodIcons.keys.map((mood) {
                    return DropdownMenuItem(
                      value: mood,
                      child: Row(
                        children: [
                          Icon(_moodIcons[mood], color: _moodColors[mood], size: 20),
                          const SizedBox(width: 8),
                          Text(mood[0].toUpperCase() + mood.substring(1)),
                        ],
                      ),
                    );
                  }).toList(),
                  onChanged: (val) {
                    if (val != null) setDialogState(() => selectedMood = val);
                  },
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: locController,
                  decoration: const InputDecoration(labelText: 'Location / Spot'),
                ),
                const SizedBox(height: 14),

                // Image Upload via Firebase Storage
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: Colors.grey.shade50,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: Colors.grey.shade300),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Photo du souvenir',
                        style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold),
                      ),
                      const SizedBox(height: 8),
                      if (isUploadingImage) ...[
                        const LinearProgressIndicator(),
                        const SizedBox(height: 8),
                        const Center(
                          child: Text(
                            'Upload de l\'image en cours...',
                            style: TextStyle(fontSize: 12, color: Colors.blue),
                          ),
                        ),
                      ] else ...[
                        Row(
                          children: [
                            Expanded(
                              child: OutlinedButton.icon(
                                onPressed: () async {
                                  final messenger = ScaffoldMessenger.of(context);
                                  setDialogState(() => isUploadingImage = true);
                                  final result = await StorageService.pickAndUploadImage(
                                    source: ImageSource.gallery,
                                    folder: 'memories',
                                  );
                                  setDialogState(() {
                                    isUploadingImage = false;
                                    if (result.success && result.downloadUrl != null) {
                                      uploadedImageUrl = result.downloadUrl;
                                      photoController.text = result.downloadUrl!;
                                    }
                                  });
                                  if (!result.success && result.errorMessage != null) {
                                    messenger.showSnackBar(
                                      SnackBar(content: Text(result.errorMessage!)),
                                    );
                                  }
                                },
                                icon: const Icon(Icons.photo_library, size: 18),
                                label: const Text('Galerie', style: TextStyle(fontSize: 12)),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: OutlinedButton.icon(
                                onPressed: () async {
                                  final messenger = ScaffoldMessenger.of(context);
                                  setDialogState(() => isUploadingImage = true);
                                  final result = await StorageService.pickAndUploadImage(
                                    source: ImageSource.camera,
                                    folder: 'memories',
                                  );
                                  setDialogState(() {
                                    isUploadingImage = false;
                                    if (result.success && result.downloadUrl != null) {
                                      uploadedImageUrl = result.downloadUrl;
                                      photoController.text = result.downloadUrl!;
                                    }
                                  });
                                  if (!result.success && result.errorMessage != null) {
                                    messenger.showSnackBar(
                                      SnackBar(content: Text(result.errorMessage!)),
                                    );
                                  }
                                },
                                icon: const Icon(Icons.camera_alt, size: 18),
                                label: const Text('Caméra', style: TextStyle(fontSize: 12)),
                              ),
                            ),
                          ],
                        ),
                      ],
                      if (uploadedImageUrl != null || photoController.text.trim().isNotEmpty) ...[
                        const SizedBox(height: 10),
                        ClipRRect(
                          borderRadius: BorderRadius.circular(8),
                          child: Stack(
                            children: [
                              Image.network(
                                Module4ApiService.formatImageUrl(uploadedImageUrl ?? photoController.text.trim()),
                                height: 120,
                                width: double.infinity,
                                fit: BoxFit.cover,
                                errorBuilder: (ctx, error, stackTrace) => Container(
                                  height: 60,
                                  color: Colors.grey.shade200,
                                  alignment: Alignment.center,
                                  child: const Text('Aperçu indisponible', style: TextStyle(fontSize: 12)),
                                ),
                              ),
                              Positioned(
                                top: 4,
                                right: 4,
                                child: CircleAvatar(
                                  radius: 14,
                                  backgroundColor: Colors.black54,
                                  child: IconButton(
                                    padding: EdgeInsets.zero,
                                    icon: const Icon(Icons.close, size: 16, color: Colors.white),
                                    onPressed: () {
                                      setDialogState(() {
                                        uploadedImageUrl = null;
                                        photoController.clear();
                                      });
                                    },
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: photoController,
                  decoration: const InputDecoration(
                    labelText: 'Ou URL personnalisée (optionnel)',
                    hintText: 'https://...',
                    isDense: true,
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: descController,
                  maxLines: 3,
                  decoration: const InputDecoration(
                    labelText: 'Description / Story',
                    hintText: 'What made this moment special?',
                  ),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: () async {
                if (titleController.text.trim().isEmpty) return;
                final nav = Navigator.of(ctx);
                final res = await Module4ApiService.createMemory(_journal.id, {
                  'title': titleController.text.trim(),
                  'mood': selectedMood,
                  'location': locController.text.trim(),
                  'photoUrl': photoController.text.trim(),
                  'description': descController.text.trim(),
                  'date': DateTime.now().toIso8601String().split('T').first,
                });
                if (res != null) {
                  nav.pop();
                  _loadMemories();
                }
              },
              child: const Text('Save Memory'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _deleteMemory(String id) async {
    final ok = await Module4ApiService.deleteMemory(id);
    if (ok) {
      setState(() => _memories.removeWhere((m) => m.id == id));
    }
  }

  @override
  Widget build(BuildContext context) {
    const primaryColor = Color(0xFF1a2a5e);

    return Scaffold(
      backgroundColor: Colors.transparent,
      bottomNavigationBar: const SafeTripBottomNavBar(currentIndex: 0),
      appBar: AppBar(
        title: Text(_journal.title, style: const TextStyle(fontWeight: FontWeight.bold)),
        backgroundColor: Colors.white,
        elevation: 0,
        foregroundColor: primaryColor,
      ),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: primaryColor,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_photo_alternate),
        label: const Text('Add Memory'),
        onPressed: _showAddMemoryDialog,
      ),
      body: SafeTripBackground(
        child: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                // Journal Overview Header Card
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(16),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withOpacity(0.04),
                        blurRadius: 8,
                        offset: const Offset(0, 2),
                      ),
                    ],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Row(
                              children: [
                                const Icon(Icons.flight_takeoff, color: primaryColor),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: Text(
                                    _journal.destination ?? 'Trip Destination',
                                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: _getStatusColor(_journal.status).withOpacity(0.15),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Text(
                              _journal.status.toUpperCase(),
                              style: TextStyle(
                                color: _getStatusColor(_journal.status),
                                fontWeight: FontWeight.bold,
                                fontSize: 11,
                              ),
                            ),
                          ),
                        ],
                      ),
                      if (_journal.startDate != null || _journal.endDate != null) ...[
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            const Icon(Icons.calendar_today, size: 14, color: Colors.grey),
                            const SizedBox(width: 6),
                            Text(
                              '${_journal.startDate ?? ''} → ${_journal.endDate ?? ''}',
                              style: TextStyle(color: Colors.grey.shade700, fontSize: 13),
                            ),
                          ],
                        ),
                      ],
                      if (_journal.notes != null && _journal.notes!.isNotEmpty) ...[
                        const SizedBox(height: 10),
                        Text(
                          _journal.notes!,
                          style: TextStyle(color: Colors.grey.shade800, fontSize: 13, height: 1.4),
                        ),
                      ],
                    ],
                  ),
                ),

                const SizedBox(height: 20),

                // Memories Section Title
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Trip Souvenirs & Moments (${_memories.length})',
                      style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                    ),
                  ],
                ),
                const SizedBox(height: 12),

                if (_memories.isEmpty)
                  Container(
                    padding: const EdgeInsets.all(32),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Column(
                      children: [
                        Icon(Icons.collections_bookmark_outlined, size: 54, color: Colors.grey.shade400),
                        const SizedBox(height: 14),
                        const Text(
                          'No memories recorded yet',
                          style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'Tap the button below to add photos, feelings and notes from your journey!',
                          textAlign: TextAlign.center,
                          style: TextStyle(color: Colors.grey.shade600, fontSize: 13),
                        ),
                      ],
                    ),
                  )
                else
                  ..._memories.map((mem) => _buildMemoryCard(mem)),
                const SizedBox(height: 60),
              ],
            ),
      ),
    );
  }

  Widget _buildMemoryCard(MemoryModel memory) {
    final moodIcon = _moodIcons[memory.mood.toLowerCase()] ?? Icons.star;
    final moodColor = _moodColors[memory.mood.toLowerCase()] ?? Colors.blue;

    return Card(
      margin: const EdgeInsets.only(bottom: 14),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      clipBehavior: Clip.antiAlias,
      elevation: 2,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (memory.photoUrl != null && memory.photoUrl!.trim().isNotEmpty)
            SizedBox(
              height: 180,
              width: double.infinity,
              child: Stack(
                children: [
                  Positioned.fill(
                    child: Image.network(
                      Module4ApiService.formatImageUrl(memory.photoUrl!),
                      fit: BoxFit.cover,
                      errorBuilder: (_, __, ___) => Container(
                        color: Colors.grey.shade100,
                        alignment: Alignment.center,
                        child: const Icon(
                          Icons.broken_image_outlined,
                          color: Colors.grey,
                          size: 36,
                        ),
                      ),
                    ),
                  ),
                  Positioned(
                    top: 8,
                    right: 8,
                    child: Material(
                      color: Colors.black54,
                      shape: const CircleBorder(),
                      child: IconButton(
                        icon: const Icon(Icons.download_rounded, color: Colors.white, size: 20),
                        tooltip: 'Télécharger sur l\'appareil',
                        onPressed: () => _downloadMemoryImage(memory.photoUrl!),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(6),
                      decoration: BoxDecoration(
                        color: moodColor.withOpacity(0.15),
                        shape: BoxShape.circle,
                      ),
                      child: Icon(moodIcon, color: moodColor, size: 18),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            memory.title,
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                          ),
                          if (memory.date != null)
                            Text(
                              memory.date!,
                              style: TextStyle(color: Colors.grey.shade500, fontSize: 11),
                            ),
                        ],
                      ),
                    ),
                    IconButton(
                      icon: const Icon(Icons.delete_outline, size: 20, color: Colors.grey),
                      onPressed: () => _deleteMemory(memory.id),
                    ),
                  ],
                ),
                if (memory.location != null && memory.location!.isNotEmpty) ...[
                  const SizedBox(height: 6),
                  Row(
                    children: [
                      const Icon(Icons.location_on, size: 14, color: Colors.redAccent),
                      const SizedBox(width: 4),
                      Text(
                        memory.location!,
                        style: TextStyle(color: Colors.grey.shade600, fontSize: 12),
                      ),
                    ],
                  ),
                ],
                if (memory.description != null && memory.description!.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Text(
                    memory.description!,
                    style: TextStyle(color: Colors.grey.shade800, fontSize: 13, height: 1.4),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _downloadMemoryImage(String photoUrl) async {
    final messenger = ScaffoldMessenger.of(context);
    try {
      final downloadUrl = Module4ApiService.getDownloadUrl(photoUrl);
      final uri = Uri.parse(downloadUrl);
      if (await canLaunchUrl(uri)) {
        await launchUrl(uri, mode: LaunchMode.externalApplication);
        messenger.showSnackBar(
          const SnackBar(
            content: Text('Téléchargement de l\'image en cours...'),
            duration: Duration(seconds: 2),
          ),
        );
      } else {
        messenger.showSnackBar(
          const SnackBar(content: Text('Impossible d\'ouvrir le lien de téléchargement.')),
        );
      }
    } catch (e) {
      messenger.showSnackBar(
        SnackBar(content: Text('Erreur téléchargement : $e')),
      );
    }
  }

  Color _getStatusColor(String status) {
    switch (status.toLowerCase()) {
      case 'ongoing':
        return Colors.green;
      case 'completed':
        return Colors.blue;
      case 'planning':
        return Colors.orange;
      default:
        return Colors.grey;
    }
  }
}
