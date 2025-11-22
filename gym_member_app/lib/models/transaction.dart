class Transaction {
  final int id;
  final int? membershipId;
  final int? memberId;
  final double amount;
  final String paymentMethod;
  final String transactionId;
  final String status;
  final String description;
  final String type;
  final Map<String, dynamic>? meta;
  final String? createdAt;
  final String? updatedAt;

  Transaction({
    required this.id,
    this.membershipId,
    this.memberId,
    required this.amount,
    required this.paymentMethod,
    required this.transactionId,
    required this.status,
    required this.description,
    required this.type,
    this.meta,
    this.createdAt,
    this.updatedAt,
  });

  factory Transaction.fromJson(Map<String, dynamic> json) {
    return Transaction(
      id: json['id'] ?? 0,
      membershipId: json['membership_id'],
      memberId: json['member_id'],
      amount: double.tryParse(json['amount'].toString()) ?? 0.0,
      paymentMethod: json['payment_method'] ?? 'cash',
      transactionId: json['transaction_id'] ?? '',
      status: json['status'] ?? 'PENDING',
      description: json['description'] ?? '',
      type: json['type'] ?? 'PAYMENT',
      meta: json['meta'] != null ? Map<String, dynamic>.from(json['meta']) : null,
      createdAt: json['created_at'],
      updatedAt: json['updated_at'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'membership_id': membershipId,
      'member_id': memberId,
      'amount': amount,
      'payment_method': paymentMethod,
      'transaction_id': transactionId,
      'status': status,
      'description': description,
      'type': type,
      'meta': meta,
      'created_at': createdAt,
      'updated_at': updatedAt,
    };
  }
}