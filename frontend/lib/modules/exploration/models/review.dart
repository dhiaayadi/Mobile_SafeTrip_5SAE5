class Review {
  final String id;
  final String placeId;
  final String authorName;
  final double rating;
  final String safetyLevel; // 'tres_sur', 'modere', 'vigilance_nuit'
  final DateTime visitDate;
  final String comment;
  final bool recommends;
  final DateTime createdAt;

  Review({
    required this.id,
    required this.placeId,
    required this.authorName,
    required this.rating,
    required this.safetyLevel,
    required this.visitDate,
    required this.comment,
    required this.recommends,
    required this.createdAt,
  });

  factory Review.fromJson(Map<String, dynamic> json) {
    return Review(
      id: json['id']?.toString() ?? '',
      placeId: json['placeId']?.toString() ?? '',
      authorName: json['authorName'] ?? 'Voyageur anonyme',
      rating: (json['rating'] as num?)?.toDouble() ?? 5.0,
      safetyLevel: json['safetyLevel'] ?? 'tres_sur',
      visitDate: json['visitDate'] != null
          ? DateTime.parse(json['visitDate'])
          : DateTime.now(),
      comment: json['comment'] ?? '',
      recommends: json['recommends'] ?? true,
      createdAt: json['createdAt'] != null
          ? DateTime.parse(json['createdAt'])
          : DateTime.now(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'placeId': placeId,
      'authorName': authorName,
      'rating': rating,
      'safetyLevel': safetyLevel,
      'visitDate': visitDate.toIso8601String(),
      'comment': comment,
      'recommends': recommends,
      'createdAt': createdAt.toIso8601String(),
    };
  }
}
