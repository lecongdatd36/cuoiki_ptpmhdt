import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/workout_schedule.dart';

class WorkoutScheduleService {
  static const String baseUrl = 'http://192.168.1.8:3000/api/workout-schedules';

  static Future<List<WorkoutSchedule>> getMemberSchedules(
    int memberId,
    String token, {
    String? dateFrom,
    String? dateTo,
    String? status,
  }) async {
    try {
      final uri = Uri.parse(baseUrl).replace(queryParameters: {
        if (dateFrom != null) 'date_from': dateFrom,
        if (dateTo != null) 'date_to': dateTo,
        if (status != null) 'status': status,
      });

      final response = await http.get(
        uri,
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true && data['data'] != null) {
          final schedules = (data['data'] as List)
              .map((schedule) => WorkoutSchedule.fromJson(schedule))
              .toList();
          return schedules;
        } else {
          throw Exception(data['message'] ?? 'Lỗi khi lấy danh sách lịch tập');
        }
      } else {
        throw Exception('Lỗi server: ${response.statusCode}');
      }
    } catch (e) {
      return [];
    }
  }

  static Future<WorkoutSchedule?> createSchedule({
    required int memberId,
    required String token,
    required String workoutDate,
    required String startTime,
    required String endTime,
    required String workoutType,
    int? trainerId,
    String? notes,
  }) async {
    try {
      final response = await http.post(
        Uri.parse(baseUrl),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
        body: json.encode({
          'member_id': memberId,
          'workout_date': workoutDate,
          'start_time': startTime,
          'end_time': endTime,
          'workout_type': workoutType,
          'trainer_id': trainerId,
          'notes': notes,
        }),
      );

      if (response.statusCode == 200 || response.statusCode == 201) {
        final data = json.decode(response.body);
        if (data['success'] == true && data['data'] != null) {
          return WorkoutSchedule.fromJson(data['data']);
        } else {
          throw Exception(data['message'] ?? 'Lỗi khi tạo lịch tập');
        }
      } else {
        throw Exception('Lỗi server: ${response.statusCode}');
      }
    } catch (e) {
      return null;
    }
  }

  static Future<bool> cancelSchedule({
    required int scheduleId,
    required String token,
  }) async {
    try {
      final response = await http.patch(
        Uri.parse('$baseUrl/$scheduleId/cancel'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        return data['success'] == true;
      } else {
        return false;
      }
    } catch (e) {
      return false;
    }
  }

  static Future<List<Map<String, dynamic>>> getAvailableSlots({
    required String date,
    String? token,
    int? trainerId,
  }) async {
    try {
      final uri = Uri.parse('$baseUrl/available-slots').replace(queryParameters: {
        'date': date,
        if (trainerId != null) 'trainer_id': trainerId.toString(),
      });

      final response = await http.get(
        uri,
        headers: {
          if (token != null) 'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true && data['data'] != null) {
          final slots = (data['data']['available_slots'] as List)
              .map((slot) => {
                'start_time': slot['start_time'],
                'end_time': slot['end_time'],
                'available': slot['available'],
              })
              .toList();
          return slots;
        } else {
          throw Exception(data['message'] ?? 'Lỗi khi lấy khung giờ trống');
        }
      } else {
        throw Exception('Lỗi server: ${response.statusCode}');
      }
    } catch (e) {
      return [];
    }
  }
}