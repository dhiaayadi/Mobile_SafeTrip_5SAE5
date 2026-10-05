import 'dart:convert';
import 'dart:io' show Platform;
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import '../models/place.dart';
import '../models/review.dart';

class PlaceService {
  // Détection automatique de l'URL pour Spring Boot :
  // Sur émulateur Android, l'adresse du PC hôte est impérativement 10.0.2.2 (et non localhost)
  // Sur Windows ou Web, c'est localhost
  static String get baseUrl {
    if (!kIsWeb && Platform.isAndroid) {
      return 'http://10.0.2.2:8080/api/places';
    }
    return 'http://localhost:8080/api/places';
  }

  // Permet de savoir si le dernier appel a réussi via Spring Boot ou via Mock
  bool isConnectedToBackend = false;
  bool forceMock = false;

  // Données de test (Mock Data) ultra-complètes et réalistes
  final List<Place> _mockPlaces = [
    Place(
      id: '1',
      name: 'Grand Hôtel Blue Palace',
      type: 'hotel',
      address: '14 Avenue de la République, Centre-Ville',
      latitude: 41.0082,
      longitude: 28.9784,
      distance: 0.6,
      rating: 4.8,
      reviewsCount: 142,
      phoneNumber: '+216 71 234 567',
      openingHours: '24h / 24 - 7j / 7',
      description: 'Hôtel 4 étoiles de luxe avec vue panoramique, piscine et réception ouverte en continu.',
      isOpen: true,
    ),
    Place(
      id: '2',
      name: 'Restaurant Le Bosphore Gourmand',
      type: 'restaurant',
      address: '28 Rue des Délices, Quartier Historique',
      latitude: 41.0122,
      longitude: 28.9760,
      distance: 0.3,
      rating: 4.9,
      reviewsCount: 320,
      phoneNumber: '+216 71 890 123',
      openingHours: '11:30 - 23:00',
      description: 'Spécialités locales et méditerranéennes, terrasse chaleureuse et plats végétariens.',
      isOpen: true,
    ),
    Place(
      id: '3',
      name: 'Pharmacie Centrale 24/7',
      type: 'pharmacie',
      address: '5 Place Centrale, face au métro',
      latitude: 41.0095,
      longitude: 28.9720,
      distance: 0.2,
      rating: 4.6,
      reviewsCount: 88,
      phoneNumber: '+216 71 345 678',
      openingHours: 'Ouvert 24h/24 (Garde de nuit)',
      description: 'Pharmacie de garde, médicaments d\'urgence, matériel de premiers secours et tests rapides.',
      isOpen: true,
    ),
    Place(
      id: '4',
      name: 'Hôpital Régional d\'Urgence',
      type: 'hopital',
      address: '80 Boulevard de la Santé',
      latitude: 41.0150,
      longitude: 28.9650,
      distance: 1.8,
      rating: 4.3,
      reviewsCount: 215,
      phoneNumber: '+216 71 999 112',
      openingHours: 'Urgences 24h/24',
      description: 'Service d\'urgences médicales générales, chirurgie, service d\'ambulance et radiologie.',
      isOpen: true,
    ),
    Place(
      id: '5',
      name: 'Commissariat Central de Police',
      type: 'commissariat',
      address: '12 Rue de la Sécurité Publique',
      latitude: 41.0050,
      longitude: 28.9800,
      distance: 1.1,
      rating: 4.0,
      reviewsCount: 45,
      phoneNumber: '+216 71 197 000',
      openingHours: '24h / 24',
      description: 'Poste de police principal. Déclaration de vol, assistance aux voyageurs et objets perdus.',
      isOpen: true,
    ),
    Place(
      id: '6',
      name: 'Grande Mosquée & Musée Historique',
      type: 'site_touristique',
      address: 'Place du Patrimoine, Vieille Ville',
      latitude: 41.0055,
      longitude: 28.9768,
      distance: 0.9,
      rating: 5.0,
      reviewsCount: 950,
      phoneNumber: '+216 71 444 555',
      openingHours: '08:30 - 18:00',
      description: 'Chef-d\'œuvre architectural incontournable avec visites guidées multilingues.',
      isOpen: true,
    ),
    Place(
      id: '7',
      name: 'Boutique & Marché Artisanal SafeSouk',
      type: 'commerce',
      address: '33 Allée des Artisans',
      latitude: 41.0070,
      longitude: 28.9740,
      distance: 0.5,
      rating: 4.4,
      reviewsCount: 160,
      phoneNumber: '+216 71 678 901',
      openingHours: '09:00 - 20:00',
      description: 'Souvenirs, artisanat traditionnel, épices, cuir et produits du terroir certifiés.',
      isOpen: true,
    ),
    Place(
      id: '8',
      name: 'Hôtel Belle Époque',
      type: 'hotel',
      address: '7 Boulevard Maritime',
      latitude: 41.0110,
      longitude: 28.9850,
      distance: 1.4,
      rating: 4.2,
      reviewsCount: 98,
      phoneNumber: '+216 71 333 222',
      openingHours: 'Réception 06:00 - 00:00',
      description: 'Charmant établissement proche des transports et des berges, ambiance calme et conviviale.',
      isOpen: true,
    ),
    Place(
      id: '9',
      name: 'Café & Bistro L\'Escale',
      type: 'restaurant',
      address: '18 Rue Traversière',
      latitude: 41.0065,
      longitude: 28.9795,
      distance: 0.4,
      rating: 4.7,
      reviewsCount: 185,
      phoneNumber: '+216 71 777 888',
      openingHours: '07:30 - 22:30',
      description: 'Café de spécialité, brunchs, sandwiches gourmets et connexion Wi-Fi haut débit pour voyageurs.',
      isOpen: true,
    ),
  ];

  /// Récupération des lieux:
  /// 1. Tente d'appeler l'API Spring Boot: GET /api/places?type=...&query=...&lat=...&lng=...
  /// 2. Si le backend répond (code 200), on parse les données du backend.
  /// 3. Si le backend est éteint (ou en erreur réseau), on bascule automatiquement
  ///    sur les Mock Data pour que l'application reste 100% fonctionnelle !
  Future<List<Place>> searchPlaces({
    String? query,
    String? categoryType,
    double? latitude,
    double? longitude,
  }) async {
    if (forceMock) {
      isConnectedToBackend = false;
      return _filterMockPlaces(query: query, categoryType: categoryType);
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

      final uri = Uri.parse(baseUrl).replace(queryParameters: queryParams.isNotEmpty ? queryParams : null);

      final response = await http.get(uri).timeout(const Duration(seconds: 3));

      if (response.statusCode == 200) {
        final List<dynamic> data = json.decode(utf8.decode(response.bodyBytes));
        isConnectedToBackend = true;
        return data.map((json) => Place.fromJson(json)).toList();
      } else {
        debugPrint('Spring Boot a renvoyé code ${response.statusCode}, utilisation du Mock');
        isConnectedToBackend = false;
        return _filterMockPlaces(query: query, categoryType: categoryType);
      }
    } catch (e) {
      // Backend non démarré ou hors ligne
      debugPrint('Spring Boot inaccessible ($e) -> Bascule automatique sur les Mock Data');
      isConnectedToBackend = false;
      return _filterMockPlaces(query: query, categoryType: categoryType);
    }
  }

  // Filtrage local en mémoire pour le mode Mock
  List<Place> _filterMockPlaces({String? query, String? categoryType}) {
    return _mockPlaces.where((place) {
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
  }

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

  /// Ajouter un nouvel avis et l'enregistrer dans SQLite (safetrip.db) via Spring Boot
  Future<Review?> addReview(Review review) async {
    try {
      final uri = Uri.parse('$baseUrl/${review.placeId}/reviews');
      final response = await http.post(
        uri,
        headers: {'Content-Type': 'application/json; charset=utf-8'},
        body: json.encode({
          'placeId': int.tryParse(review.placeId) ?? review.placeId,
          'authorName': review.authorName,
          'rating': review.rating,
          'safetyLevel': review.safetyLevel,
          'visitDate': review.visitDate.toIso8601String(),
          'comment': review.comment,
          'recommends': review.recommends,
        }),
      ).timeout(const Duration(seconds: 5));

      if (response.statusCode == 200 || response.statusCode == 201) {
        final data = json.decode(utf8.decode(response.bodyBytes));
        debugPrint('Avis enregistré dans Spring Boot avec succès ! ID: ${data['id']}');
        return Review.fromJson(data);
      } else {
        debugPrint('Erreur Spring Boot HTTP ${response.statusCode}: ${response.body}');
      }
    } catch (e) {
      debugPrint('Erreur lors de l\'envoi de l\'avis à Spring Boot: $e');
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

      final response = await http.post(
        uri,
        headers: {'Content-Type': 'application/json; charset=utf-8'},
        body: json.encode(body),
      ).timeout(const Duration(seconds: 5));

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

      final response = await http.put(
        uri,
        headers: {'Content-Type': 'application/json; charset=utf-8'},
        body: json.encode(body),
      ).timeout(const Duration(seconds: 5));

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

