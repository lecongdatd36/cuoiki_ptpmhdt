import 'package:http/http.dart' as http;
import 'dart:convert';
import '../models/check_in.dart';

class CheckInService {
  static const String baseUrl = 'http://192.168.1.8:3000/api';

  // Lấy lịch sử check-in của member
  static Future<List<CheckIn>> getMemberCheckIns(int memberId, String token) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/check-ins/member/$memberId'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        
        if (data is List) {
          return data.map((json) => CheckIn.fromJson(json)).toList();
        }
      }
      return [];
    } catch (e) {
      return [];
    }
  }

  // Tạo QR code cho check-in
  static Future<String?> generateQRCode(int memberId, String token) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/check-ins/generate-qr'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({}),
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return data['qr_code'];
      }
      return null;
    } catch (e) {
      return null;
    }
  }
}