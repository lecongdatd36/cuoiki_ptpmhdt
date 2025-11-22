import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/workout_schedule.dart';
import '../providers/user_provider.dart';
import '../services/workout_schedule_service.dart';
import 'book_schedule_screen.dart';

class WorkoutScheduleScreen extends StatefulWidget {
  const WorkoutScheduleScreen({super.key});

  @override
  State<WorkoutScheduleScreen> createState() => _WorkoutScheduleScreenState();
}

class _WorkoutScheduleScreenState extends State<WorkoutScheduleScreen> {
  DateTime _selectedDate = DateTime.now();
  List<WorkoutSchedule> _schedules = [];
  bool _isLoading = true;
  String _selectedStatus = 'all'; // Filter by status: all, scheduled, completed, cancelled

  List<WorkoutSchedule> get _todaySchedules {
    // Create date range for the selected date (from start to end of day)
    final selectedDateStart = DateTime(_selectedDate.year, _selectedDate.month, _selectedDate.day);
    final selectedDateEnd = selectedDateStart.add(const Duration(days: 1));
    
    var filteredSchedules = _schedules.where((schedule) {
      // Parse the schedule date
      DateTime scheduleDateTime;
      try {
        if (schedule.workoutDate.contains('T')) {
          // Parse ISO datetime string
          scheduleDateTime = DateTime.parse(schedule.workoutDate);
        } else {
          // Parse simple date string
          scheduleDateTime = DateTime.parse('${schedule.workoutDate}T00:00:00.000Z');
        }
      } catch (e) {
        return false;
      }
      
      // Check if schedule date falls within the selected date range
      final matches = scheduleDateTime.isAfter(selectedDateStart.subtract(const Duration(seconds: 1))) && 
                       scheduleDateTime.isBefore(selectedDateEnd);
      
      return matches;
    }).toList();
    
    // Apply status filter
    if (_selectedStatus != 'all') {
      filteredSchedules = filteredSchedules.where((schedule) => schedule.status == _selectedStatus).toList();
    }
    
    return filteredSchedules;
  }

  @override
  void initState() {
    super.initState();
    _loadSchedules();
  }

  Future<void> _loadSchedules() async {
    try {
      final user = Provider.of<UserProvider>(context, listen: false).currentUser;
      if (user != null) {
        // Load schedules for wider range to include past bookings
        // Use selected date as reference for loading schedules
        final dateFrom = _selectedDate.subtract(const Duration(days: 30));
        final dateTo = _selectedDate.add(const Duration(days: 60));
        
        final schedules = await WorkoutScheduleService.getMemberSchedules(
          user.id,
          user.token ?? '',
          dateFrom: dateFrom.toIso8601String().split('T')[0],
          dateTo: dateTo.toIso8601String().split('T')[0],
        );

        if (mounted) {
          setState(() {
            _schedules = schedules;
            _isLoading = false;
          });
        }
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _isLoading = false;
        });
      }
    }
  }

  void _selectDate() async {
    final DateTime? picked = await showDatePicker(
      context: context,
      initialDate: _selectedDate,
      firstDate: DateTime.now().subtract(const Duration(days: 30)), // Allow past 30 days
      lastDate: DateTime.now().add(const Duration(days: 30)),
    );
    if (picked != null && picked != _selectedDate) {
      setState(() {
        _selectedDate = picked;
        _isLoading = true; // Show loading
      });
      await _loadSchedules(); // Reload schedules for the new date
    }
  }

  void _bookSchedule() async {
    final result = await Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => BookScheduleScreen(selectedDate: _selectedDate),
      ),
    );

    if (result == true) {
      // Reload schedules nếu đặt lịch thành công
      await _loadSchedules();
    }
  }

  Future<void> _cancelSchedule(WorkoutSchedule schedule) async {
    final user = Provider.of<UserProvider>(context, listen: false).currentUser;
    if (user == null) return;

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (BuildContext context) {
        return AlertDialog(
          title: const Text('Xác nhận hủy'),
          content: Text('Bạn có chắc chắn muốn hủy lịch tập ${schedule.workoutType} lúc ${schedule.startTime}?'),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('Không'),
            ),
            TextButton(
              onPressed: () => Navigator.pop(context, true),
              child: const Text('Có'),
            ),
          ],
        );
      },
    );

    if (confirmed == true) {
      final success = await WorkoutScheduleService.cancelSchedule(
        scheduleId: schedule.id,
        token: user.token ?? '',
      );

      if (mounted) {
        if (success) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Đã hủy lịch tập thành công')),
          );
          _loadSchedules(); // Reload schedules
        } else {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Không thể hủy lịch tập')),
          );
        }
      }
    }
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'scheduled':
        return Colors.orange;
      case 'confirmed':
        return Colors.green;
      case 'completed':
        return Colors.blue;
      case 'cancelled':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }

  String _getStatusText(String status) {
    switch (status) {
      case 'scheduled':
        return 'Đã đặt';
      case 'confirmed':
        return 'Đã xác nhận';
      case 'completed':
        return 'Hoàn thành';
      case 'cancelled':
        return 'Đã hủy';
      default:
        return 'Không xác định';
    }
  }

  Widget _buildStatusChip(String status, String label) {
    final isSelected = _selectedStatus == status;
    return ChoiceChip(
      label: Text(label),
      selected: isSelected,
      onSelected: (selected) async {
        if (selected) {
          setState(() {
            _selectedStatus = status;
          });
          // No need to reload from API, just filter existing data
        }
      },
      selectedColor: Colors.blue.shade100,
      backgroundColor: Colors.grey.shade100,
      labelStyle: TextStyle(
        color: isSelected ? Colors.blue.shade800 : Colors.black87,
        fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.blue.shade800,
              borderRadius: const BorderRadius.only(
                bottomLeft: Radius.circular(16),
                bottomRight: Radius.circular(16),
              ),
            ),
            child: Column(
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Lịch tập',
                      style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                            color: Colors.white,
                            fontWeight: FontWeight.bold,
                          ),
                    ),
                    ElevatedButton.icon(
                      onPressed: _bookSchedule,
                      icon: const Icon(Icons.add, size: 18),
                      label: const Text('Đặt lịch'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.white,
                        foregroundColor: Colors.blue.shade800,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                // Calendar View
                Card(
                  elevation: 4,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      children: [
                        // Calendar Header
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            IconButton(
                              onPressed: () async {
                                setState(() {
                                  _selectedDate = _selectedDate.subtract(const Duration(days: 1));
                                  _isLoading = true; // Show loading
                                });
                                await _loadSchedules();
                              },
                              icon: const Icon(Icons.chevron_left, color: Colors.white),
                            ),
                            Text(
                              '${_selectedDate.day}/${_selectedDate.month}/${_selectedDate.year}',
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            IconButton(
                              onPressed: () async {
                                setState(() {
                                  _selectedDate = _selectedDate.add(const Duration(days: 1));
                                  _isLoading = true; // Show loading
                                });
                                await _loadSchedules();
                              },
                              icon: const Icon(Icons.chevron_right, color: Colors.white),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        // Quick date selection
                        SizedBox(
                          height: 40,
                          child: ListView.builder(
                            scrollDirection: Axis.horizontal,
                            itemCount: 7,
                            itemBuilder: (context, index) {
                              final date = DateTime(DateTime.now().year, DateTime.now().month, DateTime.now().day).add(Duration(days: index - 3));
                              final isSelected = date.day == _selectedDate.day && 
                                               date.month == _selectedDate.month && 
                                               date.year == _selectedDate.year;
                              return Padding(
                                padding: const EdgeInsets.symmetric(horizontal: 4),
                                child: ChoiceChip(
                                  label: Text(
                                    '${date.day}/${date.month}',
                                    style: TextStyle(
                                      color: isSelected ? Colors.white : Colors.black87,
                                      fontSize: 12,
                                    ),
                                  ),
                                  selected: isSelected,
                                  onSelected: (selected) async {
                                    if (selected) {
                                      setState(() {
                                        _selectedDate = date;
                                        _isLoading = true; // Show loading
                                      });
                                      await _loadSchedules(); // Reload for new date
                                    }
                                  },
                                  selectedColor: Colors.blue,
                                  backgroundColor: Colors.white,
                                ),
                              );
                            },
                          ),
                        ),
                        const SizedBox(height: 8),
                        // Calendar picker button
                        ElevatedButton.icon(
                          onPressed: _selectDate,
                          icon: const Icon(Icons.calendar_month, size: 18),
                          label: const Text('Chọn ngày khác'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: Colors.white,
                            foregroundColor: Colors.blue.shade800,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(8),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
          // Status Filter
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  _buildStatusChip('all', 'Tất cả'),
                  const SizedBox(width: 8),
                  _buildStatusChip('scheduled', 'Đã đặt'),
                  const SizedBox(width: 8),
                  _buildStatusChip('confirmed', 'Đã xác nhận'),
                  const SizedBox(width: 8),
                  _buildStatusChip('completed', 'Hoàn thành'),
                  const SizedBox(width: 8),
                  _buildStatusChip('cancelled', 'Đã hủy'),
                ],
              ),
            ),
          ),
          Expanded(
            child: _isLoading
                ? const Center(child: CircularProgressIndicator())
                : _todaySchedules.isEmpty
                    ? Center(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(
                              Icons.event_available,
                              size: 64,
                              color: Colors.grey.shade400,
                            ),
                            const SizedBox(height: 16),
                            Text(
                              'Không có lịch tập nào',
                              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                                    color: Colors.grey.shade600,
                                  ),
                            ),
                            const SizedBox(height: 8),
                            Text(
                              'Hãy đặt lịch tập cho ngày này',
                              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                    color: Colors.grey.shade500,
                                  ),
                            ),
                          ],
                        ),
                      )
                    : ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: _todaySchedules.length,
                        itemBuilder: (context, index) {
                          final schedule = _todaySchedules[index];
                          return Card(
                            elevation: 3,
                            margin: const EdgeInsets.only(bottom: 16),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(16),
                              side: BorderSide(
                                color: _getStatusColor(schedule.status).withValues(alpha: 0.3),
                                width: 2,
                              ),
                            ),
                            child: Container(
                              decoration: BoxDecoration(
                                borderRadius: BorderRadius.circular(16),
                                border: Border(
                                  left: BorderSide(
                                    color: _getStatusColor(schedule.status),
                                    width: 6,
                                  ),
                                ),
                              ),
                              child: Padding(
                                padding: const EdgeInsets.all(16),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    // Header with time and status
                                    Row(
                                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                      children: [
                                        Row(
                                          children: [
                                            Icon(
                                              Icons.access_time,
                                              size: 16,
                                              color: Colors.grey.shade600,
                                            ),
                                            const SizedBox(width: 4),
                                            Text(
                                              '${schedule.startTime.substring(0, 5)} - ${schedule.endTime.substring(0, 5)}',
                                              style: TextStyle(
                                                fontWeight: FontWeight.bold,
                                                color: Colors.grey.shade700,
                                              ),
                                            ),
                                          ],
                                        ),
                                        Container(
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 12,
                                            vertical: 6,
                                          ),
                                          decoration: BoxDecoration(
                                            color: _getStatusColor(schedule.status).withValues(alpha: 0.1),
                                            borderRadius: BorderRadius.circular(20),
                                            border: Border.all(
                                              color: _getStatusColor(schedule.status).withValues(alpha: 0.3),
                                            ),
                                          ),
                                          child: Text(
                                            _getStatusText(schedule.status),
                                            style: TextStyle(
                                              color: _getStatusColor(schedule.status),
                                              fontWeight: FontWeight.bold,
                                              fontSize: 12,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: 12),
                                    // Workout type
                                    Row(
                                      children: [
                                        Container(
                                          padding: const EdgeInsets.all(8),
                                          decoration: BoxDecoration(
                                            color: Colors.blue.shade50,
                                            borderRadius: BorderRadius.circular(8),
                                          ),
                                          child: Icon(
                                            Icons.fitness_center,
                                            color: Colors.blue.shade700,
                                            size: 20,
                                          ),
                                        ),
                                        const SizedBox(width: 12),
                                        Expanded(
                                          child: Column(
                                            crossAxisAlignment: CrossAxisAlignment.start,
                                            children: [
                                              Text(
                                                schedule.workoutType,
                                                style: const TextStyle(
                                                  fontWeight: FontWeight.bold,
                                                  fontSize: 16,
                                                ),
                                              ),
                                              if (schedule.trainerName != null) ...[
                                                const SizedBox(height: 4),
                                                Row(
                                                  children: [
                                                    Icon(
                                                      Icons.person,
                                                      size: 14,
                                                      color: Colors.grey.shade600,
                                                    ),
                                                    const SizedBox(width: 4),
                                                    Text(
                                                      schedule.trainerName!,
                                                      style: TextStyle(
                                                        color: Colors.grey.shade600,
                                                        fontSize: 14,
                                                      ),
                                                    ),
                                                  ],
                                                ),
                                              ],
                                            ],
                                          ),
                                        ),
                                      ],
                                    ),
                                    if (schedule.notes != null && schedule.notes!.isNotEmpty) ...[
                                      const SizedBox(height: 12),
                                      Container(
                                        padding: const EdgeInsets.all(12),
                                        decoration: BoxDecoration(
                                          color: Colors.grey.shade50,
                                          borderRadius: BorderRadius.circular(8),
                                        ),
                                        child: Row(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Icon(
                                              Icons.note,
                                              size: 16,
                                              color: Colors.grey.shade600,
                                            ),
                                            const SizedBox(width: 8),
                                            Expanded(
                                              child: Text(
                                                schedule.notes!,
                                                style: TextStyle(
                                                  color: Colors.grey.shade700,
                                                  fontSize: 14,
                                                ),
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ],
                                    const SizedBox(height: 12),
                                    // Action buttons
                                    if (schedule.status == 'scheduled' || schedule.status == 'confirmed')
                                      Row(
                                        mainAxisAlignment: MainAxisAlignment.end,
                                        children: [
                                          TextButton.icon(
                                            onPressed: () => _cancelSchedule(schedule),
                                            icon: const Icon(Icons.cancel, size: 16),
                                            label: const Text('Hủy'),
                                            style: TextButton.styleFrom(
                                              foregroundColor: Colors.red,
                                            ),
                                          ),
                                        ],
                                      ),
                                  ],
                                ),
                              ),
                            ),
                          );
                        },
                      ),
          ),
        ],
      ),
    );
  }
}