import 'package:flutter/material.dart';
import '../models/user.dart';
import '../services/membership_service.dart';
import '../services/plan_service.dart';

class MembershipScreen extends StatefulWidget {
  final User user;
  const MembershipScreen({super.key, required this.user});

  @override
  State<MembershipScreen> createState() => _MembershipScreenState();
}

class _MembershipScreenState extends State<MembershipScreen> {
  Map<String, dynamic>? _membership;
  List<Map<String, dynamic>> _plans = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    await _loadMembership();
    await _loadPlans();
  }

  Future<void> _loadPlans() async {
    try {
      final plans = await PlanService.getAllPlans(widget.user.token ?? '');
      if (mounted) {
        setState(() {
          _plans = plans;
        });
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Lỗi load gói tập: ${e.toString()}'),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }

  Future<void> _loadMembership() async {
    try {
      // Load membership từ API
      final membershipData = await MembershipService.getMemberMembership(
        widget.user.id,
        widget.user.token ?? '',
      );
      
      if (mounted) {
        setState(() {
          _membership = membershipData;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _isLoading = false;
        });
      }
    }
  }

  Future<void> _handleBuyPlan(Map<String, dynamic> plan) async {
    try {
      // Hiển thị loading
      showDialog(
        context: context,
        barrierDismissible: false,
        builder: (BuildContext context) {
          return const Center(
            child: CircularProgressIndicator(),
          );
        },
      );

      // Gọi API mua membership
      final success = await MembershipService.buyMembership(
        memberId: widget.user.id,
        planId: plan['id'],
        startDate: DateTime.now().toIso8601String().split('T')[0], // Ngày hôm nay
        token: widget.user.token ?? '',
        paymentMethod: 'CASH', // Mặc định thanh toán tiền mặt
      );

      // Đóng loading
      if (mounted) {
        Navigator.pop(context); // Đóng dialog loading
      }

      if (mounted) {
        if (success) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text('Mua gói ${plan['name']} thành công!'),
              backgroundColor: Colors.green,
            ),
          );
          // Reload lại membership
          await _loadMembership();
        } else {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Mua gói thất bại. Vui lòng thử lại.'),
              backgroundColor: Colors.red,
            ),
          );
        }
      }
    } catch (e) {
      // Đóng loading nếu có lỗi
      if (mounted) {
        Navigator.pop(context);
      }
      
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Lỗi: ${e.toString()}'),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }

  void _buyPlan(Map<String, dynamic> plan) {
    showDialog(
      context: context,
      builder: (BuildContext context) {
        return AlertDialog(
          title: Text('Mua gói ${plan['name']}'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Giá: ${(double.tryParse(plan['price'].toString()) ?? 0).toStringAsFixed(0)} VND'),
              const SizedBox(height: 8),
              Text('Thời hạn: ${plan['duration_days']} ngày'),
              if (plan['sessions_limit'] != null) ...[
                const SizedBox(height: 8),
                Text('Số buổi: ${plan['sessions_limit']}'),
              ],
              const SizedBox(height: 16),
              Text(
                plan['description'] ?? 'Không có mô tả',
                style: Theme.of(context).textTheme.bodyMedium,
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Hủy'),
            ),
            ElevatedButton(
              onPressed: () async {
                Navigator.pop(context);
                await _handleBuyPlan(plan);
              },
              child: const Text('Xác nhận'),
            ),
          ],
        );
      },
    );
  }

  void _renewMembership() {
    // TODO: Implement renew functionality
  }

  void _upgradeMembership() {
    // TODO: Implement upgrade functionality
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return Scaffold(
        appBar: AppBar(
          title: const Text('Membership'),
          backgroundColor: Colors.blue.shade800,
        ),
        body: const Center(
          child: CircularProgressIndicator(),
        ),
      );
    }

    // Nếu không có membership, hiển thị màn hình mua gói
    if (_membership == null) {
      return _buildNoMembershipScreen();
    }

    // Kiểm tra trạng thái và ngày hết hạn
    final membershipStatus = _membership!['status']?.toString().toLowerCase();
    final endDate = _membership!['end_date'] != null ? DateTime.tryParse(_membership!['end_date']) : null;
    final isExpired = endDate != null && endDate.isBefore(DateTime.now());
    
    // Kiểm tra số buổi còn lại
    final remainingSessions = _membership!['remaining_sessions'];
    final hasRemainingSessions = remainingSessions == null || remainingSessions > 0;
    
    final isActive = (membershipStatus == 'active' || membershipStatus == 'completed') && !isExpired && hasRemainingSessions;
    final daysRemaining = isActive && _membership!['end_date'] != null ? 
      DateTime.parse(_membership!['end_date']).difference(DateTime.now()).inDays : 0;

    return Scaffold(
      body: Column(
        children: [
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [
                  Colors.blue.shade800,
                  Colors.blue.shade600,
                ],
              ),
              borderRadius: const BorderRadius.only(
                bottomLeft: Radius.circular(24),
                bottomRight: Radius.circular(24),
              ),
            ),
            child: Column(
              children: [
                const Icon(
                  Icons.card_membership,
                  size: 64,
                  color: Colors.white,
                ),
                const SizedBox(height: 16),
                Text(
                  _membership!['plan_name'] ?? 'Không có gói',
                  style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                        color: Colors.white,
                        fontWeight: FontWeight.bold,
                      ),
                ),
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                  decoration: BoxDecoration(
                    color: isActive 
                      ? Colors.green.withValues(alpha: 0.2) 
                      : (!hasRemainingSessions && membershipStatus == 'active')
                        ? Colors.red.withValues(alpha: 0.2)
                        : Colors.orange.withValues(alpha: 0.2),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(
                    isActive 
                      ? 'Đang hoạt động' 
                      : (!hasRemainingSessions && membershipStatus == 'active')
                        ? 'Hết buổi tập'
                        : 'Không hoạt động',
                    style: TextStyle(
                      color: isActive 
                        ? Colors.green.shade700 
                        : (!hasRemainingSessions && membershipStatus == 'active')
                          ? Colors.red.shade700
                          : Colors.orange.shade700,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                if (isActive) ...[
                  Text(
                    '$daysRemaining ngày còn lại',
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                          color: Colors.white,
                          fontWeight: FontWeight.bold,
                        ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Hết hạn: ${_membership!['end_date']}',
                    style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                          color: Colors.white.withValues(alpha: 0.8),
                        ),
                  ),
                ] else ...[
                  // Hiển thị thông báo khi không còn active
                  if (!hasRemainingSessions && membershipStatus == 'active') ...[
                    Text(
                      'Gói tập đã hết buổi',
                      style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                            color: Colors.orange,
                            fontWeight: FontWeight.bold,
                          ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'Vui lòng mua gói mới để tiếp tục tập luyện',
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                            color: Colors.white.withValues(alpha: 0.8),
                          ),
                    ),
                  ] else if (isExpired && membershipStatus == 'active') ...[
                    Text(
                      'Gói tập đã hết hạn',
                      style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                            color: Colors.orange,
                            fontWeight: FontWeight.bold,
                          ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'Vui lòng mua gói mới để tiếp tục tập luyện',
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                            color: Colors.white.withValues(alpha: 0.8),
                          ),
                    ),
                  ],
                ],
              ],
            ),
          ),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Thông tin gói tập',
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                          fontWeight: FontWeight.bold,
                        ),
                  ),
                  const SizedBox(height: 16),
                  Card(
                    elevation: 2,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        children: [
                          _buildInfoRow(
                            Icons.calendar_today,
                            'Ngày bắt đầu',
                            _membership!['start_date'] ?? 'Không có',
                          ),
                          const SizedBox(height: 12),
                          _buildInfoRow(
                            Icons.event,
                            'Ngày kết thúc',
                            _membership!['end_date'] ?? 'Không có',
                          ),
                          const SizedBox(height: 12),
                          _buildInfoRow(
                            Icons.attach_money,
                            'Giá gói',
                            '${(double.tryParse(_membership!['price'].toString()) ?? 0).toStringAsFixed(0)} VND',
                          ),
                          if (_membership!['remaining_sessions'] != null) ...[
                            const SizedBox(height: 12),
                            _buildInfoRow(
                              Icons.fitness_center,
                              'Buổi còn lại',
                              '${_membership!['remaining_sessions']} buổi',
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 24),
                  if (isActive) ...[
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton(
                        onPressed: _renewMembership,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.blue.shade800,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 16),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        child: const Text(
                          'Gia hạn gói tập',
                          style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    SizedBox(
                      width: double.infinity,
                      child: OutlinedButton(
                        onPressed: _upgradeMembership,
                        style: OutlinedButton.styleFrom(
                          foregroundColor: Colors.blue.shade800,
                          padding: const EdgeInsets.symmetric(vertical: 16),
                          side: BorderSide(color: Colors.blue.shade800),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        child: const Text(
                          'Nâng cấp gói tập',
                          style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                        ),
                      ),
                    ),
                  ] else ...[
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton(
                        onPressed: () => _showPlansDialog(),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.blue.shade800,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 16),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        child: const Text(
                          'Mua gói tập mới',
                          style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildNoMembershipScreen() {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Membership'),
        backgroundColor: Colors.blue.shade800,
      ),
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              Icons.card_membership,
              size: 100,
              color: Colors.grey.shade400,
            ),
            const SizedBox(height: 20),
            Text(
              'Bạn chưa có gói tập nào',
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                    color: Colors.grey.shade600,
                    fontWeight: FontWeight.bold,
                  ),
            ),
            const SizedBox(height: 10),
            Text(
              'Hãy chọn một gói tập phù hợp để bắt đầu',
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: Colors.grey.shade500,
                  ),
            ),
            const SizedBox(height: 30),
            ElevatedButton(
              onPressed: () => _showPlansDialog(),
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.blue.shade800,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 16),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              child: const Text(
                'Xem các gói tập',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _showPlansDialog() {
    
    if (_plans.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Không có gói tập nào. Vui lòng thử lại sau.'),
          backgroundColor: Colors.orange,
        ),
      );
      return;
    }

    showDialog(
      context: context,
      builder: (BuildContext context) {
        return AlertDialog(
          title: const Text('Chọn gói tập'),
          content: SizedBox(
            width: double.maxFinite,
            child: ListView.builder(
              shrinkWrap: true,
              itemCount: _plans.length,
              itemBuilder: (context, index) {
                final plan = _plans[index];
                return Card(
                  margin: const EdgeInsets.only(bottom: 8),
                  child: ListTile(
                    title: Text(plan['name'] ?? 'Không tên'),
                    subtitle: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(plan['description'] ?? 'Không có mô tả'),
                        const SizedBox(height: 4),
                        Text(
                          '${(double.tryParse(plan['price'].toString()) ?? 0).toStringAsFixed(0)} VND',
                          style: TextStyle(
                            color: Colors.blue.shade800,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ],
                    ),
                    trailing: ElevatedButton(
                      onPressed: () {
                        Navigator.pop(context);
                        _buyPlan(plan);
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.blue.shade800,
                        foregroundColor: Colors.white,
                      ),
                      child: const Text('Mua'),
                    ),
                  ),
                );
              },
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Đóng'),
            ),
          ],
        );
      },
    );
  }

  Widget _buildInfoRow(IconData icon, String label, String value) {
    return Row(
      children: [
        Icon(icon, color: Colors.blue.shade800, size: 20),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: Colors.grey.shade600,
                    ),
              ),
              Text(
                value,
                style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                      fontWeight: FontWeight.w500,
                    ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}