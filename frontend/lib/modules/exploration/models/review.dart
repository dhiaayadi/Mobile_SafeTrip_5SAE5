class Review {
  final String id;
  final String placeId;
  final String? userId;
  final String authorName;
  final double rating;
  final String safetyLevel; // 'tres_sur', 'modere', 'vigilance_nuit'
  final DateTime visitDate;
  final String comment;
  final bool recommends;
  final DateTime createdAt;
  final bool isVerified;

  Review({
    required this.id,
    required this.placeId,
    this.userId,
    required this.authorName,
    required this.rating,
    required this.safetyLevel,
    required this.visitDate,
    required this.comment,
    required this.recommends,
    required this.createdAt,
    this.isVerified = false,
  });

  factory Review.fromJson(Map<String, dynamic> json) {
    return Review(
      id: json['id']?.toString() ?? '',
      placeId: json['placeId']?.toString() ?? '',
      userId: json['userId']?.toString() ?? json['user_id']?.toString(),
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
      isVerified: json['isVerified'] == true || json['is_verified'] == true,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'placeId': placeId,
      if (userId != null) 'userId': userId,
      'authorName': authorName,
      'rating': rating,
      'safetyLevel': safetyLevel,
      'visitDate': visitDate.toIso8601String(),
      'comment': comment,
      'recommends': recommends,
      'createdAt': createdAt.toIso8601String(),
      'isVerified': isVerified,
    };
  }
}
