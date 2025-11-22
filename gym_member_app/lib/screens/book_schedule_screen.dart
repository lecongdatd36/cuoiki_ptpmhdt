import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../services/workout_schedule_service.dart';
import '../services/staff_service.dart';
import '../providers/user_provider.dart';

class BookScheduleScreen extends StatefulWidget {
  final DateTime selectedDate;

  const BookScheduleScreen({super.key, required this.selectedDate});

  @override
  State<BookScheduleScreen> createState() => _BookScheduleScreenState();
}

class _BookScheduleScreenState extends State<BookScheduleScreen> {
  String? _selectedTimeSlot;
  String? _selectedWorkoutType;
  String? _selectedTrainer;
  final _notesController = TextEditingController();
  bool _isLoading = false;
  List<Map<String, dynamic>> _trainers = [];
  bool _isLoadingTrainers = true;

  final List<String> _workoutTypes = [
    'Cardio',
    'Strength Training',
    'Yoga',
    'Pilates',
    'Boxing',
    'Swimming',
    'Cycling',
    'Dance',
  ];

  final List<String> _timeSlots = [
    '06:00 - 07:00',
    '07:00 - 08:00',
    '08:00 - 09:00',
    '09:00 - 10:00',
    '10:00 - 11:00',
    '11:00 - 12:00',
    '14:00 - 15:00',
    '15:00 - 16:00',
    '16:00 - 17:00',
    '17:00 - 18:00',
    '18:00 - 19:00',
    '19:00 - 20:00',
    '20:00 - 21:00',
    '21:00 - 22:00',
  ];


  @override
  void initState() {
    super.initState();
    _loadTrainers();
  }

  @override
  void dispose() {
    _notesController.dispose();
    super.dispose();
  }

  Future<void> _loadTrainers() async {
    try {
      final user = Provider.of<UserProvider>(context, listen: false).currentUser;
      
      if (user != null && user.token != null) {
        final trainers = await StaffService.getTrainers(user.token ?? '');
        
        if (mounted) {
          setState(() {
            _trainers = trainers;
            _isLoadingTrainers = false;
          });
        }
      } else {
        if (mounted) {
          setState(() {
            _isLoadingTrainers = false;
          });
        }
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _isLoadingTrainers = false;
        });
      }
    }
  }

  Future<void> _bookSchedule() async {
    if (_selectedTimeSlot == null || _selectedWorkoutType == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Vui lòng chọn khung giờ và loại tập')),
      );
      return;
    }

    final user = Provider.of<UserProvider>(context, listen: false).currentUser;
    if (user == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Vui lòng đăng nhập lại')),
      );
      return;
    }

    setState(() {
      _isLoading = true;
    });

    try {
      final startTime = _selectedTimeSlot!.split(' - ')[0];
      final endTime = _selectedTimeSlot!.split(' - ')[1];
      
      // Tìm trainer ID từ danh sách đã load
      int? trainerId;
      if (_selectedTrainer != null && _selectedTrainer != 'Không chọn huấn luyện viên') {
        final selectedTrainerData = _trainers.firstWhere(
          (trainer) => trainer['full_name'] == _selectedTrainer,
          orElse: () => {},
        );
        trainerId = selectedTrainerData['id'];
      }

      final schedule = await WorkoutScheduleService.createSchedule(
        memberId: user.id,
        token: user.token ?? '',
        workoutDate: widget.selectedDate.toIso8601String().split('T')[0],
        startTime: startTime,
        endTime: endTime,
        workoutType: _selectedWorkoutType!,
        trainerId: trainerId,
        notes: _notesController.text.isEmpty ? null : _notesController.text,
      );

      if (mounted) {
        if (schedule != null) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Đặt lịch tập thành công!')),
          );
          Navigator.pop(context, true); // Return success
        } else {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Đặt lịch tập thất bại. Vui lòng thử lại.')),
          );
        }
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Lỗi: ${e.toString()}')),
        );
      }
    } finally {
      setState(() {
        _isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Đặt lịch tập'),
        backgroundColor: Colors.blue.shade800,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Card(
              elevation: 2,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(16),
              ),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Ngày tập',
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: Colors.blue.shade50,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(
                        '${widget.selectedDate.day}/${widget.selectedDate.month}/${widget.selectedDate.year}',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                          color: Colors.blue.shade800,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),
            Card(
              elevation: 2,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(16),
              ),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Khung giờ',
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: _timeSlots.map((timeSlot) {
                        final isSelected = _selectedTimeSlot == timeSlot;
                        return ChoiceChip(
                          label: Text(timeSlot),
                          selected: isSelected,
                          onSelected: (selected) {
                            setState(() {
                              _selectedTimeSlot = selected ? timeSlot : null;
                            });
                          },
                          selectedColor: Colors.blue.shade100,
                          backgroundColor: Colors.grey.shade100,
                          labelStyle: TextStyle(
                            color: isSelected ? Colors.blue.shade800 : Colors.black87,
                            fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                          ),
                        );
                      }).toList(),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),
            Card(
              elevation: 2,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(16),
              ),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Loại tập',
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: _workoutTypes.map((workoutType) {
                        final isSelected = _selectedWorkoutType == workoutType;
                        return ChoiceChip(
                          label: Text(workoutType),
                          selected: isSelected,
                          onSelected: (selected) {
                            setState(() {
                              _selectedWorkoutType = selected ? workoutType : null;
                            });
                          },
                          selectedColor: Colors.blue.shade100,
                          backgroundColor: Colors.grey.shade100,
                          labelStyle: TextStyle(
                            color: isSelected ? Colors.blue.shade800 : Colors.black87,
                            fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                          ),
                        );
                      }).toList(),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),
            Card(
              elevation: 2,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(16),
              ),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Huấn luyện viên (Tùy chọn)',
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 8),
                    if (_isLoadingTrainers)
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          border: Border.all(color: Colors.grey.shade300),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Row(
                          children: [
                            SizedBox(
                              width: 16,
                              height: 16,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            ),
                            const SizedBox(width: 12),
                            Text('Đang tải danh sách huấn luyện viên...'),
                          ],
                        ),
                      )
                    else if (_trainers.isEmpty)
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: Colors.grey.shade50,
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: Colors.grey.shade300),
                        ),
                        child: Row(
                          children: [
                            Icon(Icons.info_outline, color: Colors.grey.shade600, size: 20),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                'Hiện tại không có huấn luyện viên nào khả dụng',
                                style: TextStyle(color: Colors.grey.shade600, fontSize: 14),
                              ),
                            ),
                          ],
                        ),
                      )
                    else
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                        decoration: BoxDecoration(
                          border: Border.all(color: Colors.grey.shade300),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: DropdownButton<String>(
                          value: _selectedTrainer,
                          isExpanded: true,
                          underline: Container(),
                          hint: Text('Chọn huấn luyện viên'),
                          items: [
                            DropdownMenuItem<String>(
                              value: null,
                              child: Text('Không chọn huấn luyện viên'),
                            ),
                            ..._trainers.map((trainer) {
                              final specialization = trainer['specialization'];
                              final displayText = specialization != null 
                                ? '${trainer['full_name']} - $specialization'
                                : trainer['full_name'];
                              return DropdownMenuItem<String>(
                                value: trainer['full_name'],
                                child: Text(displayText ?? 'Không rõ tên'),
                              );
                            }),
                          ],
                          onChanged: (value) {
                            setState(() {
                              _selectedTrainer = value;
                            });
                          },
                        ),
                      ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),
            Card(
              elevation: 2,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(16),
              ),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Ghi chú (Tùy chọn)',
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: _notesController,
                      decoration: InputDecoration(
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(8),
                        ),
                        hintText: 'Nhập ghi chú...',
                      ),
                      maxLines: 3,
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 24),
            SizedBox(
              width: double.infinity,
              height: 50,
              child: ElevatedButton(
                onPressed: _isLoading ? null : _bookSchedule,
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.blue.shade800,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
                child: _isLoading
                    ? const CircularProgressIndicator(color: Colors.white)
                    : const Text(
                        'Đặt lịch tập',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}