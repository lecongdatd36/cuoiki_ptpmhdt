import 'package:flutter/material.dart';

class PersonalStatsWidget extends StatelessWidget {
  final Map<String, dynamic>? membership;

  const PersonalStatsWidget({super.key, this.membership});

  // Helper function to get color shades for any Color
  Color _getColorShade(Color color, int shade) {
    // Create a simple shade by adjusting opacity/brightness
    if (shade == 50) {
      return color.withValues(alpha: 0.1);
    } else if (shade == 200) {
      return color.withValues(alpha: 0.3);
    } else if (shade == 700) {
      return color.withValues(alpha: 0.8);
    } else if (shade == 800) {
      return color.withValues(alpha: 0.9);
    }
    return color;
  }

  String _formatDate(String dateStr) {
    try {
      final date = DateTime.parse(dateStr);
      return '${date.day.toString().padLeft(2, '0')}/${date.month.toString().padLeft(2, '0')}/${date.year}';
    } catch (e) {
      return dateStr;
    }
  }

  int _calculateRemainingDays(String endDateStr) {
    try {
      final endDate = DateTime.parse(endDateStr);
      final now = DateTime.now();
      return endDate.difference(now).inDays;
    } catch (e) {
      return 0;
    }
  }

  @override
  Widget build(BuildContext context) {
    if (membership == null) {
      return Card(
        elevation: 2,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
        ),
        child: const Padding(
          padding: EdgeInsets.all(16.0),
          child: Center(
            child: Text('Chưa có gói tập'),
          ),
        ),
      );
    }

    final remainingDays = _calculateRemainingDays(membership!['end_date'] ?? '');
    final remainingSessions = membership!['remaining_sessions'];
    final isSessionPackage = remainingSessions != null;

    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(
                  Icons.analytics,
                  color: Colors.blue.shade800,
                  size: 24,
                ),
                const SizedBox(width: 8),
                Text(
                  'Thống kê gói tập',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                    color: Colors.blue.shade800,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            Row(
              children: [
                Expanded(
                  child: _buildStatCard(
                    icon: Icons.calendar_today,
                    title: 'Ngày còn lại',
                    value: '$remainingDays ngày',
                    color: Colors.blue,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _buildStatCard(
                    icon: isSessionPackage ? Icons.fitness_center : Icons.all_inclusive,
                    title: isSessionPackage ? 'Buổi còn lại' : 'Gói tháng',
                    value: isSessionPackage ? '$remainingSessions buổi' : 'Không giới hạn',
                    color: isSessionPackage ? Colors.orange : Colors.green,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: remainingDays <= 7 ? Colors.red.shade50 : Colors.green.shade50,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                  color: remainingDays <= 7 ? Colors.red.shade300 : Colors.green.shade300,
                  width: 1,
                ),
              ),
              child: Row(
                children: [
                  Icon(
                    remainingDays <= 7 ? Icons.warning_amber : Icons.check_circle,
                    color: remainingDays <= 7 ? Colors.red : Colors.green,
                    size: 20,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      remainingDays <= 7
                          ? 'Gói tập sắp hết hạn! Còn $remainingDays ngày.'
                          : 'Gói tập còn $remainingDays ngày.',
                      style: TextStyle(
                        color: remainingDays <= 7 ? Colors.red.shade700 : Colors.green.shade700,
                        fontWeight: FontWeight.w500,
                        fontSize: 14,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            if (membership!['start_date'] != null) ...[
              const SizedBox(height: 8),
              Text(
                'Ngày bắt đầu: ${_formatDate(membership!['start_date'])}',
                style: TextStyle(
                  fontSize: 12,
                  color: Colors.grey.shade600,
                ),
              ),
            ],
            if (membership!['end_date'] != null) ...[
              Text(
                'Ngày kết thúc: ${_formatDate(membership!['end_date'])}',
                style: TextStyle(
                  fontSize: 12,
                  color: Colors.grey.shade600,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildStatCard({
    required IconData icon,
    required String title,
    required String value,
    required Color color,
  }) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: _getColorShade(color, 50),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: _getColorShade(color, 200),
          width: 1,
        ),
      ),
      child: Column(
        children: [
          Icon(
            icon,
            color: color,
            size: 24,
          ),
          const SizedBox(height: 4),
          Text(
            title,
            style: TextStyle(
              fontSize: 12,
              color: _getColorShade(color, 700),
              fontWeight: FontWeight.w500,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            value,
            style: TextStyle(
              fontSize: 16,
              color: _getColorShade(color, 800),
              fontWeight: FontWeight.bold,
            ),
          ),
        ],
      ),
    );
  }
}