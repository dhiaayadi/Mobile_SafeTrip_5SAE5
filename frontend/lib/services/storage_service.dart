import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';
import 'package:image_picker/image_picker.dart';
import '../api_service.dart';
import 'module4_api_service.dart';

class UploadImageResult {
  final bool success;
  final String? downloadUrl;
  final String? errorMessage;
  final XFile? localFile;

  UploadImageResult({
    required this.success,
    this.downloadUrl,
    this.errorMessage,
    this.localFile,
  });
}

class StorageService {
  static final ImagePicker _picker = ImagePicker();

  /// Picks an image from camera or gallery and uploads it via Multipart HTTP
  /// to the Node.js backend (saved in uploads/memories/).
  /// Returns the relative path/URL and local file handle.
  static Future<UploadImageResult> pickAndUploadImage({
    ImageSource source = ImageSource.gallery,
    String folder = 'memories',
  }) async {
    try {
      final XFile? pickedFile = await _picker.pickImage(
        source: source,
        maxWidth: 1600,
        maxHeight: 1600,
        imageQuality: 85,
      );

      if (pickedFile == null) {
        return UploadImageResult(
          success: false,
          errorMessage: 'Aucune image sélectionnée.',
        );
      }

      final uri = Uri.parse('${Module4ApiService.baseUrl}/memories/upload');
      final request = http.MultipartRequest('POST', uri);

      final token = await ApiService.getToken();
      if (token != null && token.isNotEmpty) {
        request.headers['Authorization'] = 'Bearer $token';
      }

      final ext = pickedFile.name.contains('.')
          ? pickedFile.name.split('.').last.toLowerCase()
          : 'jpg';
      final mimeSubtype = (ext == 'png' || ext == 'webp' || ext == 'gif') ? ext : 'jpeg';

      final fileBytes = await pickedFile.readAsBytes();
      final multipartFile = http.MultipartFile.fromBytes(
        'image',
        fileBytes,
        filename: pickedFile.name.isNotEmpty
            ? pickedFile.name
            : 'memory_${DateTime.now().millisecondsSinceEpoch}.$ext',
        contentType: MediaType('image', mimeSubtype),
      );
      request.files.add(multipartFile);

      final streamedResponse = await request.send();
      final response = await http.Response.fromStream(streamedResponse);

      if (response.statusCode >= 200 && response.statusCode < 300) {
        final data = jsonDecode(response.body);
        if (data['success'] == true && data['photoUrl'] != null) {
          return UploadImageResult(
            success: true,
            downloadUrl: data['photoUrl'],
            localFile: pickedFile,
          );
        } else {
          return UploadImageResult(
            success: false,
            errorMessage: data['message'] ?? 'Erreur lors de l\'enregistrement de l\'image.',
            localFile: pickedFile,
          );
        }
      } else {
        return UploadImageResult(
          success: false,
          errorMessage: 'Erreur serveur lors de l\'upload (${response.statusCode})',
          localFile: pickedFile,
        );
      }
    } catch (e) {
      debugPrint('Node.js Multer upload error: $e');
      return UploadImageResult(
        success: false,
        errorMessage: 'Échec de l\'upload : $e',
      );
    }
  }
}
