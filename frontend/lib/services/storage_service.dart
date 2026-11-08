import 'package:flutter/foundation.dart';
import 'package:image_picker/image_picker.dart';
import 'package:firebase_storage/firebase_storage.dart';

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
  static FirebaseStorage? get _storage {
    try {
      return FirebaseStorage.instance;
    } catch (e) {
      debugPrint('FirebaseStorage initialization error: $e');
      return null;
    }
  }

  /// Picks an image from camera or gallery and uploads it to Firebase Storage.
  /// Returns download URL and local file handle.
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

      final storage = _storage;
      if (storage == null) {
        return UploadImageResult(
          success: false,
          localFile: pickedFile,
          errorMessage: 'Firebase Storage non disponible sur cet appareil.',
        );
      }

      // Read file bytes (compatible with both Web and Mobile platforms)
      final Uint8List fileBytes = await pickedFile.readAsBytes();
      final String timestamp = DateTime.now().millisecondsSinceEpoch.toString();
      final String extension = pickedFile.name.contains('.')
          ? pickedFile.name.split('.').last
          : 'jpg';
      final String storagePath = '$folder/$timestamp.$extension';

      final Reference ref = storage.ref().child(storagePath);
      final SettableMetadata metadata = SettableMetadata(
        contentType: 'image/$extension',
        customMetadata: {'uploadedAt': DateTime.now().toIso8601String()},
      );

      final UploadTask uploadTask = ref.putData(fileBytes, metadata);
      final TaskSnapshot snapshot = await uploadTask;
      final String downloadUrl = await snapshot.ref.getDownloadURL();

      return UploadImageResult(
        success: true,
        downloadUrl: downloadUrl,
        localFile: pickedFile,
      );
    } catch (e) {
      debugPrint('Firebase Storage upload error: $e');
      return UploadImageResult(
        success: false,
        errorMessage: 'Échec de l\'upload : $e',
      );
    }
  }
}
