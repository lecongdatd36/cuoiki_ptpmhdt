class CheckIn {
  final int id;
  final int memberId;
  final DateTime checkInDate;
  final String checkInTime;
  final String? checkOutTime;
  final String? qrCode;
  final String? notes;
  final String status;

  CheckIn({
    required this.id,
    required this.memberId,
    required this.checkInDate,
    required this.checkInTime,
    this.checkOutTime,
    this.qrCode,
    this.notes,
    required this.status,
  });

  factory CheckIn.fromJson(Map<String, dynamic> json) {
    return CheckIn(
      id: json['id'] ?? 0,
      memberId: json['member_id'] ?? 0,
      checkInDate: DateTime.parse(json['check_in_date'] ?? DateTime.now().toIso8601String()),
      checkInTime: json['check_in_time'] ?? '',
      checkOutTime: json['check_out_time'],
      qrCode: json['qr_code'],
      notes: json['notes'],
      status: json['status'] ?? 'checked_in',
    );
  }

  bool get isCheckedOut => checkOutTime != null;
}