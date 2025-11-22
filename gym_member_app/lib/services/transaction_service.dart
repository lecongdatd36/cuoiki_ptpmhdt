import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/transaction.dart';

class TransactionService {
  static const String baseUrl = 'http://192.168.1.8:3000/api/memberships';

  static Future<List<Transaction>> getMemberTransactions(
    int memberId,
    String token,
  ) async {
    try {
      // First, get the member's active membership
      final membershipResponse = await http.get(
        Uri.parse('http://192.168.1.8:3000/api/memberships/member/$memberId'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      );

      if (membershipResponse.statusCode == 200) {
        final membershipData = json.decode(membershipResponse.body);
        if (membershipData['success'] == true && membershipData['data'] != null) {
          final memberships = membershipData['data'] as List;
          
          if (memberships.isEmpty) {
            return [];
          }

          // Get transactions for each membership
          List<Transaction> allTransactions = [];
          for (final membership in memberships) {
            final membershipId = membership['id'];
            if (membershipId != null) {
              final transactions = await _getMembershipTransactions(membershipId, token);
              allTransactions.addAll(transactions);
            }
          }

          // Sort by created_at descending
          allTransactions.sort((a, b) {
            final dateA = DateTime.tryParse(a.createdAt ?? '');
            final dateB = DateTime.tryParse(b.createdAt ?? '');
            if (dateA == null || dateB == null) return 0;
            return dateB.compareTo(dateA);
          });

          return allTransactions;
        } else {
          throw Exception(membershipData['message'] ?? 'Lỗi khi lấy thông tin gói tập');
        }
      } else {
        throw Exception('Lỗi server: ${membershipResponse.statusCode}');
      }
    } catch (e) {
      return [];
    }
  }

  static Future<List<Transaction>> _getMembershipTransactions(
    int membershipId,
    String token,
  ) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/$membershipId/transactions'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true && data['data'] != null) {
          final transactions = (data['data'] as List)
              .map((transaction) => Transaction.fromJson(transaction))
              .toList();
          return transactions;
        } else {
          throw Exception(data['message'] ?? 'Lỗi khi lấy danh sách giao dịch');
        }
      } else {
        throw Exception('Lỗi server: ${response.statusCode}');
      }
    } catch (e) {
      return [];
    }
  }
}