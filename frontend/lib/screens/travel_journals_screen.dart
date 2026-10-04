import 'package:flutter/material.dart';
import '../models/module4_models.dart';
import '../services/module4_api_service.dart';
import 'journal_detail_screen.dart';

class TravelJournalsScreen extends StatefulWidget {
  const TravelJournalsScreen({super.key});

  @override
  State<TravelJournalsScreen> createState() => _TravelJournalsScreenState();
}

class _TravelJournalsScreenState extends State<TravelJournalsScreen> {
  List<TravelJournalModel> _journals = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadJournals();
  }

  Future<void> _loadJournals() async {
    setState(() => _isLoading = true);
    try {
      final list = await Module4ApiService.getJournals();
      if (mounted) {
        setState(() {
          _journals = list;
          _isLoading = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  void _showCreateJournalDialog() {
    final dialogFormKey = GlobalKey<FormState>();
    final titleController = TextEditingController();
    final destController = TextEditingController();
    final startController = TextEditingController();
    final endController = TextEditingController();
    final notesController = TextEditingController();
    String status = 'planning';

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (context, setDialogState) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          title: const Text('Create New Travel Journal'),
          content: SingleChildScrollView(
            child: Form(
              key: dialogFormKey,
              child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextFormField(
                  controller: titleController,
                  decoration: const InputDecoration(
                    labelText: 'Trip Name *',
                    hintText: 'e.g., Summer in Djerba',
                  ),
                  validator: (value) {
                    if (value == null || value.trim().isEmpty) {
                      return 'Trip name is required';
                    }
                    return null;
                  },
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: destController,
                  decoration: const InputDecoration(
                    labelText: 'Destination *',
                    hintText: 'e.g., Djerba, Tunisia',
                  ),
                  validator: (value) {
                    if (value == null || value.trim().isEmpty) {
                      return 'Destination is required';
                    }
                    return null;
                  },
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  value: status,
                  decoration: const InputDecoration(labelText: 'Trip Status'),
                  items: const [
                    DropdownMenuItem(value: 'planning', child: Text('Planning')),
                    DropdownMenuItem(value: 'ongoing', child: Text('Ongoing')),
                    DropdownMenuItem(value: 'completed', child: Text('Completed')),
                  ],
                  onChanged: (val) {
                    if (val != null) setDialogState(() => status = val);
                  },
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: startController,
                  decoration: const InputDecoration(
                    labelText: 'Start Date (YYYY-MM-DD)',
                    hintText: '2025-06-10',
                  ),
                  validator: (value) {
                    if (value != null && value.trim().isNotEmpty) {
                      final dateRegex = RegExp(r'^\d{4}-\d{2}-\d{2}$');
                      if (!dateRegex.hasMatch(value.trim())) {
                        return 'Use format YYYY-MM-DD';
                      }
                    }
                    return null;
                  },
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: endController,
                  decoration: const InputDecoration(
                    labelText: 'End Date (YYYY-MM-DD)',
                    hintText: '2025-06-20',
                  ),
                  validator: (value) {
                    if (value != null && value.trim().isNotEmpty) {
                      final dateRegex = RegExp(r'^\d{4}-\d{2}-\d{2}$');
                      if (!dateRegex.hasMatch(value.trim())) {
                        return 'Use format YYYY-MM-DD';
                      }
                    }
                    return null;
                  },
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: notesController,
                  maxLines: 2,
                  decoration: const InputDecoration(
                    labelText: 'Notes / Itinerary summary',
                  ),
                ),
              ],
            ),
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: () async {
                if (!dialogFormKey.currentState!.validate()) return;
                final nav = Navigator.of(ctx);
                final res = await Module4ApiService.createJournal({
                  'title': titleController.text.trim(),
                  'destination': destController.text.trim(),
                  'status': status,
                  'startDate': startController.text.trim(),
                  'endDate': endController.text.trim(),
                  'notes': notesController.text.trim(),
                });
                if (res != null) {
                  nav.pop();
                  _loadJournals();
                }
              },
              child: const Text('Create'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _deleteJournal(String id) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Journal?'),
        content: const Text('All memories inside this journal will also be deleted.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: TextButton.styleFrom(foregroundColor: Colors.red),
            child: const Text('Delete'),
          ),
        ],
      ),
    );

    if (confirmed == true) {
      final ok = await Module4ApiService.deleteJournal(id);
      if (ok) {
        setState(() => _journals.removeWhere((j) => j.id == id));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    const primaryColor = Color(0xFF1a2a5e);

    return Scaffold(
      backgroundColor: const Color(0xFFf0f2f8),
      appBar: AppBar(
        title: const Text('Travel Journals', style: TextStyle(fontWeight: FontWeight.bold)),
        backgroundColor: Colors.white,
        elevation: 0,
        foregroundColor: primaryColor,
      ),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: primaryColor,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add),
        label: const Text('New Journal'),
        onPressed: _showCreateJournalDialog,
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _journals.isEmpty
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.book_outlined, size: 70, color: Colors.grey.shade400),
                      const SizedBox(height: 16),
                      Text(
                        'No Travel Journals Yet',
                        style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.grey.shade700),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Start a travel diary to record your trips and memorable moments!',
                        textAlign: TextAlign.center,
                        style: TextStyle(color: Colors.grey.shade500),
                      ),
                      const SizedBox(height: 20),
                      ElevatedButton.icon(
                        icon: const Icon(Icons.add, color: Colors.white),
                        label: const Text('Create My First Journal', style: TextStyle(color: Colors.white)),
                        style: ElevatedButton.styleFrom(backgroundColor: primaryColor),
                        onPressed: _showCreateJournalDialog,
                      ),
                    ],
                  ),
                )
              : RefreshIndicator(
                  onRefresh: _loadJournals,
                  child: ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: _journals.length,
                    itemBuilder: (context, index) {
                      final j = _journals[index];
                      return _buildJournalCard(j);
                    },
                  ),
                ),
    );
  }

  Widget _buildJournalCard(TravelJournalModel journal) {
    Color statusColor;
    if (journal.status == 'ongoing') {
      statusColor = Colors.green;
    } else if (journal.status == 'completed') {
      statusColor = Colors.blue;
    } else {
      statusColor = Colors.orange;
    }

    return Card(
      margin: const EdgeInsets.only(bottom: 14),
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () {
          Navigator.push(
            context,
            MaterialPageRoute(
              builder: (_) => JournalDetailScreen(journal: journal),
            ),
          ).then((_) => _loadJournals());
        },
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Text(
                      journal.title,
                      style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: statusColor.withOpacity(0.12),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Text(
                      journal.status.toUpperCase(),
                      style: TextStyle(
                        color: statusColor,
                        fontWeight: FontWeight.bold,
                        fontSize: 11,
                      ),
                    ),
                  ),
                  PopupMenuButton<String>(
                    onSelected: (val) {
                      if (val == 'delete') _deleteJournal(journal.id);
                    },
                    itemBuilder: (ctx) => [
                      const PopupMenuItem(
                        value: 'delete',
                        child: Row(
                          children: [
                            Icon(Icons.delete, color: Colors.red, size: 18),
                            SizedBox(width: 8),
                            Text('Delete', style: TextStyle(color: Colors.red)),
                          ],
                        ),
                      ),
                    ],
                  ),
                ],
              ),
              if (journal.destination != null && journal.destination!.isNotEmpty) ...[
                const SizedBox(height: 6),
                Row(
                  children: [
                    const Icon(Icons.location_on, size: 15, color: Colors.redAccent),
                    const SizedBox(width: 4),
                    Text(
                      journal.destination!,
                      style: TextStyle(color: Colors.grey.shade700, fontSize: 13, fontWeight: FontWeight.w500),
                    ),
                  ],
                ),
              ],
              if (journal.startDate != null || journal.endDate != null) ...[
                const SizedBox(height: 6),
                Row(
                  children: [
                    const Icon(Icons.calendar_today, size: 14, color: Colors.grey),
                    const SizedBox(width: 4),
                    Text(
                      '${journal.startDate ?? ''} — ${journal.endDate ?? ''}',
                      style: TextStyle(color: Colors.grey.shade600, fontSize: 12),
                    ),
                  ],
                ),
              ],
              if (journal.notes != null && journal.notes!.isNotEmpty) ...[
                const SizedBox(height: 8),
                Text(
                  journal.notes!,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(color: Colors.grey.shade800, fontSize: 13),
                ),
              ],
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: const [
                  Text(
                    'View Souvenirs & Notes',
                    style: TextStyle(
                      color: Color(0xFF0284c7),
                      fontWeight: FontWeight.bold,
                      fontSize: 12,
                    ),
                  ),
                  SizedBox(width: 4),
                  Icon(Icons.arrow_forward_ios, size: 11, color: Color(0xFF0284c7)),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
