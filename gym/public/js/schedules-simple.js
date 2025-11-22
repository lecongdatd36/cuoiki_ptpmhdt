// Admin Workout Schedule Management
class ScheduleManager {
    constructor() {
        this.API_URL = 'http://localhost:3000/api';
        this.token = localStorage.getItem('token');
        this.currentPage = 1;
        this.pageSize = 20;

        console.log('🔑 Token from localStorage:', this.token?.substring(0, 10) + '...');
        
        if (!this.token) {
            console.error('❌ No token found in localStorage');
            this.showAlert('Vui lòng đăng nhập để sử dụng chức năng này', 'error');
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);
            return;
        }

        this.init();
    }

    async loadTrainers() {
        try {
            console.log('🔍 Loading trainers with token:', this.token?.substring(0, 10) + '...');
            
            const response = await fetch(`${this.API_URL}/staff`, {
                headers: {
                    'Authorization': `Bearer ${this.token}`
                }
            });

            console.log('📊 Trainers response status:', response.status);

            if (!response.ok) {
                if (response.status === 401) {
                    this.showAlert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', 'error');
                    this.showLoginRedirect();
                    return;
                }
                throw new Error(`HTTP ${response.status}: Không thể tải danh sách huấn luyện viên`);
            }

            const result = await response.json();
            console.log('👨‍🏫 Trainers API response:', result);
            
            const trainers = result.data || result;
            const trainerSelect = document.getElementById('trainerId');
            
            if (trainerSelect) {
                trainerSelect.innerHTML = '<option value="">Chọn huấn luyện viên</option>';
                
                if (Array.isArray(trainers) && trainers.length > 0) {
                    trainers.forEach(trainer => {
                        const option = document.createElement('option');
                        option.value = trainer.id;
                        // Fixed: removed specialty field that doesn't exist
                        const trainerType = trainer.role === 'ADMIN' ? 'Quản trị viên' : 'Huấn luyện viên';
                        option.textContent = `${trainer.full_name} - ${trainerType}`;
                        trainerSelect.appendChild(option);
                    });
                    console.log(`✅ Loaded ${trainers.length} trainers`);
                } else {
                    console.warn('⚠️ No trainers data or empty array:', trainers);
                    trainerSelect.innerHTML += '<option value="" disabled>Không có huấn luyện viên</option>';
                }
                
                // Force re-render of the dropdown
                trainerSelect.dispatchEvent(new Event('change'));
            } else {
                console.error('❌ Trainer select element not found');
            }
        } catch (error) {
            console.error('❌ Error loading trainers:', error);
            this.showAlert('Không thể tải danh sách huấn luyện viên: ' + error.message, 'error');
            this.showManualRefreshOption('trainers');
        }
    }

    async loadMembers() {
        try {
            console.log('🔍 Loading members with token:', this.token?.substring(0, 10) + '...');
            
            const response = await fetch(`${this.API_URL}/members`, {
                headers: {
                    'Authorization': `Bearer ${this.token}`
                }
            });

            console.log('📊 Members response status:', response.status);

            if (!response.ok) {
                if (response.status === 401) {
                    this.showAlert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', 'error');
                    // Show login redirect button instead of auto-redirect
                    this.showLoginRedirect();
                    return;
                }
                throw new Error(`HTTP ${response.status}: Không thể tải danh sách hội viên`);
            }

            const result = await response.json();
            console.log('👥 Members API response:', result);
            
            const members = result.data || result;
            const memberSelect = document.getElementById('memberId');
            
            if (memberSelect) {
                memberSelect.innerHTML = '<option value="">Chọn hội viên</option>';
                
                if (Array.isArray(members) && members.length > 0) {
                    members.forEach(member => {
                        const option = document.createElement('option');
                        option.value = member.id;
                        option.textContent = `${member.full_name} - ${member.phone || 'No phone'}`;
                        memberSelect.appendChild(option);
                    });
                    console.log(`✅ Loaded ${members.length} members`);
                } else {
                    console.warn('⚠️ No members data or empty array:', members);
                    memberSelect.innerHTML += '<option value="" disabled>Không có hội viên</option>';
                }
                
                // Force re-render of the dropdown
                memberSelect.dispatchEvent(new Event('change'));
            } else {
                console.error('❌ Member select element not found');
            }
        } catch (error) {
            console.error('❌ Error loading members:', error);
            this.showAlert('Không thể tải danh sách hội viên: ' + error.message, 'error');
            // Show a manual refresh option
            this.showManualRefreshOption('members');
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

            const result = await response.json();
            console.log('🏢 Facilities API response:', result);
            
            const facilities = result.data || result;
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
                } else {
                    console.warn('⚠️ Facilities data is not an array:', facilities);
                }
            }
        } catch (error) {
            console.error('❌ Error loading facilities:', error);
            // Không hiển thị lỗi vì có thể API chưa có
        }
    }

    validateTimeRange() {
        const startTime = document.getElementById('startTime')?.value;
        const endTime = document.getElementById('endTime')?.value;
        
        if (startTime && endTime) {
            if (startTime >= endTime) {
                this.showAlert('Giờ kết thúc phải sau giờ bắt đầu', 'error');
                return false;
            }
        }
        return true;
    }

    async saveSchedule() {
        if (!this.validateTimeRange()) {
            return;
        }

        const formData = {
            member_id: document.getElementById('memberId')?.value,
            workout_date: document.getElementById('workoutDate')?.value,
            start_time: document.getElementById('startTime')?.value,
            end_time: document.getElementById('endTime')?.value,
            workout_type: document.getElementById('workoutType')?.value,
            trainer_id: document.getElementById('trainerId')?.value || null,
            notes: document.getElementById('notes')?.value
        };

        console.log('📝 Form data:', formData);

        // Validate required fields
        const requiredFields = ['member_id', 'workout_date', 'start_time', 'end_time', 'workout_type'];
        for (const field of requiredFields) {
            if (!formData[field]) {
                this.showAlert(`Vui lòng điền đầy đủ thông tin bắt buộc`, 'error');
                return;
            }
        }

        try {
            console.log('📡 Sending request to:', `${this.API_URL}/workout-schedules`);
            console.log('🔑 Token:', this.token?.substring(0, 10) + '...');

            const response = await fetch(`${this.API_URL}/workout-schedules`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            console.log('📊 Response status:', response.status);
            const responseText = await response.text();
            console.log('📄 Response text:', responseText);

            let result;
            try {
                result = JSON.parse(responseText);
            } catch (e) {
                console.error('❌ Failed to parse JSON response:', e);
                this.showAlert('Lỗi phản hồi từ server', 'error');
                return;
            }

            if (response.ok) {
                this.showAlert('Tạo lịch tập thành công!', 'success');
                
                // Close modal
                const modal = bootstrap.Modal.getInstance(document.getElementById('scheduleModal'));
                if (modal) {
                    modal.hide();
                }
                
                // Reset form
                document.getElementById('scheduleForm')?.reset();
                this.setDefaultDates();
                this.hideAlert();
                
                // Reload schedules
                this.loadSchedules();
            } else {
                this.showAlert(result.message || 'Tạo lịch tập thất bại', 'error');
            }
        } catch (error) {
            console.error('❌ Error saving schedule:', error);
            this.showAlert('Có lỗi xảy ra khi tạo lịch tập: ' + error.message, 'error');
        }
    }

    init() {
        this.checkAuth();
        this.setupEventListeners();
        this.setDefaultDates();
        this.loadSchedules();
        this.loadMembers();
        this.loadTrainers();
        // this.loadFacilities(); // Removed - facility table doesn't exist yet
    }

    checkAuth() {
        if (!this.token) {
            this.showAlert('Vui lòng đăng nhập để sử dụng chức năng này', 'error');
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);
            return false;
        }
        return true;
    }

    setupEventListeners() {
        // Search button
        const searchBtn = document.querySelector('button[onclick="loadSchedules()"]');
        if (searchBtn) {
            searchBtn.addEventListener('click', () => this.loadSchedules());
        }

        // Status filter
        const statusFilter = document.getElementById('statusFilter');
        if (statusFilter) {
            statusFilter.addEventListener('change', () => this.loadSchedules());
        }

        // Date filters
        const dateFrom = document.getElementById('dateFrom');
        const dateTo = document.getElementById('dateTo');
        if (dateFrom && dateTo) {
            dateFrom.addEventListener('change', () => this.loadSchedules());
            dateTo.addEventListener('change', () => this.loadSchedules());
        }

        // Modal form submission
        const saveBtn = document.querySelector('button[onclick="saveSchedule()"]');
        if (saveBtn) {
            saveBtn.addEventListener('click', () => this.saveSchedule());
        }

        // Time validation
        const startTime = document.getElementById('startTime');
        const endTime = document.getElementById('endTime');
        if (startTime && endTime) {
            startTime.addEventListener('change', () => this.validateTimeRange());
            endTime.addEventListener('change', () => this.validateTimeRange());
        }
    }

    setDefaultDates() {
        const today = new Date();
        const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
        
        // Set filter dates
        const dateFrom = document.getElementById('dateFrom');
        const dateTo = document.getElementById('dateTo');
        
        if (dateFrom) {
            dateFrom.value = today.toISOString().split('T')[0];
        }
        if (dateTo) {
            dateTo.value = nextWeek.toISOString().split('T')[0];
        }

        // Set modal form date
        const workoutDate = document.getElementById('workoutDate');
        if (workoutDate) {
            workoutDate.value = today.toISOString().split('T')[0];
            workoutDate.min = today.toISOString().split('T')[0];
        }
    }

    showLoading(show) {
        const loading = document.getElementById('loading');
        if (loading) {
            loading.style.display = show ? 'block' : 'none';
        }
    }

    showLoginRedirect() {
        const alert = document.getElementById('alert');
        const alertMessage = document.getElementById('alertMessage');

        if (alert && alertMessage) {
            alertMessage.innerHTML = `
                Phiên đăng nhập đã hết hạn. 
                <a href="login.html" class="alert-link">Nhấn vào đây để đăng nhập lại</a>
            `;
            alert.className = 'alert alert-warning alert-dismissible fade show';
            alert.style.display = 'block';
        }
    }

    showManualRefreshOption(dataType) {
        const alert = document.getElementById('alert');
        const alertMessage = document.getElementById('alertMessage');

        if (alert && alertMessage) {
            alertMessage.innerHTML = `
                Không thể tải dữ liệu ${dataType}. 
                <button class="btn btn-sm btn-warning ms-2" onclick="location.reload()">
                    <i class="fas fa-sync"></i> Tải lại trang
                </button>
            `;
            alert.className = 'alert alert-danger alert-dismissible fade show';
            alert.style.display = 'block';
        }
    }

    showAlert(message, type = 'info') {
        const alert = document.getElementById('alert');
        const alertMessage = document.getElementById('alertMessage');

        if (alert && alertMessage) {
            alertMessage.textContent = message;
            alert.className = `alert alert-${type === 'error' ? 'danger' : type} alert-dismissible fade show`;
            alert.style.display = 'block';

            // Auto hide after 5 seconds
            setTimeout(() => {
                this.hideAlert();
            }, 5000);
        }
    }

    hideAlert() {
        const alert = document.getElementById('alert');
        if (alert) {
            alert.style.display = 'none';
        }
    }

    async loadSchedules() {
        if (!this.checkAuth()) return;

        this.showLoading(true);

        try {
            const dateFrom = document.getElementById('dateFrom')?.value;
            const dateTo = document.getElementById('dateTo')?.value;
            const status = document.getElementById('statusFilter')?.value || 'all';

            // Build query parameters
            const params = new URLSearchParams();
            if (dateFrom) params.append('date_from', dateFrom);
            if (dateTo) params.append('date_to', dateTo);
            if (status !== 'all') params.append('status', status);
            params.append('page', this.currentPage);
            params.append('limit', this.pageSize);

            const response = await fetch(`${this.API_URL}/workout-schedules?${params}`, {
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error('Không thể tải danh sách lịch tập');
            }

            const result = await response.json();
            const schedules = result.data || result;

            this.displaySchedules(schedules);

        } catch (error) {
            console.error('Error loading schedules:', error);
            this.showAlert('Lỗi khi tải danh sách lịch tập: ' + error.message, 'error');
            this.displayEmptyState();
        } finally {
            this.showLoading(false);
        }
    }

    displaySchedules(schedules) {
        const container = document.getElementById('schedulesContainer');
        const emptyState = document.getElementById('emptyState');

        if (!container) return;

        if (!Array.isArray(schedules) || schedules.length === 0) {
            this.displayEmptyState();
            return;
        }

        // Hide empty state
        if (emptyState) {
            emptyState.style.display = 'none';
        }

        const html = schedules.map(schedule => this.createScheduleCard(schedule)).join('');
        container.innerHTML = html;
    }

    createScheduleCard(schedule) {
        const statusClass = `status-${schedule.status}`;
        const statusText = this.getStatusText(schedule.status);
        const statusColor = this.getStatusColor(schedule.status);

        const workoutDate = new Date(schedule.workout_date);
        const formattedDate = workoutDate.toLocaleDateString('vi-VN');

        return `
            <div class="col-md-6 col-lg-4 mb-4">
                <div class="card schedule-card ${statusClass}">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <h6 class="card-title mb-0">
                                <i class="fas fa-dumbbell"></i> ${schedule.workout_type || 'Không xác định'}
                            </h6>
                            <span class="badge status-badge" style="background-color: ${statusColor}; color: white;">
                                ${statusText}
                            </span>
                        </div>
                        
                        <div class="mb-2">
                            <small class="text-muted">
                                <i class="fas fa-calendar"></i> ${formattedDate}
                            </small>
                        </div>
                        
                        <div class="mb-2">
                            <small class="text-muted">
                                <i class="fas fa-clock"></i> ${schedule.start_time} - ${schedule.end_time}
                            </small>
                        </div>
                        
                        ${schedule.member_name ? `
                            <div class="mb-2">
                                <small class="text-muted">
                                    <i class="fas fa-user"></i> Hội viên: ${schedule.member_name}
                                </small>
                            </div>
                        ` : ''}
                        
                        ${schedule.trainer_name ? `
                            <div class="mb-2">
                                <small class="text-muted">
                                    <i class="fas fa-user-tie"></i> Huấn luyện viên: ${schedule.trainer_name}
                                </small>
                            </div>
                        ` : ''}
                        
                        ${schedule.facility_name ? `
                            <div class="mb-2">
                                <small class="text-muted">
                                    <i class="fas fa-building"></i> ${schedule.facility_name}
                                </small>
                            </div>
                        ` : ''}
                        
                        ${schedule.notes ? `
                            <div class="mb-3">
                                <small class="text-muted">
                                    <i class="fas fa-sticky-note"></i> ${schedule.notes}
                                </small>
                            </div>
                        ` : ''}
                        
                        <div class="d-flex gap-2">
                            ${schedule.status === 'scheduled' ? `
                                <button class="btn btn-sm btn-warning" onclick="scheduleManager.updateScheduleStatus(${schedule.id}, 'confirmed')">
                                    <i class="fas fa-check"></i> Xác nhận
                                </button>
                                <button class="btn btn-sm btn-danger" onclick="scheduleManager.updateScheduleStatus(${schedule.id}, 'cancelled')">
                                    <i class="fas fa-times"></i> Hủy
                                </button>
                            ` : ''}
                            
                            ${schedule.status === 'confirmed' ? `
                                <button class="btn btn-sm btn-success" onclick="scheduleManager.updateScheduleStatus(${schedule.id}, 'completed')">
                                    <i class="fas fa-check-circle"></i> Hoàn thành
                                </button>
                                <button class="btn btn-sm btn-danger" onclick="scheduleManager.updateScheduleStatus(${schedule.id}, 'no_show')">
                                    <i class="fas fa-user-times"></i> Không đến
                                </button>
                            ` : ''}
                            
                            <button class="btn btn-sm btn-info" onclick="scheduleManager.viewScheduleDetails(${schedule.id})">
                                <i class="fas fa-eye"></i> Chi tiết
                            </button>
                        </div>
                    </div>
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

    getStatusColor(status) {
        const colorMap = {
            'scheduled': '#007bff',
            'confirmed': '#17a2b8',
            'completed': '#28a745',
            'cancelled': '#dc3545',
            'no_show': '#ffc107'
        };
        return colorMap[status] || '#6c757d';
    }

    displayEmptyState() {
        const container = document.getElementById('schedulesContainer');
        const emptyState = document.getElementById('emptyState');

        if (container) {
            container.innerHTML = '';
        }

        if (emptyState) {
            emptyState.style.display = 'block';
        }
    }

    async updateScheduleStatus(scheduleId, newStatus) {
        if (!confirm(`Bạn có chắc chắn muốn cập nhật trạng thái lịch tập này?`)) {
            return;
        }

        try {
            const response = await fetch(`${this.API_URL}/workout-schedules/${scheduleId}/status`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status: newStatus })
            });

            if (!response.ok) {
                throw new Error('Không thể cập nhật trạng thái lịch tập');
            }

            this.showAlert('Cập nhật trạng thái thành công!', 'success');
            this.loadSchedules();

        } catch (error) {
            console.error('Error updating schedule status:', error);
            this.showAlert('Lỗi khi cập nhật trạng thái: ' + error.message, 'error');
        }
    }

    viewScheduleDetails(scheduleId) {
        // Redirect to detail page or show modal
        window.location.href = `schedule-detail.html?id=${scheduleId}`;
    }

    showCreateModal() {
        // Show the create modal on the same page
        console.log('🎯 Opening create schedule modal');
        const modalElement = document.getElementById('scheduleModal');
        
        if (!modalElement) {
            console.error('❌ Modal element not found');
            return;
        }
        
        const modal = new bootstrap.Modal(modalElement);
        modal.show();
        
        // Ensure dropdowns are populated when modal opens
        setTimeout(() => {
            this.loadMembers();
            this.loadTrainers();
            this.loadFacilities();
        }, 100);
    }
}

// Initialize the schedule manager
const scheduleManager = new ScheduleManager();

// Global functions for HTML onclick events
function loadSchedules() {
    scheduleManager.loadSchedules();
}

function showCreateModal() {
    scheduleManager.showCreateModal();
}

function hideAlert() {
    scheduleManager.hideAlert();
}

function saveSchedule() {
    scheduleManager.saveSchedule();
}