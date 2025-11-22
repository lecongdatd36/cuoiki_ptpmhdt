class WorkoutSchedule {
  final int id;
  final int memberId;
  final String workoutDate;
  final String startTime;
  final String endTime;
  final String workoutType;
  final int? trainerId;
  final String? trainerName;
  final String? trainerPhone;
  final String? notes;
  final String status;
  final String? memberName;
  final String? memberPhone;
  final String? createdAt;
  final String? updatedAt;

  WorkoutSchedule({
    required this.id,
    required this.memberId,
    required this.workoutDate,
    required this.startTime,
    required this.endTime,
    required this.workoutType,
    this.trainerId,
    this.trainerName,
    this.trainerPhone,
    this.notes,
    required this.status,
    this.memberName,
    this.memberPhone,
    this.createdAt,
    this.updatedAt,
  });

  factory WorkoutSchedule.fromJson(Map<String, dynamic> json) {
    return WorkoutSchedule(
      id: json['id'] ?? 0,
      memberId: json['member_id'] ?? 0,
      workoutDate: json['workout_date'] ?? '',
      startTime: json['start_time'] ?? '',
      endTime: json['end_time'] ?? '',
      workoutType: json['workout_type'] ?? '',
      trainerId: json['trainer_id'],
      trainerName: json['trainer_name'],
      trainerPhone: json['trainer_phone'],
      notes: json['notes'],
      status: json['status'] ?? 'scheduled',
      memberName: json['member_name'],
      memberPhone: json['member_phone'],
      createdAt: json['created_at'],
      updatedAt: json['updated_at'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'member_id': memberId,
      'workout_date': workoutDate,
      'start_time': startTime,
      'end_time': endTime,
      'workout_type': workoutType,
      'trainer_id': trainerId,
      'trainer_name': trainerName,
      'trainer_phone': trainerPhone,
      'notes': notes,
      'status': status,
      'member_name': memberName,
      'member_phone': memberPhone,
      'created_at': createdAt,
      'updated_at': updatedAt,
    };
  }
}
