const API_URL = "http://localhost:3000/api";
const token = localStorage.getItem("token");
let upgradePlansCache = [];
let currentMembershipForUpgrade = null;

// Admin object for logout functionality
const admin = {
    logout: function () {
        localStorage.removeItem("token");
        window.location.href = "login.html";
    }
};

// Khi mở trang thì load tất cả data
document.addEventListener("DOMContentLoaded", () => {
    checkAuth();
    loadMemberships();
    loadMembers();
    loadPlans();
});

// ======================
//  CHECK LOGIN
// ======================
function checkAuth() {
    if (!token) {
        window.location.href = "login.html";
    }
}

// ======================
//  LOAD MEMBERSHIP LIST
// ======================
async function loadMemberships() {
    try {
        const res = await fetch(`${API_URL}/memberships/all`, {
            headers: { "Authorization": `Bearer ${token}` }
        });

        const list = await res.json();
        if (!res.ok) {
            alert(list.message || "Không tải được danh sách membership!");
            renderMembershipTable([]);
            return;
        }
        const arr = Array.isArray(list) ? list : (Array.isArray(list.data) ? list.data : []);
        renderMembershipTable(arr);
    } catch (err) {
        console.error(err);
        alert("Không tải được danh sách membership!");
    }
}

// ======================
//  RENDER TABLE
// ======================
function renderMembershipTable(list) {
    const body = document.getElementById("membershipTableBody");

    if (!list || list.length === 0) {
        body.innerHTML = `
            <tr>
                <td colspan="8" class="text-center text-muted">No memberships found</td>
            </tr>
        `;
        return;
    }

    body.innerHTML = list.map(m => `
        <tr>
            <td>${m.id}</td>
            <td>${m.member_name}</td>
            <td>${m.plan_name}</td>
            <td>${formatDate(m.start_date)}</td>
            <td>${formatDate(m.end_date)}</td>
            <td>${(m.remaining_sessions === null || m.remaining_sessions === undefined) ? 'Không giới hạn' : m.remaining_sessions}</td>
            <td>
                <span class="badge bg-${checkStatus(m.end_date)}">
                    ${checkStatusText(m.end_date)}
                </span>
            </td>
            <td>
                <button class="btn btn-success btn-sm me-1" onclick="openRenewModal(${m.id})">
                    <i class="fas fa-rotate"></i>
                </button>
                <button class="btn btn-warning btn-sm me-1" onclick="openUpgradeModal(${m.id})">
                    <i class="fas fa-arrow-up"></i>
                </button>
                <button class="btn btn-info btn-sm me-1" onclick="openTransferModal(${m.id})">
                    <i class="fas fa-exchange-alt"></i>
                </button>
                <button class="btn btn-secondary btn-sm me-1" onclick="openTransactionsModal(${m.id})">
                    <i class="fas fa-file-invoice"></i>
                </button>
                <button class="btn btn-danger btn-sm" onclick="deleteMembership(${m.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join("");
}

// ======================
//  STATUS CHECK
// ======================
function checkStatus(endDate) {
    return new Date(endDate) >= new Date() ? "success" : "secondary";
}

function checkStatusText(endDate) {
    return new Date(endDate) >= new Date() ? "ACTIVE" : "EXPIRED";
}

function formatDate(date) {
    return new Date(date).toLocaleDateString("vi-VN");
}

// ======================
//  LOAD MEMBERS
// ======================
async function loadMembers() {
    try {
        const res = await fetch(`${API_URL}/members`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const data = await res.json();
        if (!res.ok) {
            console.error("Load members failed:", data.message || "Unknown error");
            return;
        }
        const select = document.getElementById("assignMember");
        if (!select) {
            console.error("assignMember select element not found");
            return;
        }

        const arr = Array.isArray(data) ? data : (Array.isArray(data.data) ? data.data : []);
        select.innerHTML = arr.map(m => `
            <option value="${m.id}">${m.full_name}</option>
        `).join("");
    } catch (err) {
        console.error("Error loading members:", err);
        // Không alert lỗi để tránh làm phiền người dùng
    }
}

// ======================
//  LOAD PLANS
// ======================
async function loadPlans() {
    const res = await fetch(`${API_URL}/plans`, {
        headers: { "Authorization": `Bearer ${token}` }
    });
    const data = await res.json();
    if (!res.ok) { return; }
    const select = document.getElementById("assignPlan");

    const arr = Array.isArray(data) ? data : (Array.isArray(data.data) ? data.data : []);
    plansCache = arr;
    select.innerHTML = arr.map(p => `
        <option value="${p.id}">${p.name}</option>
    `).join("");
}

// ======================
//  OPEN MODAL
// ======================
function openAssignModal() {
    loadMembers();
    loadPlans();
    const modal = new bootstrap.Modal(document.getElementById("assignModal"));
    modal.show();
    setTimeout(() => {
        const planSel = document.getElementById('assignPlan');
        const promoInput = document.getElementById('assignPromo');
        planSel?.addEventListener('change', updateAssignSummary);
        promoInput?.addEventListener('input', debounce(updateAssignSummary, 300));
        updateAssignSummary();
    }, 100);
}

// ======================
//  RENEW MEMBERSHIP
// ======================
async function renewMembership(id) {
    if (!confirm('Gia hạn gói này?')) return;
    try {
        const res = await fetch(`${API_URL}/memberships/${id}/renew`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
        });
        const data = await res.json();
        if (!res.ok) { alert(data.message || 'Gia hạn thất bại'); return; }
        alert('Gia hạn thành công');
        loadMemberships();
    } catch (err) {
        console.error(err);
        alert('Lỗi server');
    }
}

function getSelectedPlanPrice() {
    const id = document.getElementById('assignPlan')?.value;
    const p = plansCache.find(x => String(x.id) === String(id));
    return p ? Number(p.price || 0) : 0;
}

async function updateAssignSummary() {
    try {
        const original = getSelectedPlanPrice();
        const code = document.getElementById('assignPromo')?.value?.trim();
        document.getElementById('assignSummaryOriginal').textContent = formatCurrency(original);
        if (!code) {
            document.getElementById('assignSummaryDiscount').textContent = formatCurrency(0);
            document.getElementById('assignSummaryPayable').textContent = formatCurrency(original);
            return;
        }
        const res = await fetch(`${API_URL}/promotions/apply`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ code, amount: original, context: 'REGISTER' })
        });
        const data = await res.json();
        const discount = res.ok && data.valid ? Number(data.discount || 0) : 0;
        document.getElementById('assignSummaryDiscount').textContent = formatCurrency(discount);
        document.getElementById('assignSummaryPayable').textContent = formatCurrency(Math.max(0, original - discount));
    } catch (err) {
        document.getElementById('assignSummaryDiscount').textContent = formatCurrency(0);
        document.getElementById('assignSummaryPayable').textContent = formatCurrency(getSelectedPlanPrice());
    }
}

function debounce(fn, ms) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

// ======================
//  UPGRADE MEMBERSHIP
// ======================
function openUpgradeModal(id) {
    document.getElementById('upgradeMembershipId').value = id;
    Promise.all([
        fetch(`${API_URL}/memberships/${id}`, { headers: { 'Authorization': `Bearer ${token}` } }).then(r => r.json()),
        fetch(`${API_URL}/plans`, { headers: { 'Authorization': `Bearer ${token}` } }).then(r => r.json())
    ]).then(([membership, plans]) => {
        currentMembershipForUpgrade = membership;
        upgradePlansCache = Array.isArray(plans) ? plans : (Array.isArray(plans.data) ? plans.data : []);
        const select = document.getElementById('upgradePlan');
        select.innerHTML = upgradePlansCache.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
        select.onchange = updateUpgradeCalculation;
        updateUpgradeCalculation();
        const modal = new bootstrap.Modal(document.getElementById('upgradeModal'));
        modal.show();
    }).catch(() => {
        alert('Không tải được dữ liệu nâng cấp');
    });
}

function updateUpgradeCalculation() {
    try {
        const select = document.getElementById('upgradePlan');
        const planId = parseInt(select.value);
        const selected = upgradePlansCache.find(p => p.id == planId);
        if (!currentMembershipForUpgrade || !selected) return;
        const msPerDay = 24 * 60 * 60 * 1000;
        const now = new Date();
        const end = new Date(currentMembershipForUpgrade.end_date);
        const remainingDays = Math.max(0, Math.ceil((end - now) / msPerDay));
        const oldDuration = currentMembershipForUpgrade.duration_days || 0;
        const oldPrice = currentMembershipForUpgrade.plan_price || 0;
        const creditRatio = oldDuration > 0 ? (remainingDays / oldDuration) : 0;
        const credit = Math.min(1, Math.max(0, creditRatio)) * oldPrice;
        const newPrice = selected.price || 0;
        const payable = Math.max(0, newPrice - credit);
        document.getElementById('upgradeSummaryOld').textContent = formatCurrency(oldPrice);
        document.getElementById('upgradeSummaryRemaining').textContent = `${remainingDays} ngày`;
        document.getElementById('upgradeSummaryCredit').textContent = formatCurrency(credit);
        document.getElementById('upgradeSummaryNew').textContent = formatCurrency(newPrice);
        document.getElementById('upgradeSummaryPayable').textContent = formatCurrency(payable);
    } catch { }
}

async function submitUpgrade() {
    const id = document.getElementById('upgradeMembershipId').value;
    const new_plan_id = document.getElementById('upgradePlan').value;
    const payment_method = document.getElementById('upgradePayment').value;
    const promo_code = document.getElementById('upgradePromo').value?.trim();
    if (!new_plan_id) { alert('Vui lòng chọn gói mới'); return; }

    try {
        // Nếu là thanh toán VNPAY, cần xử lý đặc biệt
        if (payment_method === 'vnpay') {
            // Lấy thông tin plan để lấy giá tiền
            const planResponse = await fetch(`${API_URL}/plans`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const plansData = await planResponse.json();
            const plans = Array.isArray(plansData) ? plansData : (Array.isArray(plansData.data) ? plansData.data : []);
            const selectedPlan = plans.find(p => String(p.id) === String(new_plan_id));

            if (!selectedPlan) {
                alert('Không tìm thấy thông tin gói tập');
                return;
            }

            // Tính toán số tiền cần thanh toán (có thể có mã giảm giá)
            let amount = selectedPlan.price || 0;
            if (promo_code) {
                const promoResponse = await fetch(`${API_URL}/promotions/apply`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                    body: JSON.stringify({ code: promo_code, amount: amount, context: 'UPGRADE' })
                });
                const promoData = await promoResponse.json();
                if (promoResponse.ok && promoData.valid) {
                    amount = Math.max(0, amount - (promoData.discount || 0));
                }
            }

            // Tạo payment URL qua VNPAY
            const paymentResponse = await fetch(`${API_URL}/payments/vnpay/create`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    membership_id: parseInt(id),
                    plan_id: parseInt(new_plan_id),
                    amount: amount,
                    type: 'UPGRADE'
                })
            });

            const paymentData = await paymentResponse.json();

            if (!paymentResponse.ok) {
                alert(paymentData.message || "Lỗi tạo thanh toán VNPAY");
                return;
            }

            // Mở URL thanh toán VNPAY trong tab mới
            window.open(paymentData.payment_url, '_blank');

            // Thông báo cho người dùng
            alert(`Đang chuyển hướng đến trang thanh toán VNPAY...\nSố tiền: ${formatCurrency(amount)}\nVui lòng hoàn tất thanh toán và quay lại đây.`);

            // Đóng modal
            bootstrap.Modal.getInstance(document.getElementById('upgradeModal')).hide();

            // Load lại danh sách sau khi thanh toán
            setTimeout(() => {
                loadMemberships();
            }, 3000);

            return;
        }

        // Xử lý thanh toán thông thường (tiền mặt/chuyển khoản)
        const res = await fetch(`${API_URL}/memberships/${id}/upgrade`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ new_plan_id, payment_method, promo_code })
        });
        const data = await res.json();
        if (!res.ok) { alert(data.message || 'Nâng cấp thất bại'); return; }
        alert(`Nâng cấp thành công. Số tiền cần thu: ${formatCurrency(data.payable_amount || 0)}`);
        bootstrap.Modal.getInstance(document.getElementById('upgradeModal')).hide();
        loadMemberships();
    } catch (err) {
        console.error(err);
        alert('Lỗi server');
    }
}

// ======================
//  TRANSFER MEMBERSHIP
// ======================
function openTransferModal(id) {
    document.getElementById('transferMembershipId').value = id;
    loadMembersForTransfer();
    const modal = new bootstrap.Modal(document.getElementById('transferModal'));
    modal.show();
}

async function loadMembersForTransfer() {
    try {
        const res = await fetch(`${API_URL}/members`, { headers: { 'Authorization': `Bearer ${token}` } });
        if (!res.ok) {
            console.error("Load members for transfer failed:", res.status);
            return;
        }
        const members = await res.json();
        const select = document.getElementById('transferMember');
        if (!select) {
            console.error("transferMember select element not found");
            return;
        }

        const arr = Array.isArray(members) ? members : (Array.isArray(members.data) ? members.data : []);
        select.innerHTML = arr.map(m => `<option value="${m.id}">${m.full_name}</option>`).join('');
    } catch (err) {
        console.error("Error loading members for transfer:", err);
    }
}

async function submitTransfer() {
    const id = document.getElementById('transferMembershipId').value;
    const new_member_id = document.getElementById('transferMember').value;
    if (!new_member_id) { alert('Vui lòng chọn hội viên'); return; }
    try {
        const res = await fetch(`${API_URL}/memberships/${id}/transfer`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ new_member_id, transfer_fee: document.getElementById('transferFee').value })
        });
        const data = await res.json();
        if (!res.ok) { alert(data.message || 'Chuyển nhượng thất bại'); return; }
        alert(`Chuyển nhượng thành công. Phí thu: ${formatCurrency(data.payable_amount || 0)}`);
        bootstrap.Modal.getInstance(document.getElementById('transferModal')).hide();
        loadMemberships();
    } catch (err) {
        console.error(err);
        alert('Lỗi server');
    }
}

function openRenewModal(id) {
    document.getElementById('renewMembershipId').value = id;
    new bootstrap.Modal(document.getElementById('renewModal')).show();
}

async function submitRenew() {
    const id = document.getElementById('renewMembershipId').value;
    const payment_method = document.getElementById('renewPayment').value;
    const promo_code = document.getElementById('renewPromo').value?.trim();
    try {
        const res = await fetch(`${API_URL}/memberships/${id}/renew`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ payment_method, promo_code })
        });
        const data = await res.json();
        if (!res.ok) { alert(data.message || 'Gia hạn thất bại'); return; }
        alert(`Gia hạn thành công. Số tiền cần thu: ${formatCurrency(data.payable_amount || 0)}`);
        bootstrap.Modal.getInstance(document.getElementById('renewModal')).hide();
        loadMemberships();
    } catch (err) {
        console.error(err);
        alert('Lỗi server');
    }
}

function formatCurrency(n) {
    try { return Number(n).toLocaleString('vi-VN', { style: 'currency', currency: 'VND' }); } catch { return n; }
}

// ======================
//  ASSIGN MEMBERSHIP
// ======================
async function assignMembership() {
    const member_id = document.getElementById("assignMember").value;
    const plan_id = document.getElementById("assignPlan").value;
    const payment_method = document.getElementById("assignPayment").value;
    const promo_code = document.getElementById("assignPromo").value?.trim();

    if (!member_id || !plan_id || !payment_method) {
        alert("Vui lòng chọn đầy đủ thông tin!");
        return;
    }

    try {
        // Nếu là thanh toán VNPAY, cần xử lý đặc biệt
        if (payment_method === 'vnpay') {
            // Lấy thông tin plan để lấy giá tiền
            const planResponse = await fetch(`${API_URL}/plans`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const plansData = await planResponse.json();
            const plans = Array.isArray(plansData) ? plansData : (Array.isArray(plansData.data) ? plansData.data : []);
            const selectedPlan = plans.find(p => String(p.id) === String(plan_id));

            if (!selectedPlan) {
                alert('Không tìm thấy thông tin gói tập');
                return;
            }

            // Tính toán số tiền cần thanh toán (có thể có mã giảm giá)
            let amount = selectedPlan.price || 0;
            if (promo_code) {
                const promoResponse = await fetch(`${API_URL}/promotions/apply`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                    body: JSON.stringify({ code: promo_code, amount: amount, context: 'REGISTER' })
                });
                const promoData = await promoResponse.json();
                if (promoResponse.ok && promoData.valid) {
                    amount = Math.max(0, amount - (promoData.discount || 0));
                }
            }

            // Tạo payment URL qua VNPAY
            const paymentResponse = await fetch(`${API_URL}/payments/vnpay/create`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    member_id: parseInt(member_id),
                    plan_id: parseInt(plan_id),
                    amount: amount
                })
            });

            const paymentData = await paymentResponse.json();

            if (!paymentResponse.ok) {
                alert(paymentData.message || "Lỗi tạo thanh toán VNPAY");
                return;
            }

            // Mở URL thanh toán VNPAY trong tab mới
            window.open(paymentData.payment_url, '_blank');

            // Thông báo cho người dùng
            alert(`Đang chuyển hướng đến trang thanh toán VNPAY...\nSố tiền: ${formatCurrency(amount)}\nVui lòng hoàn tất thanh toán và quay lại đây.`);

            // Đóng modal
            bootstrap.Modal.getInstance(document.getElementById("assignModal")).hide();

            // Load lại danh sách sau khi thanh toán
            setTimeout(() => {
                loadMemberships();
            }, 3000);

            return;
        }

        // Xử lý thanh toán thông thường (tiền mặt/chuyển khoản)
        const res = await fetch(`${API_URL}/memberships/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ member_id, plan_id, payment_method, promo_code })
        });

        const data = await res.json();

        if (!res.ok) {
            alert(data.message || "Lỗi server");
            return;
        }

        const uiPay = document.getElementById('assignSummaryPayable')?.textContent || '';
        const backendPay = Number(data.payable_amount || 0);
        alert(`Mua gói tập thành công. Số tiền cần thu: ${uiPay || formatCurrency(backendPay)}`);

        bootstrap.Modal.getInstance(document.getElementById("assignModal")).hide();

        loadMemberships(); // Load lại bảng

    } catch (err) {
        console.error(err);
        alert("Lỗi server");
    }
}

// ======================
//  DELETE MEMBERSHIP
// ======================
function deleteMembership(id) {
    if (!confirm('Bạn có chắc muốn xoá đăng ký này?')) return;
    (async () => {
        try {
            const res = await fetch(`${API_URL}/memberships/${id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            const data = await res.json();
            if (!res.ok) {
                alert(data.message || 'Xoá thất bại');
                return;
            }
            alert('Xoá đăng ký thành công');
            loadMemberships();
        } catch (err) {
            console.error(err);
            alert('Lỗi server');
        }
    })();
}

async function openTransactionsModal(id) {
    try {
        const res = await fetch(`${API_URL}/memberships/${id}/transactions`, { headers: { 'Authorization': `Bearer ${token}` } });
        const list = await res.json();
        const body = document.getElementById('transactionsTableBody');
        const arr = Array.isArray(list) ? list : [];
        body.innerHTML = arr.length ? arr.map(t => {
            const statusRaw = t.status || 'PENDING';
            const badge = statusRaw === 'PAID' ? 'success' : (statusRaw === 'FAILED' ? 'danger' : 'secondary');
            const statusText = statusRaw === 'PAID' ? 'Đã thu' : (statusRaw === 'FAILED' ? 'Thất bại' : 'Chờ thu');
            return `
            <tr>
                <td>${t.id}</td>
                <td>${t.type}</td>
                <td>${formatCurrency(t.amount)}</td>
                <td>${t.payment_method || ''}</td>
                <td><span class="badge bg-${badge}">${statusText}</span></td>
                <td>${new Date(t.created_at).toLocaleString('vi-VN')}</td>
                <td>
                    <button class="btn btn-sm btn-outline-success me-1" onclick="updateTransactionStatus(${t.id}, 'PAID')">Đã thu</button>
                    <button class="btn btn-sm btn-outline-secondary me-1" onclick="updateTransactionStatus(${t.id}, 'PENDING')">Chờ thu</button>
                    <button class="btn btn-sm btn-outline-danger" onclick="updateTransactionStatus(${t.id}, 'FAILED')">Thất bại</button>
                </td>
            </tr>
        `}).join('') : `<tr><td colspan="5" class="text-center text-muted">Không có giao dịch</td></tr>`;
        new bootstrap.Modal(document.getElementById('transactionsModal')).show();
    } catch (err) {
        alert('Không tải được giao dịch');
    }
}

async function updateTransactionStatus(id, status) {
    try {
        const res = await fetch(`${API_URL}/memberships/transactions/${id}/status`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });
        const data = await res.json();
        if (!res.ok) { alert(data.message || 'Cập nhật thất bại'); return; }
        openTransactionsModal(data.transaction.membership_id);
    } catch (err) {
        alert('Không cập nhật được trạng thái');
    }
}
