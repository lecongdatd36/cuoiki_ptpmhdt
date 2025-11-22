import 'package:http/http.dart' as http;
import 'dart:convert';

class PlanService {
  static const String baseUrl = 'http://192.168.1.8:3000/api';

  // Lấy tất cả gói tập
  static Future<List<Map<String, dynamic>>> getAllPlans(String token) async {
    try {
      if (token.isEmpty) {
        return [];
      }
      
      final response = await http.get(
        Uri.parse('$baseUrl/plans'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        // API trả về array trực tiếp, không có wrapper object
        if (data is List) {
          return List<Map<String, dynamic>>.from(data);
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
}