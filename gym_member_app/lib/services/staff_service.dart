import 'package:http/http.dart' as http;
import 'dart:convert';

class StaffService {
  static const String baseUrl = 'http://192.168.1.8:3000/api';

  // Lấy danh sách nhân viên (huấn luyện viên)
  static Future<List<Map<String, dynamic>>> getStaff(String token) async {
    try {
      if (token.isEmpty) {
        return [];
      }

      final response = await http.get(
        Uri.parse('$baseUrl/staff'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        // API trả về array trực tiếp hoặc có wrapper object
        if (data is List) {
          return List<Map<String, dynamic>>.from(data);
        } else if (data['data'] is List) {
          return List<Map<String, dynamic>>.from(data['data']);
        } else {
          return [];
        }
      } else if (response.statusCode == 401) {
        return [];
      } else {
        return [];
      }
    } catch (e) {
      return [];
    }
  }

  // Lấy danh sách huấn luyện viên (chỉ active STAFF)
  static Future<List<Map<String, dynamic>>> getTrainers(String token) async {
    try {
      if (token.isEmpty) {
        return [];
      }
      
      final response = await http.get(
        Uri.parse('$baseUrl/staff/trainers/public'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
      );

      if (response.statusCode == 200) {
        try {
          final data = jsonDecode(response.body);
          // API trả về array trực tiếp hoặc có wrapper object
          if (data is List) {
            return List<Map<String, dynamic>>.from(data);
          } else if (data != null && data['data'] is List) {
            return List<Map<String, dynamic>>.from(data['data']);
          } else {
            return [];
          }
        } catch (parseError) {
          return [];
        }
      } else if (response.statusCode == 401) {
        return [];
      } else {
        return [];
      }
    } catch (e) {
      return [];
    }
  }
}
