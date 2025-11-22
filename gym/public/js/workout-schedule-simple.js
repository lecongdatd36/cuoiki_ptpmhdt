// Simple Workout Schedule Manager - Back to original clean design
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
        this.setDefaultDates();
        this.loadSchedules();
        this.loadTrainers();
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
                this.createSchedule();
            });
        }

        // Auto-load when filters change
        document.getElementById('dateFrom')?.addEventListener('change', () => this.loadSchedules());
        document.getElementById('dateTo')?.addEventListener('change', () => this.loadSchedules());
        document.getElementById('statusFilter')?.addEventListener('change', () => this.loadSchedules());
    }

    setDefaultDates() {
        const today = new Date();
        const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
        
        const dateFromInput = document.getElementById('dateFrom');
        const dateToInput = document.getElementById('dateTo');
        
        if (dateFromInput) {
            dateFromInput.value = today.toISOString().split('T')[0];
        }
        if (dateToInput) {
            dateToInput.value = nextWeek.toISOString().split('T')[0];
        }
    }

    async loadSchedules() {
        if (!this.checkAuth()) return;

        const dateFrom = document.getElementById('dateFrom')?.value;
        const dateTo = document.getElementById('dateTo')?.value;
        const status = document.getElementById('statusFilter')?.value;

        this.showLoading(true);

        try {
            let url = `${this.API_URL}/workout-schedules?`;
            if (dateFrom) url += `date_from=${dateFrom}&`;
            if (dateTo) url += `date_to=${dateTo}&`;
            if (status && status !== 'all') url += `status=${status}&`;

            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${this.token}`
                }
            });

            if (!response.ok) {
                throw new Error('Không thể tải lịch tập');
            }

            const result = await response.json();
            this.displaySchedules(result.data || []);
        } catch (error) {
            console.error('Error loading schedules:', error);
            this.showMessage('Có lỗi xảy ra khi tải lịch tập', 'error');
            this.displayEmptyState();
        } finally {
            this.showLoading(false);
        }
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
                        option.textContent = trainer.full_name;
                        trainerSelect.appendChild(option);
                    });
                }
            }
        } catch (error) {
            console.error('Error loading trainers:', error);
        }
    }

    displaySchedules(schedules) {
        const container = document.getElementById('schedulesContainer');
        const emptyState = document.getElementById('emptyState');
        
        if (!container) return;

        if (!Array.isArray(schedules) || schedules.length === 0) {
            container.innerHTML = '';
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';
        
        const html = schedules.map(schedule => this.createScheduleCard(schedule)).join('');
        container.innerHTML = html;
    }

    createScheduleCard(schedule) {
        const date = new Date(schedule.workout_date);
        const formattedDate = date.toLocaleDateString('vi-VN');
        const statusClass = `status-${schedule.status}`;
        const statusText = this.getStatusText(schedule.status);

        return `
            <div class="schedule-card ${statusClass}">
                <div class="schedule-header">
                    <div>
                        <div class="schedule-title">${this.getWorkoutTypeText(schedule.workout_type)}</div>
                        <div class="schedule-status">${statusText}</div>
                    </div>
                </div>
                <div class="schedule-info">
                    <div class="info-item">
                        <i class="fas fa-calendar"></i>
                        <span>${formattedDate}</span>
                    </div>
                    <div class="info-item">
                        <i class="fas fa-clock"></i>
                        <span>${schedule.start_time} - ${schedule.end_time}</span>
                    </div>
                    ${schedule.trainer_name ? `
                        <div class="info-item">
                            <i class="fas fa-user-tie"></i>
                            <span>Huấn luyện viên: ${schedule.trainer_name}</span>
                        </div>
                    ` : ''}
                    ${schedule.member_name ? `
                        <div class="info-item">
                            <i class="fas fa-user"></i>
                            <span>Hội viên: ${schedule.member_name}</span>
                        </div>
                    ` : ''}
                </div>
                ${schedule.notes ? `
                    <div class="schedule-notes">
                        <i class="fas fa-sticky-note"></i> ${schedule.notes}
                    </div>
                ` : ''}
                <div class="schedule-actions">
                    ${schedule.status === 'scheduled' ? `
                        <button class="btn btn-danger" onclick="workoutScheduleManager.cancelSchedule(${schedule.id})">
                            <i class="fas fa-times"></i> Hủy lịch
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
    }

    getStatusText(status) {
        const statusMap = {
            'scheduled': 'Đã đặt lịch',
            'confirmed': 'Đã xác nhận',
            'completed': 'Đã hoàn thành',
            'cancelled': 'Đã hủy',
            'no_show': 'Không đến'
        };
        return statusMap[status] || status;
    }

    getWorkoutTypeText(type) {
        const typeMap = {
            'Yoga': 'Yoga',
            'Cardio': 'Cardio',
            'Strength Training': 'Tập sức mạnh',
            'HIIT': 'HIIT',
            'Pilates': 'Pilates',
            'Boxing': 'Boxing',
            'Swimming': 'Bơi lội',
            'Cycling': 'Đạp xe',
            'Personal Training': 'Huấn luyện cá nhân',
            'Group Class': 'Lớp nhóm'
        };
        return typeMap[type] || type;
    }

    displayEmptyState() {
        const container = document.getElementById('schedulesContainer');
        const emptyState = document.getElementById('emptyState');
        
        if (container) container.innerHTML = '';
        if (emptyState) emptyState.style.display = 'block';
    }

    async createSchedule() {
        if (!this.checkAuth()) return;

        const formData = {
            workout_date: document.getElementById('workoutDate').value,
            start_time: document.getElementById('startTime').value,
            end_time: document.getElementById('endTime').value,
            workout_type: document.getElementById('workoutType').value,
            trainer_id: document.getElementById('trainerId').value || null,
            notes: document.getElementById('notes').value
        };

        // Validate time
        if (formData.start_time >= formData.end_time) {
            this.showMessage('Giờ kết thúc phải sau giờ bắt đầu', 'error');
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
                closeModal();
                this.loadSchedules();
            } else {
                this.showMessage(result.message || 'Đăng ký thất bại', 'error');
            }
        } catch (error) {
            console.error('Error creating schedule:', error);
            this.showMessage('Có lỗi xảy ra khi đăng ký lịch tập', 'error');
        } finally {
            this.showLoading(false);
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
                this.loadSchedules();
            } else {
                this.showMessage(result.message || 'Hủy lịch thất bại', 'error');
            }
        } catch (error) {
            console.error('Error cancelling schedule:', error);
            this.showMessage('Có lỗi xảy ra khi hủy lịch tập', 'error');
        }
    }

    showLoading(show) {
        const loading = document.getElementById('loading');
        if (loading) {
            loading.style.display = show ? 'block' : 'none';
        }
    }

    showMessage(message, type) {
        const alert = document.getElementById('alert');
        if (alert) {
            alert.textContent = message;
            alert.className = `alert alert-${type}`;
            alert.style.display = 'block';
            
            setTimeout(() => {
                alert.style.display = 'none';
            }, 5000);
        }
    }
}

// Global functions for HTML onclick events
function showCreateModal() {
    const modal = document.getElementById('scheduleModal');
    const form = document.getElementById('scheduleForm');
    
    if (modal && form) {
        form.reset();
        // Set minimum date to today
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('workoutDate').min = today;
        document.getElementById('workoutDate').value = today;
        
        modal.style.display = 'block';
    }
}

function closeModal() {
    const modal = document.getElementById('scheduleModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

// Close modal when clicking outside
window.onclick = function(event) {
    const modal = document.getElementById('scheduleModal');
    if (event.target === modal) {
        modal.style.display = 'none';
    }
}

// Initialize the workout schedule manager
const workoutScheduleManager = new WorkoutScheduleManager();