// Orders Management JavaScript

const API_URL = 'http://localhost:3000/api';
let currentUser = null;
let orders = [];
let currentOrder = null;

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    loadCurrentUser();
    loadOrders();
    setupEventListeners();
    setDefaultDates();
});

function loadCurrentUser() {
    const user = localStorage.getItem('currentUser');
    if (user) {
        currentUser = JSON.parse(user);
        document.getElementById('currentUser').textContent = currentUser.full_name || currentUser.email;
    }
}

function setupEventListeners() {
    // Search
    document.getElementById('orderSearch').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            searchOrders();
        }
    });
    
    document.getElementById('btnNavbarSearch').addEventListener('click', searchOrders);
    
    // Filters
    document.getElementById('statusFilter').addEventListener('change', filterOrders);
    document.getElementById('paymentStatusFilter').addEventListener('change', filterOrders);
    document.getElementById('dateFrom').addEventListener('change', filterOrders);
    document.getElementById('dateTo').addEventListener('change', filterOrders);
}

function setDefaultDates() {
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    
    document.getElementById('dateFrom').value = firstDay.toISOString().split('T')[0];
    document.getElementById('dateTo').value = today.toISOString().split('T')[0];
}

// Load Orders
async function loadOrders(filters = {}) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            alert('Vui lòng đăng nhập trước!');
            window.location.href = 'login.html';
            return;
        }
        const queryParams = new URLSearchParams();
        
        // Add filters
        Object.keys(filters).forEach(key => {
            if (filters[key]) {
                queryParams.append(key, filters[key]);
            }
        });

        const url = `${API_URL}/products/orders?${queryParams.toString()}`;
        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            if (response.status === 401) {
                alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!');
                window.location.href = 'login.html';
                return;
            }
            throw new Error('Không thể tải danh sách đơn hàng');
        }

        const result = await response.json();
        console.log('Orders result:', result);
        
        if (result.success) {
            orders = result.data;
            console.log('Orders loaded:', orders.length);
            renderOrdersTable();
            updateOrderSummary();
        } else {
            console.log('API đơn hàng trả về success=false');
        }
    } catch (error) {
        console.error('Error loading orders:', error);
        alert('Lỗi tải danh sách đơn hàng: ' + error.message);
    }
}

// Render Orders Table
function renderOrdersTable() {
    const tbody = document.getElementById('ordersTableBody');
    tbody.innerHTML = '';

    if (orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="text-center text-muted">Không tìm thấy đơn hàng nào</td></tr>';
        return;
    }

    orders.forEach(order => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${order.order_number}</strong></td>
            <td>${new Date(order.order_date).toLocaleDateString()}</td>
            <td>${order.member_name || 'Khách vãng lai'}</td>
            <td>${order.staff_name}</td>
            <td><strong>${formatCurrency(order.total_amount)}</strong></td>
            <td>${getPaymentMethodText(order.payment_method)}</td>
            <td>
                <span class="badge bg-${getPaymentStatusColor(order.payment_status)}">
                    ${getPaymentStatusText(order.payment_status)}
                </span>
            </td>
            <td>
                <span class="badge bg-${getOrderStatusColor(order.status)}">
                    ${getOrderStatusText(order.status)}
                </span>
            </td>
            <td>
                <button class="btn btn-sm btn-info" onclick="viewOrder(${order.id})" title="View Details">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn btn-sm btn-primary" onclick="updateStatusModal(${order.id})" title="Update Status">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-warning" onclick="printOrder(${order.id})" title="Print Receipt">
                    <i class="fas fa-print"></i>
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// Update Order Summary
function updateOrderSummary() {
    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((sum, order) => {
        const amount = order.total_amount || 0;
        return sum + parseFloat(amount);
    }, 0);
    const pendingOrders = orders.filter(order => order.status === 'PENDING').length;
    const confirmedOrders = orders.filter(order => order.status === 'CONFIRMED').length;
    const completedOrders = orders.filter(order => order.status === 'COMPLETED').length;
    const cancelledOrders = orders.filter(order => order.status === 'CANCELLED').length;
    
    const paidOrders = orders.filter(order => order.payment_status === 'PAID').length;
    const unpaidOrders = orders.filter(order => order.payment_status === 'PENDING').length;
    const cancelledPaymentOrders = orders.filter(order => order.payment_status === 'CANCELLED').length;
    
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    const today = new Date().toISOString().split('T')[0];
    const todayOrders = orders.filter(order => order.order_date.split('T')[0] === today);
    const todayRevenue = todayOrders.reduce((sum, order) => {
        const amount = order.total_amount || 0;
        return sum + parseFloat(amount);
    }, 0);
    
    // Thống kê theo tháng
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const monthOrders = orders.filter(order => {
        const orderDate = new Date(order.order_date);
        return orderDate.getMonth() === currentMonth && orderDate.getFullYear() === currentYear;
    });
    const monthRevenue = monthOrders.reduce((sum, order) => {
        const amount = order.total_amount || 0;
        return sum + parseFloat(amount);
    }, 0);

    // Cập nhật giao diện
    document.getElementById('totalOrders').textContent = totalOrders;
    document.getElementById('totalRevenue').textContent = formatCurrency(totalRevenue);
    document.getElementById('pendingOrders').textContent = pendingOrders;
    document.getElementById('avgOrderValue').textContent = formatCurrency(avgOrderValue);
    
    // Cập nhật thống kê mới
    document.getElementById('confirmedOrders').textContent = confirmedOrders;
    document.getElementById('completedOrders').textContent = completedOrders;
    document.getElementById('cancelledOrders').textContent = cancelledOrders;
    
    // Tính tỷ lệ hoàn thành
    const completionRate = totalOrders > 0 ? Math.round((completedOrders / totalOrders) * 100) : 0;
    document.getElementById('completionRate').textContent = completionRate + '%';
    
    // Thêm thống kê chi tiết vào console để debug
    console.log('Thống kê chi tiết:', {
        'Tổng đơn hàng': totalOrders,
        'Tổng doanh thu': formatCurrency(totalRevenue),
        'Đơn chờ xử lý': pendingOrders,
        'Đơn đã xác nhận': confirmedOrders,
        'Đơn hoàn thành': completedOrders,
        'Đơn đã hủy': cancelledOrders,
        'Đơn đã thanh toán': paidOrders,
        'Đơn chưa thanh toán': unpaidOrders,
        'Doanh thu hôm nay': formatCurrency(todayRevenue),
        'Doanh thu tháng này': formatCurrency(monthRevenue),
        'Giá trị trung bình': formatCurrency(avgOrderValue)
    });
}

// Filter Orders
function filterOrders() {
    const filters = {
        status: document.getElementById('statusFilter').value,
        payment_status: document.getElementById('paymentStatusFilter').value,
        date_from: document.getElementById('dateFrom').value,
        date_to: document.getElementById('dateTo').value
    };

    loadOrders(filters);
}

function resetFilters() {
    document.getElementById('statusFilter').value = '';
    document.getElementById('paymentStatusFilter').value = '';
    setDefaultDates();
    loadOrders();
}

function searchOrders() {
    const searchTerm = document.getElementById('orderSearch').value.toLowerCase();
    
    if (!searchTerm) {
        renderOrdersTable();
        return;
    }

    const filtered = orders.filter(order => 
        order.order_number.toLowerCase().includes(searchTerm) ||
        (order.member_name && order.member_name.toLowerCase().includes(searchTerm)) ||
        (order.staff_name && order.staff_name.toLowerCase().includes(searchTerm))
    );

    renderFilteredOrders(filtered);
}

function renderFilteredOrders(filteredOrders) {
    const tbody = document.getElementById('ordersTableBody');
    tbody.innerHTML = '';

    if (filteredOrders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="text-center text-muted">Không tìm thấy đơn hàng nào</td></tr>';
        return;
    }

    filteredOrders.forEach(order => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${order.order_number}</strong></td>
            <td>${new Date(order.order_date).toLocaleDateString()}</td>
            <td>${order.member_name || 'Khách vãng lai'}</td>
            <td>${order.staff_name}</td>
            <td><strong>${formatCurrency(order.total_amount)}</strong></td>
            <td>${getPaymentMethodText(order.payment_method)}</td>
            <td>
                <span class="badge bg-${getPaymentStatusColor(order.payment_status)}">
                    ${getPaymentStatusText(order.payment_status)}
                </span>
            </td>
            <td>
                <span class="badge bg-${getOrderStatusColor(order.status)}">
                    ${getOrderStatusText(order.status)}
                </span>
            </td>
            <td>
                <button class="btn btn-sm btn-info" onclick="viewOrder(${order.id})" title="View Details">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn btn-sm btn-primary" onclick="updateStatusModal(${order.id})" title="Update Status">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-warning" onclick="printOrder(${order.id})" title="Print Receipt">
                    <i class="fas fa-print"></i>
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// Order Operations
async function viewOrder(orderId) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            alert('Vui lòng đăng nhập trước!');
            window.location.href = 'login.html';
            return;
        }
        const response = await fetch(`${API_URL}/products/orders/${orderId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            if (response.status === 401) {
                alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!');
                window.location.href = 'login.html';
                return;
            }
            throw new Error('Không thể tải chi tiết đơn hàng');
        }

        const result = await response.json();
        if (result.success) {
            currentOrder = result.data;
            showOrderDetails(result.data);
        }
    } catch (error) {
        console.error('Error loading order details:', error);
        alert('Lỗi tải chi tiết đơn hàng: ' + error.message);
    }
}

function showOrderDetails(order) {
    const detailsDiv = document.getElementById('orderDetails');
    
    detailsDiv.innerHTML = `
        <div class="row">
            <div class="col-md-6">
                <h5>Thông tin đơn hàng</h5>
                <table class="table table-sm">
                    <tr><td><strong>Mã đơn hàng:</strong></td><td>${order.order_number}</td></tr>
                    <tr><td><strong>Ngày đặt:</strong></td><td>${new Date(order.order_date).toLocaleString()}</td></tr>
                    <tr><td><strong>Khách hàng:</strong></td><td>${order.member_name || 'Khách vãng lai'}</td></tr>
                    <tr><td><strong>Nhân viên:</strong></td><td>${order.staff_name}</td></tr>
                    <tr><td><strong>Phương thức thanh toán:</strong></td><td>${getPaymentMethodText(order.payment_method)}</td></tr>
                    <tr><td><strong>Trạng thái thanh toán:</strong></td><td>
                        <span class="badge bg-${getPaymentStatusColor(order.payment_status)}">
                            ${getPaymentStatusText(order.payment_status)}
                        </span>
                    </td></tr>
                    <tr><td><strong>Trạng thái đơn hàng:</strong></td><td>
                        <span class="badge bg-${getOrderStatusColor(order.status)}">
                            ${getOrderStatusText(order.status)}
                        </span>
                    </td></tr>
                </table>
            </div>
            <div class="col-md-6">
                <h5>Tổng kết thanh toán</h5>
                <table class="table table-sm">
                    <tr><td><strong>Tạm tính:</strong></td><td class="text-end">${formatCurrency(order.subtotal)}</td></tr>
                    <tr><td><strong>Giảm giá:</strong></td><td class="text-end">${formatCurrency(order.discount_amount)}</td></tr>
                    <tr><td><strong>Thuế:</strong></td><td class="text-end">${formatCurrency(order.tax_amount)}</td></tr>
                    <tr><td><strong>Tổng cộng:</strong></td><td class="text-end h5">${formatCurrency(order.total_amount)}</td></tr>
                </table>
                ${order.notes ? `<p><strong>Ghi chú:</strong> ${order.notes}</p>` : ''}
            </div>
        </div>
        
        <h5 class="mt-4">Sản phẩm trong đơn</h5>
        <div class="table-responsive">
            <table class="table table-sm table-bordered">
                <thead>
                    <tr>
                        <th>Sản phẩm</th>
                        <th>Số lượng</th>
                        <th>Đơn giá</th>
                        <th>Giảm giá</th>
                        <th>Thành tiền</th>
                    </tr>
                </thead>
                <tbody>
                    ${order.items.map(item => `
                        <tr>
                            <td>${item.name}</td>
                            <td>${item.quantity} ${item.unit}</td>
                            <td class="text-end">${formatCurrency(item.unit_price)}</td>
                            <td class="text-end">${formatCurrency(item.discount_amount)}</td>
                            <td class="text-end">${formatCurrency(item.total_price)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;

    const modal = new bootstrap.Modal(document.getElementById('orderModal'));
    modal.show();
}

function updateStatusModal(orderId) {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    currentOrder = order;
    document.getElementById('updateOrderId').value = orderId;
    document.getElementById('orderStatus').value = order.status;
    document.getElementById('paymentStatus').value = order.payment_status;

    const modal = new bootstrap.Modal(document.getElementById('updateStatusModal'));
    modal.show();
}

async function updateOrderStatus() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            alert('Vui lòng đăng nhập trước!');
            window.location.href = 'login.html';
            return;
        }
        const orderId = document.getElementById('updateOrderId').value;
        const newStatus = document.getElementById('orderStatus').value;
        const newPaymentStatus = document.getElementById('paymentStatus').value;
        
        console.log('=== FRONTEND UPDATE STATUS ===');
        console.log('Order ID:', orderId);
        console.log('Status:', newStatus);
        console.log('Payment Status:', newPaymentStatus);
        console.log('Status length:', newStatus?.length);
        console.log('Payment Status length:', newPaymentStatus?.length);
        
        // Validate dữ liệu trước khi gửi
        if (!orderId || isNaN(orderId)) {
            alert('ID đơn hàng không hợp lệ: ' + orderId);
            return;
        }
        
        if (!newStatus) {
            alert('Trạng thái đơn hàng không được để trống');
            return;
        }
        
        if (newStatus.length > 20) {
            alert('Trạng thái đơn hàng quá dài: ' + newStatus + ' (length: ' + newStatus.length + ')');
            return;
        }
        
        const statusData = {
            status: newStatus,
            payment_status: newPaymentStatus
        };
        
        console.log('Status data being sent:', statusData);

        const response = await fetch(`${API_URL}/products/orders/${orderId}/status`, {
            method: 'PUT', // Trở lại PUT cho đúng chuẩn REST
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(statusData)
        });

        if (!response.ok) {
            console.log('Response status:', response.status);
            console.log('Response status text:', response.statusText);
            
            if (response.status === 401) {
                alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!');
                window.location.href = 'login.html';
                return;
            }
            
            let errorData;
            try {
                errorData = await response.json();
                console.error('Lỗi response JSON:', errorData);
            } catch (e) {
                const text = await response.text();
                console.error('Lỗi response text:', text);
                errorData = { error: text };
            }
            
            throw new Error(errorData.error || errorData.message || 'Không thể cập nhật trạng thái đơn hàng');
        }
        const result = await response.json();
        console.log('Kết quả cập nhật:', result);
        if (result.success) {
            alert('Cập nhật trạng thái đơn hàng thành công!');
            const modal = bootstrap.Modal.getInstance(document.getElementById('updateStatusModal'));
            modal.hide();
            loadOrders();
        } else {
            alert('Lỗi: ' + (result.error || result.message || 'Không rõ nguyên nhân'));
        }
    } catch (error) {
        console.error('Error updating order status:', error);
        alert('Lỗi cập nhật trạng thái đơn hàng: ' + error.message);
    }
}

function printOrder(orderId) {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    printReceipt(order);
}

function printReceipt(order) {
    const receiptWindow = window.open('', '_blank', 'width=400,height=600');
    const receiptContent = `
        <html>
        <head><title>Receipt - ${order.order_number}</title></head>
        <body style="font-family: monospace; padding: 20px;">
            <div style="text-align: center; margin-bottom: 20px;">
                <h2>BIÊN LAI GYM</h2>
                <p>Mã đơn: ${order.order_number}</p>
                <p>Ngày: ${new Date(order.order_date).toLocaleString()}</p>
                <p>Nhân viên: ${order.staff_name}</p>
            </div>
            <hr>
            <table style="width: 100%;">
                ${order.items.map(item => `
                    <tr>
                        <td>${item.name}</td>
                        <td style="text-align: right;">${item.quantity} x ${formatCurrency(item.unit_price)}</td>
                        <td style="text-align: right;">${formatCurrency(item.total_price)}</td>
                    </tr>
                `).join('')}
            </table>
            <hr>
            <div style="text-align: right;">
                <p><strong>Tạm tính:</strong> ${formatCurrency(order.subtotal)}</p>
                ${order.discount_amount > 0 ? `<p><strong>Giảm giá:</strong> -${formatCurrency(order.discount_amount)}</p>` : ''}
                ${order.tax_amount > 0 ? `<p><strong>Thuế:</strong> ${formatCurrency(order.tax_amount)}</p>` : ''}
                <p><strong>Tổng cộng:</strong> ${formatCurrency(order.total_amount)}</p>
                <p><strong>Thanh toán:</strong> ${order.payment_method}</p>
            </div>
            <hr>
            <p style="text-align: center; margin-top: 30px;">Cảm ơn quý khách!</p>
        </body>
        </html>
    `;
    
    receiptWindow.document.write(receiptContent);
    receiptWindow.document.close();
    receiptWindow.print();
}

// Utility Functions
function formatCurrency(amount) {
    // Kiểm tra nếu amount không phải là số hoặc là null/undefined
    if (amount === null || amount === undefined || isNaN(amount)) {
        return '0 đ';
    }
    
    // Chuyển đổi sang số và làm tròn
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount)) {
        return '0 đ';
    }
    
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(numAmount);
}

function getOrderStatusColor(status) {
    switch (status) {
        case 'PENDING': return 'warning';
        case 'CONFIRMED': return 'info';
        case 'COMPLETED': return 'success';
        case 'CANCELLED': return 'danger';
        default: return 'secondary';
    }
}

function getOrderStatusText(status) {
    switch (status) {
        case 'PENDING': return 'Chờ xử lý';
        case 'CONFIRMED': return 'Đã xác nhận';
        case 'COMPLETED': return 'Hoàn thành';
        case 'CANCELLED': return 'Đã hủy';
        default: return status || 'Chưa xác định';
    }
}

function getPaymentStatusColor(status) {
    switch (status) {
        case 'PENDING': return 'warning';
        case 'PAID': return 'success';
        case 'CANCELLED': return 'danger';
        case 'REFUNDED': return 'secondary';
        default: return 'secondary';
    }
}

function getPaymentStatusText(status) {
    switch (status) {
        case 'PENDING': return 'Chờ thanh toán';
        case 'PAID': return 'Đã thanh toán';
        case 'CANCELLED': return 'Đã hủy';
        case 'REFUNDED': return 'Đã hoàn tiền';
        default: return status || 'Chưa xác định';
    }
}

function getPaymentMethodText(method) {
    switch (method) {
        case 'CASH': return 'Tiền mặt';
        case 'BANK_TRANSFER': return 'Chuyển khoản';
        case 'CREDIT_CARD': return 'Thẻ tín dụng';
        case 'DEBIT_CARD': return 'Thẻ ghi nợ';
        default: return method || 'Chưa xác định';
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}