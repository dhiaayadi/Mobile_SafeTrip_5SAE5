import 'dart:convert';
import 'dart:io' show Platform;
import 'dart:math' as math;
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import '../models/place.dart';
import '../models/review.dart';

class PlaceService {
  // Détection automatique de l'URL pour Spring Boot :
  // Sur émulateur Android, l'adresse du PC hôte est 10.0.2.2
  // Sur Windows ou Web, c'est localhost
  static String get baseUrl {
    if (!kIsWeb && Platform.isAndroid) {
      return 'http://10.0.2.2:8081/api/places';
    }
    return 'http://localhost:8081/api/places';
  }

  // Permet de savoir si le dernier appel a réussi via Spring Boot ou via Mock
  bool isConnectedToBackend = false;
  bool forceMock = false;

  // ─────────────────────────────────────────────────────────────────────────
  // LIEUX RÉELS EN TUNISIE — coordonnées GPS vérifiées sur Google Maps
  // ─────────────────────────────────────────────────────────────────────────
  final List<Place> _mockPlaces = [
    // ── HÔTELS ──────────────────────────────────────────────────────────────
    Place(
      id: '1',
      name: 'The Residence Tunis',
      type: 'hotel',
      address: 'Les Côtes de Carthage, La Marsa, Tunis',
      latitude: 36.8778,
      longitude: 10.3242,
      distance: 0.0,
      rating: 0.0,
      reviewsCount: 0,
      phoneNumber: '+216 71 910 101',
      openingHours: '24h/24 – 7j/7',
      description:
          'Hôtel 5 étoiles de luxe au bord de la mer à La Marsa. Piscines, spa, restaurants gastronomiques et vue imprenable sur la Méditerranée.',
      isOpen: true,
    ),
    Place(
      id: '2',
      name: 'Hôtel Africa Tunis',
      type: 'hotel',
      address: 'Avenue Habib Bourguiba, Tunis Centre',
      latitude: 36.7992,
      longitude: 10.1808,
      distance: 0.0,
      rating: 0.0,
      reviewsCount: 0,
      phoneNumber: '+216 71 347 477',
      openingHours: '24h/24 – 7j/7',
      description:
          'Hôtel emblématique sur l\'avenue Habib Bourguiba, en plein centre de Tunis. Vue panoramique depuis les chambres supérieures, restaurant rooftop.',
      isOpen: true,
    ),
    Place(
      id: '3',
      name: 'Laico Tunis',
      type: 'hotel',
      address: 'Avenue de la Ligue Arabe, Tunis',
      latitude: 36.8120,
      longitude: 10.1728,
      distance: 0.0,
      rating: 0.0,
      reviewsCount: 0,
      phoneNumber: '+216 71 788 100',
      openingHours: '24h/24 – 7j/7',
      description:
          'Hôtel 5 étoiles au coeur de Tunis avec piscine extérieure, centre d\'affaires et plusieurs restaurants. Idéal pour voyageurs d\'affaires et touristes.',
      isOpen: true,
    ),
    // ── RESTAURANTS ─────────────────────────────────────────────────────────
    Place(
      id: '4',
      name: 'Restaurant Dar El Jeld',
      type: 'restaurant',
      address: '5-10 Rue Dar El Jeld, Médina de Tunis',
      latitude: 36.7978,
      longitude: 10.1685,
      distance: 0.0,
      rating: 0.0,
      reviewsCount: 0,
      phoneNumber: '+216 71 560 916',
      openingHours: '12:30–15:00 / 19:00–23:00',
      description:
          'Restaurant gastronomique tunisien dans un palais du XVIIe siècle. Spécialités régionales raffinées : brik, couscous royal, tajine d\'agneau. Classé meilleur restaurant de Tunisie.',
      isOpen: true,
    ),
    Place(
      id: '5',
      name: 'Café Saf Saf – Sidi Bou Said',
      type: 'restaurant',
      address: 'Place Sidi Bou Said, Sidi Bou Said',
      latitude: 36.8711,
      longitude: 10.3413,
      distance: 0.0,
      rating: 0.0,
      reviewsCount: 0,
      phoneNumber: '+216 71 740 267',
      openingHours: '08:00 – 23:00',
      description:
          'Café historique avec vue panoramique sur la Méditerranée. Célèbre pour son thé à la menthe et ses bambalouni (beignets). Ambiance unique dans le village bleu et blanc.',
      isOpen: true,
    ),
    Place(
      id: '6',
      name: 'Restaurant Le Berbère',
      type: 'restaurant',
      address: 'Place du Gouvernement, Médina de Tunis',
      latitude: 36.7985,
      longitude: 10.1702,
      distance: 0.0,
      rating: 0.0,
      reviewsCount: 0,
      phoneNumber: '+216 71 560 988',
      openingHours: '12:00 – 23:00',
      description:
          'Cuisine tunisienne authentique dans un riad traditionnel de la Médina. Couscous, tajines, brik à l\'oeuf et pâtisseries locales. Cadre exceptionnel.',
      isOpen: true,
    ),
    // ── PHARMACIES ──────────────────────────────────────────────────────────
    Place(
      id: '7',
      name: 'Pharmacie Centrale de Tunis',
      type: 'pharmacie',
      address: '33 Avenue Habib Bourguiba, Tunis',
      latitude: 36.7994,
      longitude: 10.1823,
      distance: 0.0,
      rating: 0.0,
      reviewsCount: 0,
      phoneNumber: '+216 71 330 880',
      openingHours: 'Lun-Sam : 08:00–20:00 (garde de nuit assurée)',
      description:
          'Grande pharmacie en centre-ville avec large gamme de médicaments, matériel médical et parapharmacie. Service de garde nocturne.',
      isOpen: true,
    ),
    Place(
      id: '8',
      name: 'Pharmacie El Menzah',
      type: 'pharmacie',
      address: 'Avenue Tahar Ben Ammar, El Menzah, Tunis',
      latitude: 36.8378,
      longitude: 10.1959,
      distance: 0.0,
      rating: 0.0,
      reviewsCount: 0,
      phoneNumber: '+216 71 234 100',
      openingHours: 'Lun-Sam : 08:30–19:30',
      description:
          'Pharmacie moderne dans le quartier résidentiel d\'El Menzah. Conseils personnalisés, médicaments sur ordonnance et sans ordonnance.',
      isOpen: true,
    ),
    // ── HÔPITAUX ────────────────────────────────────────────────────────────
    Place(
      id: '9',
      name: 'Hôpital Charles Nicolle',
      type: 'hopital',
      address: 'Boulevard du 9 Avril 1938, Tunis',
      latitude: 36.8193,
      longitude: 10.1649,
      distance: 0.0,
      rating: 0.0,
      reviewsCount: 0,
      phoneNumber: '+216 71 578 000',
      openingHours: 'Urgences 24h/24 – 7j/7',
      description:
          'Principal hôpital universitaire de Tunis. Services d\'urgences, chirurgie, cardiologie, pédiatrie et réanimation. Centre de traumatologie.',
      isOpen: true,
    ),
    Place(
      id: '10',
      name: 'Clinique Les Oliviers',
      type: 'hopital',
      address: 'Avenue Taïeb Mehiri, La Soukra, Tunis',
      latitude: 36.8620,
      longitude: 10.2150,
      distance: 0.0,
      rating: 0.0,
      reviewsCount: 0,
      phoneNumber: '+216 71 768 777',
      openingHours: 'Urgences 24h/24 – 7j/7',
      description:
          'Clinique privée de référence à Tunis. Médecine générale, chirurgie orthopédique, cardiologie, gynécologie et maternité. Personnel multilingue.',
      isOpen: true,
    ),
    // ── COMMISSARIATS ───────────────────────────────────────────────────────
    Place(
      id: '11',
      name: 'Sûreté Nationale – Tunis Centre',
      type: 'commissariat',
      address: 'Avenue Habib Bourguiba, Tunis',
      latitude: 36.7986,
      longitude: 10.1793,
      distance: 0.0,
      rating: 0.0,
      reviewsCount: 0,
      phoneNumber: '+216 71 340 880',
      openingHours: '24h/24 – 7j/7',
      description:
          'Commissariat central de Tunis. Déclarations de vol, perte de documents, assistance aux voyageurs étrangers. Permanence 24h/24.',
      isOpen: true,
    ),
    Place(
      id: '12',
      name: 'Commissariat de La Marsa',
      type: 'commissariat',
      address: 'Avenue de la République, La Marsa',
      latitude: 36.8783,
      longitude: 10.3255,
      distance: 0.0,
      rating: 0.0,
      reviewsCount: 0,
      phoneNumber: '+216 71 774 133',
      openingHours: '24h/24 – 7j/7',
      description:
          'Commissariat de police de La Marsa. Assistance aux touristes, déclaration de vols, urgences policières. Policiers anglophones disponibles.',
      isOpen: true,
    ),
    // ── SITES TOURISTIQUES ──────────────────────────────────────────────────
    Place(
      id: '13',
      name: 'Médina de Tunis (UNESCO)',
      type: 'site_touristique',
      address: 'Médina, Tunis',
      latitude: 36.7984,
      longitude: 10.1714,
      distance: 0.0,
      rating: 0.0,
      reviewsCount: 0,
      phoneNumber: '+216 71 260 063',
      openingHours: '08:00 – 20:00',
      description:
          'Médina classée au patrimoine mondial de l\'UNESCO. Souks, mosquée Zitouna, palais beylicaux, artisanat traditionnel. Un incontournable de Tunis.',
      isOpen: true,
    ),
    Place(
      id: '14',
      name: 'Site Archéologique de Carthage',
      type: 'site_touristique',
      address: 'Carthage, Tunis',
      latitude: 36.8528,
      longitude: 10.3238,
      distance: 0.0,
      rating: 0.0,
      reviewsCount: 0,
      phoneNumber: '+216 71 730 036',
      openingHours: '08:30–17:00 (été : jusqu\'à 19h)',
      description:
          'Vestiges de l\'antique Carthage classés UNESCO. Thermes d\'Antonin, colline de Byrsa, musée national. Histoire de 3000 ans.',
      isOpen: true,
    ),
    Place(
      id: '15',
      name: 'Village de Sidi Bou Said',
      type: 'site_touristique',
      address: 'Sidi Bou Said, Gouvernorat de Tunis',
      latitude: 36.8711,
      longitude: 10.3412,
      distance: 0.0,
      rating: 0.0,
      reviewsCount: 0,
      openingHours: 'Accès libre – commerces 09:00–22:00',
      description:
          'Village pittoresque aux maisons blanches et bleues surplombant la Méditerranée. Palais Ennejma Ezzahra, galeries d\'art, cafés et ruelles authentiques.',
      isOpen: true,
    ),
    Place(
      id: '16',
      name: 'Musée National du Bardo',
      type: 'site_touristique',
      address: 'Le Bardo, Tunis',
      latitude: 36.8093,
      longitude: 10.1349,
      distance: 0.0,
      rating: 0.0,
      reviewsCount: 0,
      phoneNumber: '+216 71 513 842',
      openingHours: 'Mar-Dim : 09:30–17:00 (fermé lundi)',
      description:
          'L\'un des plus grands musées d\'Afrique du Nord. Collection de mosaïques romaines exceptionnelle, antiquités préhistoriques, islamiques et méditerranéennes.',
      isOpen: true,
    ),
    Place(
      id: '17',
      name: 'Amphithéâtre d\'El Jem (UNESCO)',
      type: 'site_touristique',
      address: 'El Jem, Gouvernorat de Mahdia',
      latitude: 35.2966,
      longitude: 10.7068,
      distance: 0.0,
      rating: 0.0,
      reviewsCount: 0,
      phoneNumber: '+216 73 630 411',
      openingHours: '08:00 – 19:00',
      description:
          'Troisième plus grand amphithéâtre romain du monde, classé UNESCO. Capacité de 35 000 spectateurs. Festival international de musique symphonique chaque été.',
      isOpen: true,
    ),
    // ── COMMERCES ───────────────────────────────────────────────────────────
    Place(
      id: '18',
      name: 'Souk des Chèchias – Médina',
      type: 'commerce',
      address: 'Souk des Chèchias, Médina, Tunis',
      latitude: 36.7991,
      longitude: 10.1708,
      distance: 0.0,
      rating: 0.0,
      reviewsCount: 0,
      openingHours: 'Lun-Sam : 09:00–19:00',
      description:
          'Souk traditionnel spécialisé dans la fabrication artisanale de la chéchia, coiffure tunisienne emblématique. Artisanat authentique, poteries et tapis.',
      isOpen: true,
    ),
    Place(
      id: '19',
      name: 'Centre Commercial Azur City',
      type: 'commerce',
      address: 'Route de La Marsa, La Soukra, Tunis',
      latitude: 36.8589,
      longitude: 10.2289,
      distance: 0.0,
      rating: 0.0,
      reviewsCount: 0,
      phoneNumber: '+216 71 868 000',
      openingHours: '10:00–22:00 (7j/7)',
      description:
          'Grand centre commercial moderne avec enseignes nationales et internationales, cinéma multiplexe, food court et espaces loisirs. Parking gratuit.',
      isOpen: true,
    ),
  ];

  /// Récupération des lieux:
  /// 1. Tente d'appeler l'API Spring Boot: GET /api/places?type=...&query=...&lat=...&lng=...
  /// 2. Si le backend répond (code 200), on parse les données du backend.
  /// 3. Si le backend est éteint, on bascule sur les données locales (lieux réels tunisiens).
  Future<List<Place>> searchPlaces({
    String? query,
    String? categoryType,
    double? latitude,
    double? longitude,
  }) async {
    if (forceMock) {
      isConnectedToBackend = false;
      return _filterAndComputeDistance(
        query: query,
        categoryType: categoryType,
        userLat: latitude,
        userLng: longitude,
      );
    }

    try {
      final queryParams = <String, String>{};
      if (categoryType != null && categoryType.isNotEmpty && categoryType != 'all') {
        queryParams['type'] = categoryType;
      }
      if (query != null && query.trim().isNotEmpty) {
        queryParams['query'] = query.trim();
      }
      if (latitude != null && longitude != null) {
        queryParams['lat'] = latitude.toString();
        queryParams['lng'] = longitude.toString();
      }

      final uri = Uri.parse(baseUrl).replace(
          queryParameters: queryParams.isNotEmpty ? queryParams : null);
      final response = await http.get(uri).timeout(const Duration(seconds: 3));

      if (response.statusCode == 200) {
        final List<dynamic> data = json.decode(utf8.decode(response.bodyBytes));
        isConnectedToBackend = true;
        return data.map((json) => Place.fromJson(json)).toList();
      } else {
        debugPrint('Spring Boot a renvoyé code ${response.statusCode}, utilisation du Mock');
        isConnectedToBackend = false;
        return _filterAndComputeDistance(
            query: query, categoryType: categoryType, userLat: latitude, userLng: longitude);
      }
    } catch (e) {
      debugPrint('Spring Boot inaccessible ($e) -> Bascule sur les données locales (lieux tunisiens)');
      isConnectedToBackend = false;
      return _filterAndComputeDistance(
          query: query, categoryType: categoryType, userLat: latitude, userLng: longitude);
    }
  }

  /// Filtrage local + calcul de distance réelle (Haversine) depuis la position GPS du voyageur
  List<Place> _filterAndComputeDistance({
    String? query,
    String? categoryType,
    double? userLat,
    double? userLng,
  }) {
    final filtered = _mockPlaces.where((place) {
      final matchCategory = categoryType == null ||
          categoryType.isEmpty ||
          categoryType == 'all' ||
          place.type.toLowerCase() == categoryType.toLowerCase();

      final q = query?.trim().toLowerCase() ?? '';
      final matchQuery = q.isEmpty ||
          place.name.toLowerCase().contains(q) ||
          place.address.toLowerCase().contains(q) ||
          (place.description?.toLowerCase().contains(q) ?? false);

      return matchCategory && matchQuery;
    }).toList();

    // Calcul de la distance réelle si la position GPS du voyageur est connue
    if (userLat != null && userLng != null) {
      return filtered.map((place) {
        final distKm = _haversineKm(userLat, userLng, place.latitude, place.longitude);
        return Place(
          id: place.id,
          name: place.name,
          type: place.type,
          address: place.address,
          latitude: place.latitude,
          longitude: place.longitude,
          distance: double.parse(distKm.toStringAsFixed(2)),
          rating: place.rating,
          reviewsCount: place.reviewsCount,
          phoneNumber: place.phoneNumber,
          openingHours: place.openingHours,
          description: place.description,
          imageUrl: place.imageUrl,
          isOpen: place.isOpen,
        );
      }).toList();
    }

    return filtered;
  }

  /// Calcul de distance (formule de Haversine) entre deux coordonnées GPS
  double _haversineKm(double lat1, double lng1, double lat2, double lng2) {
    const r = 6371.0; // rayon Terre en km
    final dLat = _toRad(lat2 - lat1);
    final dLng = _toRad(lng2 - lng1);
    final a = math.pow(math.sin(dLat / 2), 2) +
        math.cos(_toRad(lat1)) *
            math.cos(_toRad(lat2)) *
            math.pow(math.sin(dLng / 2), 2);
    final c = 2 * math.asin(math.sqrt(a));
    return r * c;
  }

  double _toRad(double deg) => deg * math.pi / 180.0;

  /// Récupération des avis d'un lieu depuis Spring Boot
  Future<List<Review>> getReviews(String placeId) async {
    try {
      final uri = Uri.parse('$baseUrl/$placeId/reviews');
      final response = await http.get(uri).timeout(const Duration(seconds: 4));
      if (response.statusCode == 200) {
        final List<dynamic> data = json.decode(utf8.decode(response.bodyBytes));
        return data.map((j) => Review.fromJson(j)).toList();
      }
    } catch (e) {
      debugPrint('Spring Boot avis inaccessible ($e)');
    }
    return [];
  }

  /// Récupérer les détails à jour d'un lieu depuis l'API
  Future<Place?> getPlaceById(String id, {double? latitude, double? longitude}) async {
    try {
      final queryParams = <String, String>{};
      if (latitude != null && longitude != null) {
        queryParams['lat'] = latitude.toString();
        queryParams['lng'] = longitude.toString();
      }
      final uri = Uri.parse('$baseUrl/$id').replace(
          queryParameters: queryParams.isNotEmpty ? queryParams : null);
      final response = await http.get(uri).timeout(const Duration(seconds: 4));
      if (response.statusCode == 200) {
        final data = json.decode(utf8.decode(response.bodyBytes));
        return Place.fromJson(data);
      }
    } catch (e) {
      debugPrint('Erreur getPlaceById ($e)');
    }
    return null;
  }

  /// Ajouter ou modifier un avis dans PostgreSQL via le backend
  Future<Review?> addReview(Review review) async {
    try {
      final uri = Uri.parse('$baseUrl/${review.placeId}/reviews');
      final response = await http
          .post(
            uri,
            headers: {'Content-Type': 'application/json; charset=utf-8'},
            body: json.encode({
              'placeId': int.tryParse(review.placeId) ?? review.placeId,
              if (review.userId != null) 'userId': review.userId,
              'authorName': review.authorName,
              'rating': review.rating,
              'safetyLevel': review.safetyLevel,
              'visitDate': review.visitDate.toIso8601String(),
              'comment': review.comment,
              'recommends': review.recommends,
              'isVerified': review.isVerified,
            }),
          )
          .timeout(const Duration(seconds: 5));

      if (response.statusCode == 200 || response.statusCode == 201) {
        final data = json.decode(utf8.decode(response.bodyBytes));
        debugPrint('Avis enregistré avec succès ! ID: ${data['id']}');
        return Review.fromJson(data);
      } else {
        debugPrint('Erreur HTTP ${response.statusCode}: ${response.body}');
      }
    } catch (e) {
      debugPrint('Erreur lors de l\'envoi de l\'avis: $e');
    }
    return null;
  }

  /// Ajouter un nouveau lieu dans Spring Boot et SQLite (safetrip.db)
  Future<Place?> createPlace(Place place) async {
    try {
      final uri = Uri.parse(baseUrl);
      final body = {
        'name': place.name,
        'type': place.type,
        'address': place.address,
        'latitude': place.latitude,
        'longitude': place.longitude,
        'phoneNumber': place.phoneNumber,
        'openingHours': place.openingHours,
        'description': place.description,
        'imageUrl': place.imageUrl,
        'isOpen': place.isOpen,
        'rating': 5.0,
        'reviewsCount': 0,
      };

      final response = await http
          .post(
            uri,
            headers: {'Content-Type': 'application/json; charset=utf-8'},
            body: json.encode(body),
          )
          .timeout(const Duration(seconds: 5));

      if (response.statusCode == 200 || response.statusCode == 201) {
        final data = json.decode(utf8.decode(response.bodyBytes));
        debugPrint('Lieu créé dans Spring Boot avec succès ! ID: ${data['id']}');
        return Place.fromJson(data);
      } else {
        debugPrint('Erreur création lieu HTTP ${response.statusCode}: ${response.body}');
      }
    } catch (e) {
      debugPrint('Erreur lors de la création du lieu dans Spring Boot: $e');
    }
    return null;
  }

  /// Modifier un lieu existant dans Spring Boot et SQLite (safetrip.db)
  Future<Place?> updatePlace(Place place) async {
    try {
      final uri = Uri.parse('$baseUrl/${place.id}');
      final body = {
        'id': int.tryParse(place.id) ?? place.id,
        'name': place.name,
        'type': place.type,
        'address': place.address,
        'latitude': place.latitude,
        'longitude': place.longitude,
        'phoneNumber': place.phoneNumber,
        'openingHours': place.openingHours,
        'description': place.description,
        'imageUrl': place.imageUrl,
        'isOpen': place.isOpen,
        'rating': place.rating,
        'reviewsCount': place.reviewsCount,
      };

      final response = await http
          .put(
            uri,
            headers: {'Content-Type': 'application/json; charset=utf-8'},
            body: json.encode(body),
          )
          .timeout(const Duration(seconds: 5));

      if (response.statusCode == 200) {
        final data = json.decode(utf8.decode(response.bodyBytes));
        debugPrint('Lieu mis à jour avec succès ! ID: ${data['id']}');
        return Place.fromJson(data);
      } else {
        debugPrint('Erreur mise à jour lieu HTTP ${response.statusCode}: ${response.body}');
      }
    } catch (e) {
      debugPrint('Erreur lors de la modification du lieu dans Spring Boot: $e');
    }
    return null;
  }

  /// Supprimer un lieu dans Spring Boot et SQLite (safetrip.db)
  Future<bool> deletePlace(String placeId) async {
    try {
      final uri = Uri.parse('$baseUrl/$placeId');
      final response = await http.delete(uri).timeout(const Duration(seconds: 5));

      if (response.statusCode == 200 || response.statusCode == 204) {
        debugPrint('Lieu $placeId supprimé avec succès de la base de données !');
        return true;
      } else {
        debugPrint('Erreur suppression lieu HTTP ${response.statusCode}: ${response.body}');
      }
    } catch (e) {
      debugPrint('Erreur lors de la suppression du lieu dans Spring Boot: $e');
    }
    return false;
  }
}
