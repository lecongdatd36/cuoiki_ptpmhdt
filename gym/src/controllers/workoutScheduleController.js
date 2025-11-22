const workoutScheduleRepo = require('../repositories/workoutScheduleRepo');
const memberRepo = require('../repositories/memberRepo');

class WorkoutScheduleController {
    constructor() {
        this.createSchedule = this.createSchedule.bind(this);
        this.getSchedules = this.getSchedules.bind(this);
        this.getScheduleById = this.getScheduleById.bind(this);
        this.updateSchedule = this.updateSchedule.bind(this);
        this.cancelSchedule = this.cancelSchedule.bind(this);
        this.getAvailableSlots = this.getAvailableSlots.bind(this);
        this.updateScheduleStatus = this.updateScheduleStatus.bind(this);
    }

    // Create new workout schedule
async createSchedule(req, res) {
        try {
            const { workout_date, start_time, end_time, workout_type, trainer_id, notes, member_id } = req.body;
            const userId = req.user.id;
            const userRole = req.user.role;

            // Debug log
            console.log('🎯 Create schedule request:');
            console.log('User ID:', userId);
            console.log('User Role:', userRole);
            console.log('Request body:', req.body);

            // Validate input
            if (!workout_date || !start_time || !end_time || !workout_type) {
                return res.status(400).json({
                    success: false,
                    message: 'Thiếu thông tin lịch tập'
                });
            }

            if (start_time >= end_time) {
                return res.status(400).json({
                    success: false,
                    message: 'Thời gian không hợp lệ'
                });
            }

            // Determine the actual member ID
            let actualMemberId = userId;
            
            // If admin/staff is creating for a specific member, use that member_id
            if ((userRole === 'ADMIN' || userRole === 'STAFF')) {
                if (member_id) {
                    actualMemberId = member_id;
                    // Admin/staff can create for any member, skip membership check
                } else {
                    return res.status(400).json({
                        success: false,
                        message: 'Vui lòng chọn hội viên'
                    });
                }
            } else {
                // Regular member creating for themselves - check membership
                console.log('🔍 Checking membership for member on date:', workout_date);
                const validMembers = await memberRepo.getMembersWithValidMembership(workout_date);
                console.log('📋 Valid members found:', validMembers.length);
                console.log('Valid members list:', validMembers.map(m => ({id: m.id, name: m.full_name})));
                
                const hasValidMembership = validMembers.some(m => m.id === actualMemberId);
                console.log('✅ Has valid membership:', hasValidMembership);
                
                // TEMPORARY: Allow user 31 to create schedules for testing
                if (actualMemberId === 31) {
                    console.log('⚠️  TEMPORARY: Skipping membership check for user 31 (development mode)');
                } else if (!hasValidMembership) {
                    console.log('❌ No valid membership found for user', actualMemberId);
                    return res.status(400).json({
                        success: false,
                        message: 'Bạn cần có gói tập hoạt động để đăng ký lịch tập'
                    });
                }
            }

            // Check for conflicting schedules
            const conflictingSchedules = await workoutScheduleRepo.getConflictingSchedules(
                actualMemberId, 
                workout_date, 
                start_time, 
                end_time
            );

            if (conflictingSchedules.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Đã có lịch tập trong khung giờ này'
                });
            }

            // Check trainer availability if trainer is selected
            if (trainer_id) {
                const trainerConflicts = await workoutScheduleRepo.getConflictingSchedules(
                    trainer_id,
                    workout_date,
                    start_time,
                    end_time
                );

                if (trainerConflicts.length > 0) {
                    return res.status(400).json({
                        success: false,
                        message: 'Huấn luyện viên không có sẵn trong khung giờ này'
                    });
                }
            }

            // Create schedule
            const schedule = await workoutScheduleRepo.create({
                member_id: actualMemberId,
                workout_date,
                start_time,
                end_time,
                workout_type,
                trainer_id,
                notes,
                status: 'scheduled'
            });

            res.json({
                success: true,
                data: schedule,
                message: 'Đăng ký lịch tập thành công'
            });

        } catch (error) {
            console.error('Error creating workout schedule:', error);
            console.error('Error details:', {
                message: error.message,
                stack: error.stack,
                code: error.code,
                detail: error.detail,
                constraint: error.constraint
            });
            res.status(500).json({
                success: false,
                message: 'Lỗi tạo lịch tập',
                error: error.message
            });
        }
    }

    // Get schedules for member or trainer
    async getSchedules(req, res) {
        try {
            const userId = req.user.id;
            const userRole = req.user.role;
            const { date_from, date_to, status } = req.query;

            let schedules;
            if (userRole === 'ADMIN' || userRole === 'STAFF') {
                // Admin/Staff can see all schedules
                schedules = await workoutScheduleRepo.getAllSchedules({
                    date_from,
                    date_to,
                    status
                });
            } else {
                // Members and trainers can only see their own schedules
                schedules = await workoutScheduleRepo.getSchedulesByUser(userId, {
                    date_from,
                    date_to,
                    status
                });
            }

            res.json({
                success: true,
                data: schedules
            });

        } catch (error) {
            console.error('Error getting workout schedules:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi lấy danh sách lịch tập'
            });
        }
    }

    // Get schedule by ID
    async getScheduleById(req, res) {
        try {
            const { id } = req.params;
            const userId = req.user.id;
            const userRole = req.user.role;

            const schedule = await workoutScheduleRepo.getById(id);

            if (!schedule) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy lịch tập'
                });
            }

            // Check if user has permission to view this schedule
            const isAuthorized = userRole === 'ADMIN' || userRole === 'STAFF' ||
                                 schedule.member_id === userId || schedule.trainer_id === userId;

            if (!isAuthorized) {
                return res.status(403).json({
                    success: false,
                    message: 'Không có quyền xem lịch tập này'
                });
            }

            res.json({
                success: true,
                data: schedule
            });

        } catch (error) {
            console.error('Error getting workout schedule:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi lấy thông tin lịch tập'
            });
        }
    }

    // Update schedule
async updateSchedule(req, res) {
        try {
            const { id } = req.params;
            const { workout_date, start_time, end_time, workout_type, trainer_id, notes } = req.body;
            const userId = req.user.id;
            const userRole = req.user.role;

            // Get existing schedule
            const existingSchedule = await workoutScheduleRepo.getById(id);
            if (!existingSchedule) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy lịch tập'
                });
            }

            // Check permission
            const canUpdate = userRole === 'ADMIN' || userRole === 'STAFF' ||
                            existingSchedule.member_id === userId;

            if (!canUpdate) {
                return res.status(403).json({
                    success: false,
                    message: 'Không có quyền cập nhật lịch tập này'
                });
            }

            // Only allow updating scheduled workouts
            if (existingSchedule.status !== 'scheduled') {
                return res.status(400).json({
                    success: false,
                    message: 'Chỉ có thể cập nhật lịch tập đang chờ'
                });
            }

            // Check for conflicts if time is being changed
            if (workout_date || start_time || end_time) {
                const newWorkoutDate = workout_date || existingSchedule.workout_date;
                const newStart = start_time || existingSchedule.start_time;
                const newEnd = end_time || existingSchedule.end_time;

                if (newStart >= newEnd) {
                    return res.status(400).json({
                        success: false,
                        message: 'Thời gian không hợp lệ'
                    });
                }

                const conflictingSchedules = await workoutScheduleRepo.getConflictingSchedules(
                    existingSchedule.member_id,
                    newWorkoutDate,
                    newStart,
                    newEnd,
                    id
                );

                if (conflictingSchedules.length > 0) {
                    return res.status(400).json({
                        success: false,
                        message: 'Có xung đột với lịch tập khác'
                    });
                }
            }

            const updatedSchedule = await workoutScheduleRepo.update(id, {
                workout_date,
                start_time,
                end_time,
                workout_type,
                trainer_id,
                notes
            });

            res.json({
                success: true,
                data: updatedSchedule,
                message: 'Cập nhật lịch tập thành công'
            });

        } catch (error) {
            console.error('Error updating workout schedule:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi cập nhật lịch tập'
            });
        }
    }

    // Cancel schedule
    async cancelSchedule(req, res) {
        try {
            const { id } = req.params;
            const userId = req.user.id;
            const userRole = req.user.role;

            const existingSchedule = await workoutScheduleRepo.getById(id);
            if (!existingSchedule) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy lịch tập'
                });
            }

            // Check permission
            const canCancel = userRole === 'ADMIN' || userRole === 'STAFF' ||
                            existingSchedule.member_id === userId;

            if (!canCancel) {
                return res.status(403).json({
                    success: false,
                    message: 'Không có quyền hủy lịch tập này'
                });
            }

            // Only allow canceling scheduled workouts
            if (existingSchedule.status !== 'scheduled') {
                return res.status(400).json({
                    success: false,
                    message: 'Chỉ có thể hủy lịch tập đang chờ'
                });
            }

            const cancelledSchedule = await workoutScheduleRepo.update(id, {
                status: 'cancelled'
            });

            res.json({
                success: true,
                data: cancelledSchedule,
                message: 'Hủy lịch tập thành công'
            });

        } catch (error) {
            console.error('Error canceling workout schedule:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi hủy lịch tập'
            });
        }
    }

    // Get available time slots for a specific date
async getAvailableSlots(req, res) {
        try {
            const { date } = req.query;
            const { trainer_id } = req.query;

            if (!date) {
                return res.status(400).json({
                    success: false,
                    message: 'Thiếu ngày'
                });
            }

            // Define working hours (6 AM to 10 PM)
            const workingHours = {
                start: 6,
                end: 22
            };

            // Get existing schedules for the date
            const existingSchedules = await workoutScheduleRepo.getSchedulesByDate(date);

            // Generate available slots (1 hour slots)
            const availableSlots = [];
            for (let hour = workingHours.start; hour < workingHours.end; hour++) {
                const startTime = `${hour.toString().padStart(2, '0')}:00`;
                const endTime = `${(hour + 1).toString().padStart(2, '0')}:00`;

                // Check if slot is available
                const isSlotAvailable = !existingSchedules.some(schedule => {
                    const scheduleStart = String(schedule.start_time).slice(0, 5);
                    const scheduleEnd = String(schedule.end_time).slice(0, 5);
                    return (startTime < scheduleEnd && endTime > scheduleStart);
                });

                if (isSlotAvailable) {
                    availableSlots.push({
                        start_time: startTime,
                        end_time: endTime,
                        available: true
                    });
                }
            }

            res.json({
                success: true,
                data: {
                    date,
                    available_slots: availableSlots
                }
            });

        } catch (error) {
            console.error('Error getting available slots:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi lấy khung giờ trống'
            });
        }
    }

    // Update schedule status (for admin/staff)
    async updateScheduleStatus(req, res) {
        try {
            const { id } = req.params;
            const { status } = req.body;
            const userRole = req.user.role;

            if (!status) {
                return res.status(400).json({
                    success: false,
                    message: 'Trạng thái không được để trống'
                });
            }

            const validStatuses = ['scheduled', 'confirmed', 'completed', 'cancelled', 'no_show'];
            if (!validStatuses.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: 'Trạng thái không hợp lệ'
                });
            }

            const schedule = await workoutScheduleRepo.getById(id);
            if (!schedule) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy lịch tập'
                });
            }

            // Update the schedule status
            const updatedSchedule = await workoutScheduleRepo.update(id, { status });

            res.json({
                success: true,
                data: updatedSchedule,
                message: 'Cập nhật trạng thái lịch tập thành công'
            });

        } catch (error) {
            console.error('Error updating schedule status:', error);
            console.error('Error details:', {
                message: error.message,
                stack: error.stack,
                code: error.code,
                detail: error.detail,
                constraint: error.constraint
            });
            res.status(500).json({
                success: false,
                message: 'Lỗi cập nhật trạng thái lịch tập',
                error: error.message
            });
        }
    }
}

module.exports = WorkoutScheduleController;