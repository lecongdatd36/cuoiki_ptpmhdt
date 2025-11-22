// =============================
//  ADMIN DASHBOARD JAVASCRIPT
//  FULL VERSION (INCLUDES MEMBERSHIP UI)
// =============================
class AdminDashboard {
    constructor() {
        this.apiUrl = 'http://localhost:3000/api';
        this.token = localStorage.getItem('token');
        this.userRole = localStorage.getItem('role');
        this.currentUser = JSON.parse(localStorage.getItem('user') || '{}');

        this.init();
    }

    // =============================
    init() {
        this.checkAuthentication();
        this.setupEventListeners();

        const path = window.location.pathname.toLowerCase();
        if (path.includes("index.html") || path.endsWith("/")) {
            this.loadDashboardData();
        }
    }

    // =============================
    //  AUTH CHECK
    // =============================
    checkAuthentication() {
        if (!this.token) {
            window.location.href = "login.html";
            return;
        }

        const userInfo = document.querySelector('.navbar-nav .nav-item.dropdown a');
        if (userInfo) {
            userInfo.innerHTML = `<i class="fas fa-user fa-fw"></i> ${this.currentUser.full_name || this.currentUser.email}`;
        }

        const userRoleElement = document.getElementById("userRole");
        if (userRoleElement) {
            userRoleElement.textContent = this.userRole || "Không xác định";
        }
    }

    // =============================
    //  EVENT LISTENERS
    // =============================
    setupEventListeners() {
        const logoutBtn = document.querySelector(".dropdown-item[href='#!']");
        if (logoutBtn) {
            logoutBtn.addEventListener("click", (e) => {
                e.preventDefault();
                this.logout();
            });
        }

        this.setupNavigation();
    }

    setupNavigation() {
        const navLinks = document.querySelectorAll(".sb-sidenav-menu .nav-link");

        navLinks.forEach(link => {
            link.addEventListener("click", (e) => {
                const href = link.getAttribute("href");
                if (!href) return;

                if (href.includes("members.html")) this.loadMembersPage();
                if (href.includes("staff.html")) this.loadStaffPage();
                if (href.includes("plans.html")) this.loadPlansPage();
                if (href.includes("memberships.html")) this.loadMembershipsPage(); // <-- ADD HERE
                if (href.includes("statistics.html")) this.loadStatisticsPage();
                if (href.includes("index.html")) this.loadDashboard();
            });
        });
    }

    // =============================
    //  API REQUEST
    // =============================
    async makeRequest(endpoint, method = "GET", data = null) {
        const options = {
            method,
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${this.token}`
            }
        };

        if (data) options.body = JSON.stringify(data);

        try {
            const response = await fetch(`${this.apiUrl}${endpoint}`, options);
            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Request failed");
            }

            return result;
        } catch (error) {
            console.error("API Error:", error);
            this.showAlert("danger", error.message ? (error.message === 'Access denied!' ? 'Không có quyền truy cập!' : error.message) : 'Lỗi kết nối máy chủ');
        }
    }

    // =============================
    //  ALERT MESSAGE
    // =============================
    showAlert(type, message) {
        const alertDiv = document.createElement("div");
        alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
        alertDiv.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;

        const mainContent = document.querySelector("#layoutSidenav_content main");
        if (mainContent) mainContent.prepend(alertDiv);

        setTimeout(() => alertDiv.remove(), 5000);
    }

    // =============================
    //  DASHBOARD
    // =============================
    async loadDashboardData() {
        try {
            const [members, staff, plans, stats] = await Promise.all([
                this.makeRequest("/members"),
                this.makeRequest("/staff"),
                this.makeRequest("/plans"),
                this.makeRequest("/statistics/dashboard")
            ]);

            this.updateDashboardStats(members.length, staff.length, plans.length);
            
            // Update revenue stats
            if (stats && stats.data) {
                document.getElementById("todayRevenue").textContent = this.formatCurrency(stats.data.today_revenue || 0);
                document.getElementById("monthRevenue").textContent = this.formatCurrency(stats.data.month_revenue || 0);
            }
        } catch (error) {
            console.log("Dash load error", error);
        }
    }

    updateDashboardStats(members, staff, plans) {
        document.querySelector(".card.bg-primary h5").textContent = members;
        document.querySelector(".card.bg-warning h5").textContent = staff;
        document.querySelector(".card.bg-success h5").textContent = plans;
    }

    formatCurrency(amount) {
        if (typeof amount !== 'number') amount = parseFloat(amount) || 0;
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(amount);
    }

    // =============================
    //  MEMBERS
    // =============================
    async loadMembersPage() {
        const members = await this.makeRequest("/members");
        this.renderMembersTable(members);
    }

    renderMembersTable(members) {
        const body = document.getElementById("membersTableBody");
        if (!body) return;

        if (!members.length) {
            body.innerHTML = `<tr><td colspan="6" class="text-center">Không có hội viên nào</td></tr>`;
            return;
        }

        body.innerHTML = members.map(m => `
            <tr>
                <td>${m.id}</td>
                <td>${m.full_name}</td>
                <td>${m.email}</td>
                <td>${m.phone || "Chưa có"}</td>
                <td><span class="badge bg-${m.status?.toLowerCase() === "active" ? "success" : "secondary"}">${m.status === 'active' ? 'Hoạt động' : 'Ngừng'}</span></td>
                <td>
                    <button class="btn btn-warning btn-sm" onclick="admin.editMember(${m.id})"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-danger btn-sm" onclick="admin.deleteMember(${m.id})"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `).join("");

        if (typeof DataTable !== "undefined") new DataTable("#membersTable");
    }

    // =============================
    //  STAFF
    // =============================
    async loadStaffPage() {
        if (this.userRole !== "ADMIN") {
            this.showAlert("danger", "Access denied!");
            return;
        }

        const staff = await this.makeRequest("/staff");
        this.renderStaffTable(staff);
    }

    renderStaffTable(list) {
        const body = document.getElementById("staffTableBody");
        if (!body) return;

        if (!list.length) {
            body.innerHTML = `<tr><td colspan="6" class="text-center">Không có nhân viên nào</td></tr>`;
            return;
        }

        body.innerHTML = list.map(s => `
            <tr>
                <td>${s.id}</td>
                <td>${s.full_name}</td>
                <td>${s.email}</td>
                <td>${s.phone || "Chưa có"}</td>
                <td><span class="badge bg-${s.status?.toLowerCase() === "active" ? "success" : "secondary"}">${s.status === 'active' ? 'Hoạt động' : 'Ngừng'}</span></td>
                <td>
                    <button class="btn btn-warning btn-sm" onclick="admin.editStaff(${s.id})"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-danger btn-sm" onclick="admin.deleteStaff(${s.id})"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `).join("");

        if (typeof DataTable !== "undefined") new DataTable("#staffTable");
    }

    // =============================
    //  PLANS
    // =============================
    async loadPlansPage() {
        const plans = await this.makeRequest("/plans");
        this.renderPlansTable(plans);
    }

    renderPlansTable(plans) {
        const body = document.getElementById("plansTableBody");
        if (!body) return;

        if (!plans.length) {
            body.innerHTML = `<tr><td colspan="7" class="text-center">Không có gói tập nào</td></tr>`;
            return;
        }

        body.innerHTML = plans.map(p => `
            <tr>
                <td>${p.id}</td>
                <td>${p.name}</td>
                <td>${p.price}</td>
                <td>${p.duration_days}</td>
                <td>${p.sessions_limit || "Không giới hạn"}</td>
                <td>${p.description || "Chưa có"}</td>
                <td>
                    <button class="btn btn-warning btn-sm" onclick="admin.editPlan(${p.id})"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-danger btn-sm" onclick="admin.deletePlan(${p.id})"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `).join("");

        if (typeof DataTable !== "undefined") new DataTable("#plansTable");
    }

    // =============================
    //  MEMBERSHIPS (NEW)
    // =============================
    async loadMembershipsPage() {
        const list = await this.makeRequest("/memberships/all");
        this.renderMembershipTable(list);
    }

    renderMembershipTable(list) {
        const body = document.getElementById("membershipTableBody");
        if (!body) return;

        if (!list || !list.length) {
            body.innerHTML = `<tr><td colspan="8" class="text-center">Không có đăng ký nào</td></tr>`;
            return;
        }

        body.innerHTML = list.map(m => `
        <tr>
            <td>${m.id}</td>
            <td>${m.member_name}</td>
            <td>${m.plan_name}</td>
            <td>${m.start_date?.slice(0, 10)}</td>
            <td>${m.end_date?.slice(0, 10)}</td>
            <td>${m.remaining_sessions ?? "∞"}</td>
            <td>
                <span class="badge bg-${m.status === "ACTIVE" ? "success" : "secondary"}">
                    ${m.status === 'ACTIVE' ? 'Hoạt động' : 'Ngừng'}
                </span>
            </td>
            <td>
                <button class="btn btn-info btn-sm" onclick="admin.viewMembershipDetail(${m.id})">
                    <i class="fas fa-eye"></i>
                </button>
            </td>
        </tr>
    `).join("");

        if (typeof DataTable !== "undefined") new DataTable("#membershipTable");
    }

    viewMembershipDetail(id) {
        alert("Xem chi tiết đăng ký gói, ID: " + id);
    }

    // =============================
    //  OTHER
    // =============================
    loadDashboard() {
        window.location.href = "index.html";
    }

    loadStatisticsPage() {
        window.location.href = "statistics.html";
    }

    logout() {
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        localStorage.removeItem("user");

        window.location.href = "login.html";
    }

    // Member and Staff management functions are implemented in their respective HTML pages
    // Staff functions are implemented below - these work for staff.html page
    addStaff() {
        const form = document.getElementById("staffForm");
        if (!form) return;
        document.getElementById("staffModalLabel").textContent = "Thêm nhân viên";
        document.getElementById("staffFullName").value = "";
        document.getElementById("staffEmail").value = "";
        document.getElementById("staffPhone").value = "";
        document.getElementById("staffRole").value = "STAFF";
        document.getElementById("staffStatus").value = "active";
        const passGroup = document.getElementById("staffPasswordGroup");
        const passInput = document.getElementById("staffPassword");
        passGroup.style.display = "block";
        passInput.value = "";
        form.onsubmit = async (e) => {
            e.preventDefault();
            const full_name = document.getElementById("staffFullName").value.trim();
            const email = document.getElementById("staffEmail").value.trim();
            const phone = document.getElementById("staffPhone").value.trim();
            const role = document.getElementById("staffRole").value;
            const status = document.getElementById("staffStatus").value;
            const password = document.getElementById("staffPassword").value;
            if (!full_name || !email || !password) {
                this.showAlert("danger", "Vui lòng nhập đầy đủ họ tên, email và mật khẩu");
                return;
            }
            const res = await this.makeRequest("/staff", "POST", { full_name, email, phone, password, role, status });
            if (res) {
                this.showAlert("success", "Tạo nhân viên thành công");
                bootstrap.Modal.getInstance(document.getElementById("staffModal")).hide();
                this.loadStaffPage();
            }
        };
        new bootstrap.Modal(document.getElementById("staffModal")).show();
    }
    
    editStaff(id) {
        const form = document.getElementById("staffForm");
        if (!form) return;
        this.makeRequest(`/staff/${id}`, "GET").then(s => {
            if (!s) return;
            document.getElementById("staffModalLabel").textContent = "Sửa nhân viên";
            document.getElementById("staffFullName").value = s.full_name || "";
            document.getElementById("staffEmail").value = s.email || "";
            document.getElementById("staffPhone").value = s.phone || "";
            document.getElementById("staffRole").value = s.role || "STAFF";
            document.getElementById("staffStatus").value = s.status || "active";
            const passGroup = document.getElementById("staffPasswordGroup");
            const passInput = document.getElementById("staffPassword");
            passGroup.style.display = "block";
            passInput.value = "";
            form.onsubmit = async (e) => {
                e.preventDefault();
                const full_name = document.getElementById("staffFullName").value.trim();
                const phone = document.getElementById("staffPhone").value.trim();
                const role = document.getElementById("staffRole").value;
                const status = document.getElementById("staffStatus").value;
                const password = document.getElementById("staffPassword").value;
                const payload = { full_name, phone, role, status };
                if (password) payload.password = password;
                const res = await this.makeRequest(`/staff/${id}`, "PUT", payload);
                if (res) {
                    this.showAlert("success", "Cập nhật nhân viên thành công");
                    bootstrap.Modal.getInstance(document.getElementById("staffModal")).hide();
                    this.loadStaffPage();
                }
            };
            new bootstrap.Modal(document.getElementById("staffModal")).show();
        });
    }
    
    deleteStaff(id) {
        if (!confirm("Bạn có chắc muốn xoá nhân viên này?")) return;
        this.makeRequest(`/staff/${id}`, "DELETE").then(res => {
            if (res) {
                this.showAlert("success", "Đã xoá nhân viên");
                this.loadStaffPage();
            }
        });
    }

    addPlan() {
        // Reset form
        const form = document.getElementById("planForm");
        form.reset();
        document.getElementById("planModalLabel").textContent = "Thêm gói tập mới";
        // Remove previous event
        form.onsubmit = null;
        form.addEventListener('submit', async function handler(e) {
            e.preventDefault();
            form.removeEventListener('submit', handler); // Remove after first submit
            const name = document.getElementById("planName").value;
            const price = parseFloat(document.getElementById("planPrice").value);
            const duration_days = parseInt(document.getElementById("planDuration").value);
            const sessions_limit = document.getElementById("planSessions").value ? parseInt(document.getElementById("planSessions").value) : null;
            const description = document.getElementById("planDescription").value;
            const res = await window.admin.makeRequest("/plans", "POST", { name, price, duration_days, sessions_limit, description });
            if (res) {
                window.admin.showAlert("success", "Thêm gói tập thành công!");
                bootstrap.Modal.getInstance(document.getElementById("planModal")).hide();
                window.admin.loadPlansPage();
            }
        });
        new bootstrap.Modal(document.getElementById("planModal")).show();
    }

    editPlan(id) {
        this.makeRequest(`/plans/${id}`, "GET").then(plan => {
            if (!plan) return;
            document.getElementById("planModalLabel").textContent = "Sửa gói tập";
            document.getElementById("planName").value = plan.name;
            document.getElementById("planPrice").value = plan.price;
            document.getElementById("planDuration").value = plan.duration_days;
            document.getElementById("planSessions").value = plan.sessions_limit ?? "";
            document.getElementById("planDescription").value = plan.description ?? "";
            document.getElementById("planForm").onsubmit = async (e) => {
                e.preventDefault();
                const name = document.getElementById("planName").value;
                const price = parseFloat(document.getElementById("planPrice").value);
                const duration_days = parseInt(document.getElementById("planDuration").value);
                const sessions_limit = document.getElementById("planSessions").value ? parseInt(document.getElementById("planSessions").value) : null;
                const description = document.getElementById("planDescription").value;
                const res = await this.makeRequest(`/plans/${id}`, "PUT", { name, price, duration_days, sessions_limit, description });
                if (res) {
                    this.showAlert("success", "Cập nhật gói tập thành công!");
                    bootstrap.Modal.getInstance(document.getElementById("planModal")).hide();
                    this.loadPlansPage();
                }
            };
            new bootstrap.Modal(document.getElementById("planModal")).show();
        });
    }

    deletePlan(id) {
        if (!confirm("Bạn có chắc muốn xoá gói tập này?")) return;
        this.makeRequest(`/plans/${id}`, "DELETE").then(res => {
            if (res) {
                this.showAlert("success", "Đã xoá gói tập!");
                this.loadPlansPage();
            }
        });
    }
}

// =============================
document.addEventListener("DOMContentLoaded", () => {
    window.admin = new AdminDashboard();
});
