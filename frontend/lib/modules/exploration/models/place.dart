class Place {
  final String id;
  final String name;
  final String type; // hotel, restaurant, pharmacie, hopital, commissariat, site_touristique, commerce
  final String address;
  final double latitude;
  final double longitude;
  final double distance; // en km par rapport à la position actuelle
  final double rating;
  final int reviewsCount;
  final String? phoneNumber;
  final String? openingHours;
  final String? description;
  final String? imageUrl;
  final bool isOpen;

  Place({
    required this.id,
    required this.name,
    required this.type,
    required this.address,
    required this.latitude,
    required this.longitude,
    required this.distance,
    required this.rating,
    this.reviewsCount = 0,
    this.phoneNumber,
    this.openingHours,
    this.description,
    this.imageUrl,
    this.isOpen = true,
  });

  // Pour parser le JSON renvoyé par le backend Spring Boot
  factory Place.fromJson(Map<String, dynamic> json) {
    return Place(
      id: json['id']?.toString() ?? '',
      name: json['name'] ?? '',
      type: json['type'] ?? '',
      address: json['address'] ?? '',
      latitude: (json['latitude'] as num?)?.toDouble() ?? 0.0,
      longitude: (json['longitude'] as num?)?.toDouble() ?? 0.0,
      distance: (json['distance'] as num?)?.toDouble() ?? 0.0,
      rating: (json['rating'] as num?)?.toDouble() ?? 0.0,
      reviewsCount: (json['reviewsCount'] as num?)?.toInt() ?? 0,
      phoneNumber: json['phoneNumber'] ?? json['phone'],
      openingHours: json['openingHours'],
      description: json['description'],
      imageUrl: json['imageUrl'],
      isOpen: json['isOpen'] ?? true,
    );
  }

  // Pour envoyer vers le backend si besoin
  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'type': type,
      'address': address,
      'latitude': latitude,
      'longitude': longitude,
      'distance': distance,
      'rating': rating,
      'reviewsCount': reviewsCount,
      'phoneNumber': phoneNumber,
      'openingHours': openingHours,
      'description': description,
      'imageUrl': imageUrl,
      'isOpen': isOpen,
    };
  }
}
