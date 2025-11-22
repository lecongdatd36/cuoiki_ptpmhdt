import 'package:http/http.dart' as http;
import 'dart:convert';

class MembershipService {
  static const String baseUrl = 'http://192.168.1.8:3000/api';

  // Lấy thông tin membership của member (lấy cái mới nhất hoặc đang active)
  static Future<Map<String, dynamic>?> getMemberMembership(
    int memberId,
    String token,
  ) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/memberships/member/$memberId'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        
        // API trả về array, lấy membership đầu tiên (mới nhất) hoặc đang active
        if (data is List && data.isNotEmpty) {
          // Tìm membership active hoặc lấy cái mới nhất
          final activeMembership = data.firstWhere(
            (m) => m['status'] == 'active',
            orElse: () => data.first,
          );
          return activeMembership;
        }
        return null;
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  // Mua membership mới
  static Future<bool> buyMembership({
    required int memberId,
    required int planId,
    required String startDate,
    required String token,
    String paymentMethod = 'cash',
  }) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/memberships/buy'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({
          'plan_id': planId,
          'payment_method': paymentMethod,
        }),
      );
      
      return response.statusCode == 200;
    } catch (e) {
      return false;
    }
  }

  // Gia hạn membership
  static Future<bool> renewMembership({
    required int membershipId,
    required String token,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/memberships/$membershipId/renew'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
      );

      return response.statusCode == 200;
    } catch (e) {
      return false;
    }
  }

  // Nâng cấp membership
  static Future<bool> upgradeMembership({
    required int membershipId,
    required int newPlanId,
    required String token,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/memberships/$membershipId/upgrade'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({'new_plan_id': newPlanId}),
      );

      return response.statusCode == 200;
    } catch (e) {
      return false;
    }
  }
}
