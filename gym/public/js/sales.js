// POS Sales JavaScript

const API_URL = 'http://localhost:3000/api';
let currentUser = null;
let products = [];
let categories = [];
let members = [];
let cart = [];
let currentEditingItem = null;

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    loadCurrentUser();
    loadProducts();
    loadCategories();
    loadMembers();
    setupEventListeners();
});

function loadCurrentUser() {
    const user = localStorage.getItem('currentUser');
    if (user) {
        currentUser = JSON.parse(user);
        document.getElementById('currentUser').textContent = currentUser.full_name || currentUser.email;
    }
}

function setupEventListeners() {
    // Product search
    document.getElementById('productSearch').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            searchProducts();
        }
    });
    
    document.getElementById('btnNavbarSearch').addEventListener('click', searchProducts);
    
    // Category filter
    document.getElementById('categoryFilter').addEventListener('change', filterProductsByCategory);
    
    // Cart discount
    document.getElementById('discountAmount').addEventListener('input', updateCartTotal);
}

// Load Data
async function loadProducts() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            alert('Vui lòng đăng nhập trước!');
            window.location.href = 'login.html';
            return;
        }
        const response = await fetch(`${API_URL}/products`, {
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
            throw new Error('Failed to load products');
        }

        const result = await response.json();
        if (result.success) {
            products = result.data.filter(p => p.status === 'ACTIVE' && p.stock_quantity > 0);
            renderProductsGrid();
        }
    } catch (error) {
        console.error('Lỗi tải sản phẩm:', error);
        alert('Lỗi tải danh sách sản phẩm: ' + error.message);
    }
}

async function loadCategories() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            return; // handled by loadProducts
        }
        const response = await fetch(`${API_URL}/products/categories`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            if (response.status === 401) {
                return; // handled by loadProducts
            }
            throw new Error('Failed to load categories');
        }

        const result = await response.json();
        if (result.success) {
            categories = result.data;
            renderCategoryFilter();
        }
    } catch (error) {
        console.error('Lỗi tải danh mục:', error);
        alert('Lỗi tải danh mục: ' + error.message);
    }
}

async function loadMembers() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            return; // handled by loadProducts
        }
        const response = await fetch(`${API_URL}/members`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            if (response.status === 401) {
                return; // handled by loadProducts
            }
            throw new Error('Failed to load members');
        }

        const result = await response.json();
        if (result.success) {
            members = result.data; // Hiển thị tất cả members không lọc theo status
            renderMemberSelect();
        }
    } catch (error) {
        console.error('Lỗi tải danh sách hội viên:', error);
        alert('Lỗi tải danh sách hội viên: ' + error.message);
    }
}

// Render UI
function renderProductsGrid(productsToRender = products) {
    const grid = document.getElementById('productsGrid');
    grid.innerHTML = '';

    if (productsToRender.length === 0) {
        grid.innerHTML = '<div class="col-12"><p class="text-muted text-center">No products found</p></div>';
        return;
    }

    productsToRender.forEach(product => {
        const card = document.createElement('div');
        card.className = 'col-md-4 col-lg-3 mb-3';
        card.innerHTML = `
            <div class="card product-card h-100" onclick="selectProduct(${product.id})">
                <img src="${product.image_url || 'https://via.placeholder.com/200x150?text=No+Image'}" 
                     class="product-image" alt="${product.name}">
                <div class="card-body">
                    <h6 class="card-title">${product.name}</h6>
                    <p class="card-text">
                        <strong>${formatCurrency(product.price)}</strong><br>
                        <small class="text-muted">Stock: ${product.stock_quantity} ${product.unit}</small>
                    </p>
                </div>
            </div>
        `;
        grid.appendChild(card);
    });
}

function renderCategoryFilter() {
    const select = document.getElementById('categoryFilter');
    select.innerHTML = '<option value="">All Categories</option>';
    
    categories.forEach(category => {
        const option = document.createElement('option');
        option.value = category.id;
        option.textContent = category.name;
        select.appendChild(option);
    });
}

function renderMemberSelect() {
    const select = document.getElementById('memberSelect');
    select.innerHTML = '<option value="">Walk-in Customer</option>';
    
    members.forEach(member => {
        const option = document.createElement('option');
        option.value = member.id;
        option.textContent = `${member.full_name} (${member.email})`;
        select.appendChild(option);
    });
}

function renderCart() {
    const cartItems = document.getElementById('cartItems');
    
    if (cart.length === 0) {
        cartItems.innerHTML = '<p class="text-muted text-center">No items in cart</p>';
        document.getElementById('checkoutSection').style.display = 'none';
        return;
    }

    let html = '';
    cart.forEach((item, index) => {
        html += `
            <div class="cart-item">
                <div class="d-flex justify-content-between align-items-center">
                    <div>
                        <strong>${item.name}</strong>
                        <br><small>${formatCurrency(item.price)} x ${item.quantity}</small>
                    </div>
                    <div class="text-end">
                        <div>${formatCurrency(item.total_price)}</div>
                        <button class="btn btn-sm btn-outline-danger" onclick="removeFromCart(${index})">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    });

    cartItems.innerHTML = html;
    document.getElementById('checkoutSection').style.display = 'block';
    updateCartTotal();
}

// Cart Operations
function selectProduct(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    // Check if product already in cart
    const existingItem = cart.find(item => item.product_id === productId);
    if (existingItem) {
        // Update quantity
        existingItem.quantity += 1;
        existingItem.total_price = existingItem.quantity * existingItem.price;
        renderCart();
        return;
    }

    // Show quantity modal for new items
    document.getElementById('selectedProductId').value = productId;
    document.getElementById('productQuantity').value = 1;
    document.getElementById('productDiscount').value = 0;
    
    const modal = new bootstrap.Modal(document.getElementById('quantityModal'));
    modal.show();
}

function addToCart() {
    const productId = parseInt(document.getElementById('selectedProductId').value);
    const quantity = parseInt(document.getElementById('productQuantity').value);
    const discount = parseFloat(document.getElementById('productDiscount').value) || 0;

    const product = products.find(p => p.id === productId);
    if (!product) return;

    // Check stock availability
    if (quantity > product.stock_quantity) {
        alert(`Only ${product.stock_quantity} items available in stock`);
        return;
    }

    const unitPrice = product.price;
    const discountAmount = (unitPrice * quantity * discount) / 100;
    const totalPrice = (unitPrice * quantity) - discountAmount;

    cart.push({
        product_id: productId,
        name: product.name,
        price: unitPrice,
        quantity: quantity,
        discount_amount: discountAmount,
        total_price: totalPrice
    });

    const modal = bootstrap.Modal.getInstance(document.getElementById('quantityModal'));
    modal.hide();
    renderCart();
}

function removeFromCart(index) {
    cart.splice(index, 1);
    renderCart();
}

function clearCart() {
    if (cart.length === 0) return;
    
    if (confirm('Are you sure you want to clear the cart?')) {
        cart = [];
        renderCart();
    }
}

function updateCartTotal() {
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const discount = parseFloat(document.getElementById('discountAmount').value) || 0;
    const total = subtotal - discount;

    document.getElementById('cartSubtotal').textContent = formatCurrency(subtotal);
    document.getElementById('cartTotal').textContent = formatCurrency(total);
}

// Search and Filter
function searchProducts() {
    const searchTerm = document.getElementById('productSearch').value.toLowerCase();
    
    if (!searchTerm) {
        renderProductsGrid();
        return;
    }

    const filtered = products.filter(product => 
        product.name.toLowerCase().includes(searchTerm) ||
        (product.barcode && product.barcode.toLowerCase().includes(searchTerm)) ||
        (product.description && product.description.toLowerCase().includes(searchTerm))
    );

    renderProductsGrid(filtered);
}

function filterProductsByCategory() {
    const categoryId = document.getElementById('categoryFilter').value;
    
    if (!categoryId) {
        renderProductsGrid();
        return;
    }

    const filtered = products.filter(product => product.category_id == categoryId);
    renderProductsGrid(filtered);
}

// Checkout
async function checkout() {
    if (cart.length === 0) {
        alert('Giỏ hàng trống');
        return;
    }

    const memberId = document.getElementById('memberSelect').value;
    const paymentMethod = document.getElementById('paymentMethod').value;
    const notes = document.getElementById('orderNotes').value;
    const discountAmount = parseFloat(document.getElementById('discountAmount').value) || 0;

    // Validate stock availability
    for (const item of cart) {
        const product = products.find(p => p.id === item.product_id);
        if (!product || item.quantity > product.stock_quantity) {
            alert(`Product "${item.name}" is out of stock or insufficient quantity`);
            return;
        }
    }

    const orderData = {
        member_id: memberId || null,
        staff_id: currentUser ? currentUser.id : null, // Thêm staff_id
        items: cart.map(item => ({
            product_id: item.product_id,
            quantity: item.quantity,
            unit_price: item.price,
            discount_amount: item.discount_amount,
            total_price: item.total_price // Thêm total_price
        })),
        discount_amount: discountAmount,
        payment_method: paymentMethod,
        payment_status: 'PAID', // Thêm trạng thái thanh toán
        status: 'COMPLETED', // Thêm trạng thái đơn hàng
        notes: notes
    };

    try {
        const token = localStorage.getItem('token');
        if (!token) {
            alert('Vui lòng đăng nhập trước!');
            window.location.href = 'login.html';
            return;
        }
        const response = await fetch('/api/products/orders', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(orderData)
        });

        if (!response.ok) {
            if (response.status === 401) {
                alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!');
                window.location.href = 'login.html';
                return;
            }
        }
        const result = await response.json();
        if (result.success) {
            alert('Tạo đơn hàng thành công! Mã đơn: ' + result.data.order_number);
            
            // Clear cart and reload products
            cart = [];
            renderCart();
            loadProducts();
            
            // Reset form
            document.getElementById('memberSelect').value = '';
            document.getElementById('orderNotes').value = '';
            document.getElementById('discountAmount').value = '0';
            
            // Show receipt option
            if (confirm('Would you like to print the receipt?')) {
                printReceipt(result.data);
            }
        } else {
            alert('Error: ' + result.message);
        }
    } catch (error) {
        console.error('Error creating order:', error);
        alert('Error creating order: ' + error.message);
    }
}

function printReceipt(order) {
    // Simple receipt printing
    const receiptWindow = window.open('', '_blank', 'width=400,height=600');
    const receiptContent = `
        <html>
        <head><title>Receipt - ${order.order_number}</title></head>
        <body style="font-family: monospace; padding: 20px;">
            <h2 style="text-align: center;">GYM RECEIPT</h2>
            <p>Order #: ${order.order_number}</p>
            <p>Date: ${new Date(order.order_date).toLocaleString()}</p>
            <p>Staff: ${currentUser ? currentUser.full_name : 'Staff'}</p>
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
            <p style="text-align: right;"><strong>Total: ${formatCurrency(order.total_amount)}</strong></p>
            <p style="text-align: right;">Payment: ${order.payment_method}</p>
            <p style="text-align: center; margin-top: 30px;">Thank you!</p>
        </body>
        </html>
    `;
    
    receiptWindow.document.write(receiptContent);
    receiptWindow.document.close();
    receiptWindow.print();
}

// Utility Functions
function formatCurrency(amount) {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(amount);
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}
