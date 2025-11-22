// Product Management JavaScript

const API_URL = 'http://localhost:3000/api';

let currentUser = null;
let products = [];
let categories = [];
let currentEditingProduct = null;

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    loadCurrentUser();
    loadProducts();
    loadCategories();
    setupEventListeners();
});

function loadCurrentUser() {
    try {
        const user = localStorage.getItem('currentUser');
        if (user) {
            currentUser = JSON.parse(user);
            const currentUserElement = document.getElementById('currentUser');
            if (currentUserElement) {
                currentUserElement.textContent = currentUser.full_name || currentUser.email;
            } else {
                console.log('currentUser element not found, will retry later');
                // Retry after a short delay
                setTimeout(() => {
                    const element = document.getElementById('currentUser');
                    if (element && currentUser) {
                        element.textContent = currentUser.full_name || currentUser.email;
                    }
                }, 100);
            }
        }
    } catch (error) {
        console.log('Error loading current user:', error);
    }
}

function setupEventListeners() {
    // Search and filter
    document.getElementById('searchInput').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            filterProducts();
        }
    });
    
    document.getElementById('categoryFilter').addEventListener('change', filterProducts);
    document.getElementById('statusFilter').addEventListener('change', filterProducts);

    // Form validation
    document.getElementById('productForm').addEventListener('submit', function(e) {
        e.preventDefault();
        saveProduct();
    });
}

// Load Products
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

        if (response.status === 401) {
            alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.');
            window.location.href = 'login.html';
            return;
        }

        if (!response.ok) {
            throw new Error('Không thể tải danh sách sản phẩm');
        }

        const result = await response.json();
        if (result.success) {
            products = result.data;
            renderProductsTable();
        }
    } catch (error) {
        console.error('Error loading products:', error);
        alert('Lỗi tải danh sách sản phẩm: ' + error.message);
    }
}

// Load Categories
async function loadCategories() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            return; // Already handled in loadProducts
        }

        const response = await fetch(`${API_URL}/products/categories`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.status === 401) {
            return; // Already handled in loadProducts
        }

        if (!response.ok) {
            throw new Error('Failed to load categories');
       }

        const result = await response.json();
        if (result.success) {
            categories = result.data;
            renderCategoryOptions();
            renderCategoriesTable();
        }
    } catch (error) {
        console.error('Error loading categories:', error);
        alert('Lỗi tải danh mục: ' + error.message);
    }
}

// Render Products Table
function renderProductsTable() {
    const tbody = document.getElementById('productsTableBody');
    tbody.innerHTML = '';

    products.forEach(product => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${product.id}</td>
            <td>${product.name}</td>
            <td>${product.category_name || 'N/A'}</td>
            <td>${formatCurrency(product.price)}</td>
            <td>${formatCurrency(product.cost_price)}</td>
            <td class="${product.stock_quantity < 10 ? 'text-warning' : ''}">
                ${product.stock_quantity}
            </td>
            <td>${product.unit}</td>
            <td>${product.barcode || 'N/A'}</td>
            <td>
                <span class="badge bg-${getStatusColor(product.status)}">
                    ${getProductStatusText(product.status)}
                </span>
            </td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="editProduct(${product.id})" title="Edit">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-warning" onclick="updateStockModal(${product.id})" title="Update Stock">
                    <i class="fas fa-boxes"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteProduct(${product.id})" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });

    // Update statistics after rendering table
    updateProductStatistics();
}

// Render Category Options
function renderCategoryOptions() {
    const categorySelect = document.getElementById('productCategory');
    const categoryFilter = document.getElementById('categoryFilter');
    
    // Clear existing options
    categorySelect.innerHTML = '<option value="">Chọn danh mục</option>';
    categoryFilter.innerHTML = '<option value="">Tất cả danh mục</option>';

    categories.forEach(category => {
        // Add to product form
        const option1 = document.createElement('option');
        option1.value = category.id;
        option1.textContent = category.name;
        categorySelect.appendChild(option1);

        // Add to filter
        const option2 = document.createElement('option');
        option2.value = category.id;
        option2.textContent = category.name;
        categoryFilter.appendChild(option2);
    });
}

// Render Categories Table (for category management modal)
function renderCategoriesTable() {
    const tbody = document.getElementById('categoriesTableBody');
    tbody.innerHTML = '';

    categories.forEach(category => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${category.name}</td>
            <td>${category.description || ''}</td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="editCategory(${category.id})" title="Edit">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteCategory(${category.id})" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// Filter Products
function filterProducts() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const categoryId = document.getElementById('categoryFilter').value;
    const status = document.getElementById('statusFilter').value;

    const filtered = products.filter(product => {
        const matchesSearch = product.name.toLowerCase().includes(searchTerm) ||
                            (product.barcode && product.barcode.toLowerCase().includes(searchTerm));
        const matchesCategory = !categoryId || product.category_id == categoryId;
        const matchesStatus = !status || product.status === status;

        return matchesSearch && matchesCategory && matchesStatus;
    });

    renderFilteredProducts(filtered);
}

function renderFilteredProducts(filteredProducts) {
    const tbody = document.getElementById('productsTableBody');
    tbody.innerHTML = '';

    filteredProducts.forEach(product => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${product.id}</td>
            <td>${product.name}</td>
            <td>${product.category_name || 'N/A'}</td>
            <td>${formatCurrency(product.price)}</td>
            <td>${formatCurrency(product.cost_price)}</td>
            <td class="${product.stock_quantity < 10 ? 'text-warning' : ''}">
                ${product.stock_quantity}
            </td>
            <td>${product.unit}</td>
            <td>${product.barcode || 'N/A'}</td>
            <td>
                <span class="badge bg-${getStatusColor(product.status)}">
                    ${getProductStatusText(product.status)}
                </span>
            </td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="editProduct(${product.id})" title="Edit">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-warning" onclick="updateStockModal(${product.id})" title="Update Stock">
                    <i class="fas fa-boxes"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteProduct(${product.id})" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });

    // Update statistics based on filtered products
    updateFilteredProductStatistics(filteredProducts);
}

// Show Low Stock Products
async function showLowStockProducts() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            alert('Vui lòng đăng nhập trước!');
            window.location.href = 'login.html';
            return;
        }

        const response = await fetch(`${API_URL}/products?low_stock=true`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.status === 401) {
            alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.');
            window.location.href = 'login.html';
            return;
        }

        if (!response.ok) {
            throw new Error('Không thể tải danh sách sản phẩm sắp hết hàng');
       }

        const result = await response.json();
        if (result.success) {
            renderFilteredProducts(result.data);
            alert(`Tìm thấy ${result.data.length} sản phẩm sắp hết hàng (ít hơn 10 đơn vị)`);
        }
    } catch (error) {
        console.error('Error loading low stock products:', error);
        alert('Lỗi: ' + error.message);
    }
}

// Product CRUD Operations
function editProduct(id) {
    try {
        const product = products.find(p => p.id === id);
        if (!product) return;

        currentEditingProduct = product;
        const modalTitle = document.getElementById('productModalTitle');
        if (modalTitle) modalTitle.textContent = 'Sửa sản phẩm';
        
        // Set form values with error checking
        const elements = {
            'productId': product.id,
            'productName': product.name,
            'productCategory': product.category_id || '',
            'productPrice': product.price,
            'productCostPrice': product.cost_price,
            'productStock': product.stock_quantity,
            'productUnit': product.unit,
            'productBarcode': product.barcode || '',
            'productDescription': product.description || '',
            'productImage': product.image_url || '',
            'productStatus': product.status
        };

        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) {
                element.value = value;
            }
        });

        const modalElement = document.getElementById('productModal');
        if (modalElement) {
            const modal = new bootstrap.Modal(modalElement);
            modal.show();
        }
    } catch (error) {
        console.log('Error editing product:', error);
        alert('Lỗi khi tải thông tin sản phẩm: ' + error.message);
    }
}

async function saveProduct() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            alert('Vui lòng đăng nhập trước!');
            window.location.href = 'login.html';
            return;
        }
        const productId = document.getElementById('productId').value;
        
        const productData = {
            name: document.getElementById('productName').value,
            category_id: document.getElementById('productCategory').value || null,
            price: parseFloat(document.getElementById('productPrice').value),
            cost_price: parseFloat(document.getElementById('productCostPrice').value) || 0,
            stock_quantity: parseInt(document.getElementById('productStock').value) || 0,
            unit: document.getElementById('productUnit').value,
            barcode: document.getElementById('productBarcode').value,
            description: document.getElementById('productDescription').value,
            image_url: document.getElementById('productImage').value,
            status: document.getElementById('productStatus').value
        };

        const url = productId ? `${API_URL}/products/${productId}` : `${API_URL}/products`;
        const method = productId ? 'PUT' : 'POST';

        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(productData)
        });

        if (response.status === 401) {
            alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.');
            window.location.href = 'login.html';
            return;
        }

        const result = await response.json();
        if (result.success) {
            alert('Lưu sản phẩm thành công!');
            const modal = bootstrap.Modal.getInstance(document.getElementById('productModal'));
            modal.hide();
            resetProductForm();
            loadProducts();
        } else {
            alert('Lỗi: ' + result.message);
        }
    } catch (error) {
        console.error('Error saving product:', error);
        alert('Lỗi lưu sản phẩm: ' + error.message);
    }
}

async function deleteProduct(id) {
    if (!confirm('Bạn có chắc chắn muốn xóa sản phẩm này không?')) return;

    try {
        const token = localStorage.getItem('token');
        if (!token) {
            alert('Vui lòng đăng nhập trước!');
            window.location.href = 'login.html';
            return;
        }

        const response = await fetch(`${API_URL}/products/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.status === 401) {
            alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.');
            window.location.href = 'login.html';
            return;
        }

        if (!response.ok) {
            throw new Error('Không thể xóa sản phẩm');
        }

        const result = await response.json();
        if (result.success) {
            alert('Xóa sản phẩm thành công!');
            loadProducts();
        } else {
            alert('Lỗi: ' + result.message);
        }
    } catch (error) {
        console.error('Error deleting product:', error);
        alert('Lỗi xóa sản phẩm: ' + error.message);
    }
}

function resetProductForm() {
    try {
        const form = document.getElementById('productForm');
        if (form) form.reset();
        
        const productId = document.getElementById('productId');
        if (productId) productId.value = '';
        
        const modalTitle = document.getElementById('productModalTitle');
        if (modalTitle) modalTitle.textContent = 'Thêm sản phẩm';
        
        currentEditingProduct = null;
    } catch (error) {
        console.log('Error resetting product form:', error);
    }
}

// Stock Management
function updateStockModal(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    document.getElementById('stockProductId').value = product.id;
    document.getElementById('stockProductName').value = product.name;
    document.getElementById('stockCurrent').value = product.stock_quantity;
    document.getElementById('stockQuantity').value = '';
    document.getElementById('stockNotes').value = '';

    const modal = new bootstrap.Modal(document.getElementById('stockModal'));
    modal.show();
}

async function updateStock() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            alert('Vui lòng đăng nhập trước!');
            window.location.href = 'login.html';
            return;
        }
        const productId = document.getElementById('stockProductId').value;
        
        const stockData = {
            quantity: parseInt(document.getElementById('stockQuantity').value),
            type: document.getElementById('stockType').value,
            notes: document.getElementById('stockNotes').value
        };

        const response = await fetch(`${API_URL}/products/${productId}/stock`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(stockData)
        });

        if (response.status === 401) {
            alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.');
            window.location.href = 'login.html';
            return;
        }

        const result = await response.json();
        if (result.success) {
            alert('Cập nhật tồn kho thành công!');
            const modal = bootstrap.Modal.getInstance(document.getElementById('stockModal'));
            modal.hide();
            loadProducts();
        } else {
            alert('Lỗi: ' + result.message);
        }
    } catch (error) {
        console.error('Error updating stock:', error);
        alert('Lỗi cập nhật tồn kho: ' + error.message);
    }
}

// Category Management
async function addCategory() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            alert('Vui lòng đăng nhập trước!');
            window.location.href = 'login.html';
            return;
        }
        const categoryName = document.getElementById('newCategoryName').value.trim();
        
        if (!categoryName) {
            alert('Vui lòng nhập tên danh mục');
            return;
        }

        const response = await fetch(`${API_URL}/products/categories`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                name: categoryName,
                description: ''
            })
        });

        if (response.status === 401) {
            alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.');
            window.location.href = 'login.html';
            return;
        }

        const result = await response.json();
        if (result.success) {
            alert('Thêm danh mục thành công!');
            document.getElementById('newCategoryName').value = '';
            loadCategories();
        } else {
            alert('Lỗi: ' + result.message);
        }
    } catch (error) {
        console.error('Error adding category:', error);
        alert('Lỗi thêm danh mục: ' + error.message);
    }
}

async function deleteCategory(id) {
    if (!confirm('Bạn có chắc chắn muốn xóa danh mục này không?')) return;

    try {
        const token = localStorage.getItem('token');
        if (!token) {
            alert('Vui lòng đăng nhập trước!');
            window.location.href = 'login.html';
            return;
        }

        const response = await fetch(`${API_URL}/products/categories/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.status === 401) {
            alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.');
            window.location.href = 'login.html';
            return;
        }

        if (!response.ok) {
            throw new Error('Không thể xóa danh mục');
        }

        const result = await response.json();
        if (result.success) {
            alert('Xóa danh mục thành công!');
            loadCategories();
        } else {
            alert('Lỗi: ' + result.message);
        }
    } catch (error) {
        console.error('Error deleting category:', error);
        alert('Lỗi xóa danh mục: ' + error.message);
    }
}

// Utility Functions
function formatCurrency(amount) {
    if (amount === null || amount === undefined || isNaN(amount)) {
        return '0 đ';
    }
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount)) return '0 đ';
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(numAmount);
}

function getStatusColor(status) {
    switch (status) {
        case 'ACTIVE': return 'success';
        case 'INACTIVE': return 'secondary';
        case 'OUT_OF_STOCK': return 'warning';
        default: return 'primary';
    }
}

function getProductStatusText(status) {
    switch (status) {
        case 'ACTIVE': return 'Đang hoạt động';
        case 'INACTIVE': return 'Ngừng hoạt động';
        case 'OUT_OF_STOCK': return 'Hết hàng';
        default: return status || 'Chưa xác định';
    }
}

// Product Statistics Functions
function updateProductStatistics() {
    try {
        if (!products || products.length === 0) {
            const totalProductsEl = document.getElementById('totalProducts');
            const activeProductsEl = document.getElementById('activeProducts');
            const lowStockProductsEl = document.getElementById('lowStockProducts');
            const totalInventoryValueEl = document.getElementById('totalInventoryValue');
            
            if (totalProductsEl) totalProductsEl.textContent = '0';
            if (activeProductsEl) activeProductsEl.textContent = '0';
            if (lowStockProductsEl) lowStockProductsEl.textContent = '0';
            if (totalInventoryValueEl) totalInventoryValueEl.textContent = '0 đ';
            return;
        }

        // Basic statistics
        const totalProducts = products.length;
        const activeProducts = products.filter(p => p.status === 'ACTIVE').length;
        const lowStockProducts = products.filter(p => p.stock_quantity < 10).length;
        
        // Calculate total inventory value (using cost price)
        const totalInventoryValue = products.reduce((total, product) => {
            const costPrice = product.cost_price || 0;
            const stock = product.stock_quantity || 0;
            return total + (costPrice * stock);
        }, 0);

        // Update UI with error checking
        const totalProductsEl = document.getElementById('totalProducts');
        const activeProductsEl = document.getElementById('activeProducts');
        const lowStockProductsEl = document.getElementById('lowStockProducts');
        const totalInventoryValueEl = document.getElementById('totalInventoryValue');
        
        if (totalProductsEl) totalProductsEl.textContent = totalProducts.toLocaleString();
        if (activeProductsEl) activeProductsEl.textContent = activeProducts.toLocaleString();
        if (lowStockProductsEl) lowStockProductsEl.textContent = lowStockProducts.toLocaleString();
        if (totalInventoryValueEl) totalInventoryValueEl.textContent = formatCurrency(totalInventoryValue);

        // Render additional statistics
        renderCategoryStatistics();
        renderStatusStatistics();
    } catch (error) {
        console.log('Error updating product statistics:', error);
    }
}

function updateFilteredProductStatistics(filteredProducts) {
    try {
        if (!filteredProducts || filteredProducts.length === 0) {
            const totalProductsEl = document.getElementById('totalProducts');
            const activeProductsEl = document.getElementById('activeProducts');
            const lowStockProductsEl = document.getElementById('lowStockProducts');
            const totalInventoryValueEl = document.getElementById('totalInventoryValue');
            const categoryStatsEl = document.getElementById('categoryStats');
            const statusStatsEl = document.getElementById('statusStats');
            
            if (totalProductsEl) totalProductsEl.textContent = '0';
            if (activeProductsEl) activeProductsEl.textContent = '0';
            if (lowStockProductsEl) lowStockProductsEl.textContent = '0';
            if (totalInventoryValueEl) totalInventoryValueEl.textContent = '0 đ';
            
            // Clear category and status stats for filtered view
            if (categoryStatsEl) categoryStatsEl.innerHTML = '<p class="text-muted">Không có dữ liệu cho bộ lọc hiện tại</p>';
            if (statusStatsEl) statusStatsEl.innerHTML = '<p class="text-muted">Không có dữ liệu cho bộ lọc hiện tại</p>';
            return;
        }

        // Basic statistics for filtered products
        const totalProducts = filteredProducts.length;
        const activeProducts = filteredProducts.filter(p => p.status === 'ACTIVE').length;
        const lowStockProducts = filteredProducts.filter(p => p.stock_quantity < 10).length;
        
        // Calculate total inventory value for filtered products
        const totalInventoryValue = filteredProducts.reduce((total, product) => {
            const costPrice = product.cost_price || 0;
            const stock = product.stock_quantity || 0;
            return total + (costPrice * stock);
        }, 0);

        // Update UI with filtered statistics
        const totalProductsEl = document.getElementById('totalProducts');
        const activeProductsEl = document.getElementById('activeProducts');
        const lowStockProductsEl = document.getElementById('lowStockProducts');
        const totalInventoryValueEl = document.getElementById('totalInventoryValue');
        
        if (totalProductsEl) totalProductsEl.textContent = totalProducts.toLocaleString();
        if (activeProductsEl) activeProductsEl.textContent = activeProducts.toLocaleString();
        if (lowStockProductsEl) lowStockProductsEl.textContent = lowStockProducts.toLocaleString();
        if (totalInventoryValueEl) totalInventoryValueEl.textContent = formatCurrency(totalInventoryValue);

        // Render statistics based on filtered products
        renderFilteredCategoryStatistics(filteredProducts);
        renderFilteredStatusStatistics(filteredProducts);
    } catch (error) {
        console.log('Error updating filtered product statistics:', error);
    }
}

function renderCategoryStatistics() {
    try {
        const categoryStats = {};
        
        // Count products by category
        products.forEach(product => {
            const categoryName = product.category_name || 'Không có danh mục';
            categoryStats[categoryName] = (categoryStats[categoryName] || 0) + 1;
        });

        // Sort by count (descending)
        const sortedCategories = Object.entries(categoryStats)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 5); // Top 5 categories

        const container = document.getElementById('categoryStats');
        if (!container) {
            console.log('categoryStats element not found');
            return;
        }
        
        if (sortedCategories.length === 0) {
            container.innerHTML = '<p class="text-muted">Không có dữ liệu</p>';
            return;
        }

        let html = '<div class="row">';
        sortedCategories.forEach(([category, count]) => {
            const percentage = (count / products.length * 100).toFixed(1);
            html += `
                <div class="col-12 mb-2">
                    <div class="d-flex justify-content-between align-items-center">
                        <span class="text-truncate me-2" style="max-width: 150px;" title="${category}">${category}</span>
                        <span class="badge bg-primary">${count}</span>
                    </div>
                    <div class="progress" style="height: 8px;">
                        <div class="progress-bar bg-primary" style="width: ${percentage}%"></div>
                    </div>
                    <small class="text-muted">${percentage}%</small>
                </div>
            `;
        });
        html += '</div>';
        
        container.innerHTML = html;
    } catch (error) {
        console.log('Error rendering category statistics:', error);
    }
}

function renderStatusStatistics() {
    try {
        const statusStats = {};
        
        // Count products by status
        products.forEach(product => {
            const statusText = getProductStatusText(product.status);
            statusStats[statusText] = (statusStats[statusText] || 0) + 1;
        });

        const container = document.getElementById('statusStats');
        if (!container) {
            console.log('statusStats element not found');
            return;
        }
        
        if (Object.keys(statusStats).length === 0) {
            container.innerHTML = '<p class="text-muted">Không có dữ liệu</p>';
            return;
        }

        let html = '<div class="row">';
        Object.entries(statusStats).forEach(([status, count]) => {
            const percentage = (count / products.length * 100).toFixed(1);
            const colorClass = getStatusColor(status === 'Đang hoạt động' ? 'ACTIVE' : 
                                          status === 'Ngừng hoạt động' ? 'INACTIVE' : 
                                          status === 'Hết hàng' ? 'OUT_OF_STOCK' : 'primary');
            html += `
                <div class="col-12 mb-2">
                    <div class="d-flex justify-content-between align-items-center">
                        <span>${status}</span>
                        <span class="badge bg-${colorClass}">${count}</span>
                    </div>
                    <div class="progress" style="height: 8px;">
                        <div class="progress-bar bg-${colorClass}" style="width: ${percentage}%"></div>
                    </div>
                    <small class="text-muted">${percentage}%</small>
                </div>
            `;
        });
        html += '</div>';
        
        container.innerHTML = html;
    } catch (error) {
        console.log('Error rendering status statistics:', error);
    }
}

function renderFilteredCategoryStatistics(filteredProducts) {
    try {
        const categoryStats = {};
        
        // Count products by category
        filteredProducts.forEach(product => {
            const categoryName = product.category_name || 'Không có danh mục';
            categoryStats[categoryName] = (categoryStats[categoryName] || 0) + 1;
        });

        const sortedCategories = Object.entries(categoryStats)
            .sort(([,a], [,b]) => b - a)
            .slice(0, 5); // Top 5 categories

        const container = document.getElementById('categoryStats');
        if (!container) {
            console.log('categoryStats element not found for filtered statistics');
            return;
        }
        
        if (sortedCategories.length === 0) {
            container.innerHTML = '<p class="text-muted">Không có dữ liệu cho bộ lọc hiện tại</p>';
            return;
        }

        let html = '<div class="row">';
        sortedCategories.forEach(([category, count]) => {
            const percentage = (count / filteredProducts.length * 100).toFixed(1);
            html += `
                <div class="col-12 mb-2">
                    <div class="d-flex justify-content-between align-items-center">
                        <span class="text-truncate me-2" style="max-width: 150px;" title="${category}">${category}</span>
                        <span class="badge bg-primary">${count}</span>
                    </div>
                    <div class="progress" style="height: 8px;">
                        <div class="progress-bar bg-primary" style="width: ${percentage}%"></div>
                    </div>
                    <small class="text-muted">${percentage}%</small>
                </div>
            `;
        });
        html += '</div>';
        
        container.innerHTML = html;
    } catch (error) {
        console.log('Error rendering filtered category statistics:', error);
    }
}

function renderFilteredStatusStatistics(filteredProducts) {
    try {
        const statusStats = {};
        
        // Count products by status
        filteredProducts.forEach(product => {
            const statusText = getProductStatusText(product.status);
            statusStats[statusText] = (statusStats[statusText] || 0) + 1;
        });

        const container = document.getElementById('statusStats');
        if (!container) {
            console.log('statusStats element not found for filtered statistics');
            return;
        }
        
        if (Object.keys(statusStats).length === 0) {
            container.innerHTML = '<p class="text-muted">Không có dữ liệu cho bộ lọc hiện tại</p>';
            return;
        }

        let html = '<div class="row">';
        Object.entries(statusStats).forEach(([status, count]) => {
            const percentage = (count / filteredProducts.length * 100).toFixed(1);
            const colorClass = getStatusColor(status === 'Đang hoạt động' ? 'ACTIVE' : 
                                          status === 'Ngừng hoạt động' ? 'INACTIVE' : 
                                          status === 'Hết hàng' ? 'OUT_OF_STOCK' : 'primary');
            html += `
                <div class="col-12 mb-2">
                    <div class="d-flex justify-content-between align-items-center">
                        <span>${status}</span>
                        <span class="badge bg-${colorClass}">${count}</span>
                    </div>
                    <div class="progress" style="height: 8px;">
                        <div class="progress-bar bg-${colorClass}" style="width: ${percentage}%"></div>
                    </div>
                    <small class="text-muted">${percentage}%</small>
                </div>
            `;
        });
        html += '</div>';
        
        container.innerHTML = html;
    } catch (error) {
        console.log('Error rendering filtered status statistics:', error);
    }
}

// Logout function
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}