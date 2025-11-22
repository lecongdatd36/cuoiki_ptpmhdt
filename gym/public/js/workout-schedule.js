// Workout Schedule Registration System
class WorkoutScheduleManager {
    constructor() {
        this.API_URL = 'http://localhost:3000/api';
        this.token = localStorage.getItem('token');
        this.user = JSON.parse(localStorage.getItem('user') || '{}');
        
        this.init();
    }

    init() {
        this.checkAuth();
        this.setupEventListeners();
        this.loadTrainers();
        this.loadFacilities();
        this.loadMySchedules();
        this.setMinDate();
    }

    checkAuth() {
        if (!this.token) {
            this.showMessage('Vui lòng đăng nhập để sử dụng chức năng này', 'error');
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);
            return false;
        }
        return true;
    }

    setupEventListeners() {
        const form = document.getElementById('scheduleForm');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.registerSchedule();
            });
        }

        // Real-time validation
        const startTimeInput = document.getElementById('startTime');
        const endTimeInput = document.getElementById('endTime');
        
        if (startTimeInput && endTimeInput) {
            startTimeInput.addEventListener('change', () => this.validateTimeRange());
            endTimeInput.addEventListener('change', () => this.validateTimeRange());
        }
    }

    setMinDate() {
        const workoutDateInput = document.getElementById('workoutDate');
        if (workoutDateInput) {
            const today = new Date().toISOString().split('T')[0];
            workoutDateInput.min = today;
            workoutDateInput.value = today;
        }
    }

    validateTimeRange() {
        const startTime = document.getElementById('startTime').value;
        const endTime = document.getElementById('endTime').value;
        
        if (startTime && endTime) {
            if (startTime >= endTime) {
                this.showFieldError('endTime', 'Giờ kết thúc phải sau giờ bắt đầu');
                return false;
            } else {
                this.clearFieldError('endTime');
                return true;
            }
        }
        return true;
    }

    async loadTrainers() {
        try {
            const response = await fetch(`${this.API_URL}/staff`, {
                headers: {
                    'Authorization': `Bearer ${this.token}`
                }
            });

            if (!response.ok) {
                throw new Error('Không thể tải danh sách huấn luyện viên');
            }

            const trainers = await response.json();
            const trainerSelect = document.getElementById('trainerId');
            
            if (trainerSelect) {
                trainerSelect.innerHTML = '<option value="">Chọn huấn luyện viên</option>';
                
                if (Array.isArray(trainers)) {
                    trainers.forEach(trainer => {
                        const option = document.createElement('option');
                        option.value = trainer.id;
                        option.textContent = `${trainer.full_name} - ${trainer.specialty || 'Huấn luyện viên'}`;
                        trainerSelect.appendChild(option);
                    });
                }
            }
        } catch (error) {
            console.error('Error loading trainers:', error);
            this.showMessage('Không thể tải danh sách huấn luyện viên', 'error');
        }
    }

    async loadFacilities() {
        try {
            const response = await fetch(`${this.API_URL}/facilities`, {
                headers: {
                    'Authorization': `Bearer ${this.token}`
                }
            });

            if (!response.ok) {
                throw new Error('Không thể tải danh sách khu vực tập');
            }

            const facilities = await response.json();
            const facilitySelect = document.getElementById('facilityId');
            
            if (facilitySelect) {
                facilitySelect.innerHTML = '<option value="">Chọn khu vực tập</option>';
                
                if (Array.isArray(facilities)) {
                    facilities.forEach(facility => {
                        const option = document.createElement('option');
                        option.value = facility.id;
                        option.textContent = `${facility.name} - ${facility.location}`;
                        facilitySelect.appendChild(option);
                    });
                }
            }
        } catch (error) {
            console.error('Error loading facilities:', error);
            // Không hiển thị lỗi vì có thể API chưa có
        }
    }

    async registerSchedule() {
        if (!this.validateTimeRange()) {
            return;
        }

        const formData = this.getFormData();
        if (!this.validateFormData(formData)) {
            return;
        }

        this.showLoading(true);

        try {
            const response = await fetch(`${this.API_URL}/workout-schedules`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            const result = await response.json();

            if (response.ok) {
                this.showMessage('Đăng ký lịch tập thành công!', 'success');
                this.resetForm();
                this.loadMySchedules();
            } else {
                this.showMessage(result.message || 'Đăng ký thất bại', 'error');
            }
        } catch (error) {
            console.error('Error registering schedule:', error);
            this.showMessage('Có lỗi xảy ra khi đăng ký lịch tập', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    getFormData() {
        return {
            workout_date: document.getElementById('workoutDate').value,
            start_time: document.getElementById('startTime').value,
            end_time: document.getElementById('endTime').value,
            workout_type: document.getElementById('workoutType').value,
            trainer_id: document.getElementById('trainerId').value || null,
            facility_id: document.getElementById('facilityId').value || null,
            notes: document.getElementById('notes').value
        };
    }

    validateFormData(data) {
        const requiredFields = ['workout_date', 'start_time', 'end_time', 'workout_type'];
        
        for (const field of requiredFields) {
            if (!data[field]) {
                this.showFieldError(field, 'Trường này là bắt buộc');
                return false;
            }
        }

        return true;
    }

    async loadMySchedules() {
        try {
            const response = await fetch(`${this.API_URL}/workout-schedules`, {
                headers: {
                    'Authorization': `Bearer ${this.token}`
                }
            });

            if (!response.ok) {
                throw new Error('Không thể tải lịch tập');
            }

            const schedules = await response.json();
            this.displaySchedules(schedules);
        } catch (error) {
            console.error('Error loading schedules:', error);
            this.displayEmptyState();
        }
    }

    displaySchedules(schedules) {
        const container = document.getElementById('mySchedules');
        if (!container) return;

        if (!Array.isArray(schedules) || schedules.length === 0) {
            this.displayEmptyState();
            return;
        }

        const html = schedules.map(schedule => this.createScheduleCard(schedule)).join('');
        container.innerHTML = html;
    }

    createScheduleCard(schedule) {
        const date = new Date(schedule.workout_date);
        const formattedDate = date.toLocaleDateString('vi-VN');
        const statusClass = `status-${schedule.status}`;
        const statusText = this.getStatusText(schedule.status);

        return `
            <div class="schedule-item">
                <div class="schedule-status ${statusClass}">${statusText}</div>
                <div class="schedule-time">
                    <i class="fas fa-clock"></i> ${schedule.start_time} - ${schedule.end_time}
                </div>
                <h5 class="mb-2">
                    <i class="fas fa-dumbbell"></i> ${this.getWorkoutTypeText(schedule.workout_type)}
                </h5>
                <p class="mb-1">
                    <i class="fas fa-calendar"></i> ${formattedDate}
                </p>
                ${schedule.trainer_name ? `
                    <p class="mb-1">
                        <i class="fas fa-user-tie"></i> Huấn luyện viên: ${schedule.trainer_name}
                    </p>
                ` : ''}
                ${schedule.facility_name ? `
                    <p class="mb-1">
                        <i class="fas fa-building"></i> Khu vực: ${schedule.facility_name}
                    </p>
                ` : ''}
                ${schedule.notes ? `
                    <p class="mb-0">
                        <i class="fas fa-sticky-note"></i> Ghi chú: ${schedule.notes}
                    </p>
                ` : ''}
                <div class="mt-3">
                    ${schedule.status === 'scheduled' ? `
                        <button class="btn btn-sm btn-danger" onclick="workoutScheduleManager.cancelSchedule(${schedule.id})">
                            <i class="fas fa-times"></i> Hủy lịch
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
    }

    getStatusText(status) {
        const statusMap = {
            'scheduled': 'Đã đặt',
            'confirmed': 'Đã xác nhận',
            'completed': 'Hoàn thành',
            'cancelled': 'Đã hủy'
        };
        return statusMap[status] || status;
    }

    getWorkoutTypeText(type) {
        const typeMap = {
            'cardio': 'Cardio',
            'strength': 'Tập sức mạnh',
            'yoga': 'Yoga',
            'pilates': 'Pilates',
            'aerobic': 'Aerobic',
            'zumba': 'Zumba',
            'boxing': 'Boxing',
            'swimming': 'Bơi lội'
        };
        return typeMap[type] || type;
    }

    displayEmptyState() {
        const container = document.getElementById('mySchedules');
        if (container) {
            container.innerHTML = `
                <div class="text-center text-muted">
                    <i class="fas fa-calendar-times fa-3x mb-3"></i>
                    <p>Chưa có lịch tập nào</p>
                    <p class="small">Hãy đăng ký lịch tập mới để bắt đầu!</p>
                </div>
            `;
        }
    }

    async cancelSchedule(scheduleId) {
        if (!confirm('Bạn có chắc chắn muốn hủy lịch tập này?')) {
            return;
        }

        try {
            const response = await fetch(`${this.API_URL}/workout-schedules/${scheduleId}/cancel`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${this.token}`
                }
            });

            const result = await response.json();

            if (response.ok) {
                this.showMessage('Hủy lịch tập thành công!', 'success');
                this.loadMySchedules();
            } else {
                this.showMessage(result.message || 'Hủy lịch thất bại', 'error');
            }
        } catch (error) {
            console.error('Error cancelling schedule:', error);
            this.showMessage('Có lỗi xảy ra khi hủy lịch tập', 'error');
        }
    }

    resetForm() {
        const form = document.getElementById('scheduleForm');
        if (form) {
            form.reset();
            this.setMinDate();
            this.clearAllErrors();
        }
    }

    showLoading(show) {
        const spinner = document.getElementById('loadingSpinner');
        if (spinner) {
            spinner.style.display = show ? 'block' : 'none';
        }
    }

    showMessage(message, type) {
        const messageDiv = type === 'error' ? 
            document.getElementById('errorMessage') : 
            document.getElementById('successMessage');
        
        if (messageDiv) {
            messageDiv.textContent = message;
            messageDiv.style.display = 'block';
            
            setTimeout(() => {
                messageDiv.style.display = 'none';
            }, 5000);
        }
    }

    showFieldError(fieldId, message) {
        const field = document.getElementById(fieldId);
        if (field) {
            field.classList.add('is-invalid');
            const feedback = field.parentNode.querySelector('.invalid-feedback');
            if (feedback) {
                feedback.textContent = message;
            }
        }
    }

    clearFieldError(fieldId) {
        const field = document.getElementById(fieldId);
        if (field) {
            field.classList.remove('is-invalid');
        }
    }

    clearAllErrors() {
        const invalidFields = document.querySelectorAll('.is-invalid');
        invalidFields.forEach(field => field.classList.remove('is-invalid'));
    }
}

// Initialize the workout schedule manager
const workoutScheduleManager = new WorkoutScheduleManager();

// Global functions for HTML onclick events
function resetForm() {
    workoutScheduleManager.resetForm();
}

function loadMySchedules() {
    workoutScheduleManager.loadMySchedules();
}