class Membership {
  final int id;
  final int memberId;
  final int planId;
  final String planName;
  final DateTime startDate;
  final DateTime endDate;
  final int? remainingSessions;
  final String paymentMethod;
  final String status;
  final double? planPrice;

  Membership({
    required this.id,
    required this.memberId,
    required this.planId,
    required this.planName,
    required this.startDate,
    required this.endDate,
    this.remainingSessions,
    required this.paymentMethod,
    required this.status,
    this.planPrice,
  });

  factory Membership.fromJson(Map<String, dynamic> json) {
    return Membership(
      id: json['id'] ?? 0,
      memberId: json['member_id'] ?? 0,
      planId: json['plan_id'] ?? 0,
      planName: json['plan_name'] ?? '',
      startDate: DateTime.parse(json['start_date'] ?? DateTime.now().toIso8601String()),
      endDate: DateTime.parse(json['end_date'] ?? DateTime.now().toIso8601String()),
      remainingSessions: json['remaining_sessions'],
      paymentMethod: json['payment_method'] ?? 'cash',
      status: json['status'] ?? 'active',
      planPrice: json['plan_price']?.toDouble(),
    );
  }

  bool get isActive {
    final now = DateTime.now();
    return now.isAfter(startDate) && now.isBefore(endDate) && 
           (remainingSessions == null || remainingSessions! > 0);
  }

  int get daysRemaining {
    final now = DateTime.now();
    if (now.isAfter(endDate)) return 0;
    return endDate.difference(now).inDays;
  }
}