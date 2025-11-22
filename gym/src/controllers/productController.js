const productRepo = require('../../src/repositories/productRepo');
const orderRepo = require('../../src/repositories/orderRepo');

class ProductController {
    // Product Categories
    async getCategories(req, res) {
        try {
            const categories = await productRepo.getAllCategories();
            res.json({
                success: true,
                data: categories
            });
        } catch (error) {
            console.error('Error getting categories:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi lấy danh mục sản phẩm'
            });
        }
    }

    async createCategory(req, res) {
        try {
            const { name, description } = req.body;
            if (!name) {
                return res.status(400).json({
                    success: false,
                    message: 'Tên danh mục là bắt buộc'
                });
            }

            const category = await productRepo.createCategory({ name, description });
            res.json({
                success: true,
                data: category,
                message: 'Tạo danh mục thành công'
            });
        } catch (error) {
            console.error('Error creating category:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi tạo danh mục'
            });
        }
    }

    async updateCategory(req, res) {
        try {
            const { id } = req.params;
            const { name, description } = req.body;

            const category = await productRepo.updateCategory(id, { name, description });
            if (!category) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy danh mục'
                });
            }

            res.json({
                success: true,
                data: category,
                message: 'Cập nhật danh mục thành công'
            });
        } catch (error) {
            console.error('Error updating category:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi cập nhật danh mục'
            });
        }
    }

    async deleteCategory(req, res) {
        try {
            const { id } = req.params;
            const success = await productRepo.deleteCategory(id);

            if (!success) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy danh mục hoặc danh mục đang có sản phẩm'
                });
            }

            res.json({
                success: true,
                message: 'Xóa danh mục thành công'
            });
        } catch (error) {
            console.error('Error deleting category:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi xóa danh mục'
            });
        }
    }

    // Products
    async getProducts(req, res) {
        try {
            const { category_id, status, search, low_stock } = req.query;
            let products;

            if (low_stock === 'true') {
                products = await productRepo.getLowStockProducts();
            } else {
                products = await productRepo.getAllProducts({
                    category_id: category_id ? parseInt(category_id) : null,
                    status,
                    search
                });
            }

            res.json({
                success: true,
                data: products
            });
        } catch (error) {
            console.error('Error getting products:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi lấy danh sách sản phẩm'
            });
        }
    }

    async getProductById(req, res) {
        try {
            const { id } = req.params;
            console.log('getProductById called with id:', id);
            const product = await productRepo.getProductById(id);

            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy sản phẩm'
                });
            }

            res.json({
                success: true,
                data: product
            });
        } catch (error) {
            console.error('Error getting product:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi lấy thông tin sản phẩm'
            });
        }
    }

    async createProduct(req, res) {
        try {
            const productData = req.body;

            // Validate required fields
            if (!productData.name || !productData.price) {
                return res.status(400).json({
                    success: false,
                    message: 'Tên sản phẩm và giá là bắt buộc'
                });
            }

            const product = await productRepo.createProduct(productData);
            res.json({
                success: true,
                data: product,
                message: 'Tạo sản phẩm thành công'
            });
        } catch (error) {
            console.error('Error creating product:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi tạo sản phẩm'
            });
        }
    }

    async updateProduct(req, res) {
        try {
            const { id } = req.params;
            const productData = req.body;

            const product = await productRepo.updateProduct(id, productData);
            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy sản phẩm'
                });
            }

            res.json({
                success: true,
                data: product,
                message: 'Cập nhật sản phẩm thành công'
            });
        } catch (error) {
            console.error('Error updating product:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi cập nhật sản phẩm'
            });
        }
    }

    async deleteProduct(req, res) {
        try {
            const { id } = req.params;
            const success = await productRepo.deleteProduct(id);

            if (!success) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy sản phẩm'
                });
            }

            res.json({
                success: true,
                message: 'Xóa sản phẩm thành công'
            });
        } catch (error) {
            console.error('Error deleting product:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi xóa sản phẩm'
            });
        }
    }

    async updateStock(req, res) {
        try {
            const { id } = req.params;
            const { quantity, type, notes } = req.body;
            const userId = req.user?.id;

            if (!quantity || !type) {
                return res.status(400).json({
                    success: false,
                    message: 'Số lượng và loại điều chỉnh là bắt buộc'
                });
            }

            const result = await productRepo.updateStock(id, quantity, type, notes, userId);
            if (!result) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy sản phẩm'
                });
            }

            res.json({
                success: true,
                data: result,
                message: 'Cập nhật tồn kho thành công'
            });
        } catch (error) {
            console.error('Error updating stock:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi cập nhật tồn kho'
            });
        }
    }

    // Orders
    async createOrder(req, res) {
        try {
            const orderData = req.body;
            const staffId = req.user?.id;

            // Validate required fields
            if (!orderData.items || !Array.isArray(orderData.items) || orderData.items.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Đơn hàng phải có ít nhất một sản phẩm'
                });
            }

            // Generate order number
            const orderNumber = await orderRepo.generateOrderNumber();

            const order = await orderRepo.createOrder({
                ...orderData,
                order_number: orderNumber,
                staff_id: staffId
            });

            res.json({
                success: true,
                data: order,
                message: 'Tạo đơn hàng thành công'
            });
        } catch (error) {
            console.error('Error creating order:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Lỗi khi tạo đơn hàng'
            });
        }
    }

    async getOrders(req, res) {
        try {
            const { member_id, status, payment_status, date_from, date_to } = req.query;
            console.log('getOrders called with params:', { member_id, status, payment_status, date_from, date_to });

            const orders = await orderRepo.getAllOrders({
                member_id: member_id ? parseInt(member_id) : null,
                status,
                payment_status,
                start_date: date_from,
                end_date: date_to
            });

            console.log('Orders found:', orders.length);
            res.json({
                success: true,
                data: orders
            });
        } catch (error) {
            console.error('Error getting orders:', error);
            console.error('Error stack:', error.stack);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi lấy danh sách đơn hàng',
                error: error.message
            });
        }
    }

    async getOrderById(req, res) {
        try {
            const { id } = req.params;
            const order = await orderRepo.getOrderById(id);

            if (!order) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy đơn hàng'
                });
            }

            res.json({
                success: true,
                data: order
            });
        } catch (error) {
            console.error('Error getting order:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi lấy thông tin đơn hàng'
            });
        }
    }

    async updateOrderStatus(req, res) {
        try {
            const { id } = req.params;
            const { status, payment_status } = req.body;

            // Validate status field length to prevent VARCHAR(20) constraint error
            if (status && status.length > 20) {
                return res.status(400).json({
                    success: false,
                    message: 'Trạng thái đơn hàng không được vượt quá 20 ký tự'
                });
            }

            if (payment_status && payment_status.length > 20) {
                return res.status(400).json({
                    success: false,
                    message: 'Trạng thái thanh toán không được vượt quá 20 ký tự'
                });
            }

            const order = await orderRepo.updateOrderStatus(id, status, payment_status);
            if (!order) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy đơn hàng'
                });
            }

            res.json({
                success: true,
                data: order,
                message: 'Cập nhật trạng thái đơn hàng thành công'
            });
        } catch (error) {
            console.error('Error updating order status:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi cập nhật trạng thái đơn hàng'
            });
        }
    }

    // Reports
    async getSalesReport(req, res) {
        try {
            const { start_date, end_date, group_by } = req.query;

            const report = await orderRepo.getSalesReport(start_date, end_date);

            res.json({
                success: true,
                data: report
            });
        } catch (error) {
            console.error('Lỗi khi lấy báo cáo doanh thu:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi lấy báo cáo doanh thu'
            });
        }
    }

    async getProductSalesReport(req, res) {
        try {
            const { start_date, end_date, limit } = req.query;
            
            console.log('getProductSalesReport called with params:', { start_date, end_date, limit });
            
            if (!start_date || !end_date) {
                return res.status(400).json({
                    success: false,
                    message: 'Thiếu ngày bắt đầu hoặc ngày kết thúc'
                });
            }

            // Format dates for PostgreSQL - chuyển từ YYYY-MM-DD sang định dạng PostgreSQL
            const formattedStartDate = new Date(start_date).toISOString().split('T')[0];
            const formattedEndDate = new Date(end_date).toISOString().split('T')[0];
            
            console.log('Formatted dates:', { formattedStartDate, formattedEndDate });

            console.log('About to call repository with:', formattedStartDate, 'and', formattedEndDate);
            console.log('Types:', typeof formattedStartDate, typeof formattedEndDate);
            
            // Sử dụng dates từ parameter thay vì hardcoded
            const report = await productRepo.getProductSalesReport(formattedStartDate, formattedEndDate);
            
            console.log('Product sales report result:', report);

            res.json({
                success: true,
                data: report
            });
        } catch (error) {
            console.error('Lỗi khi lấy báo cáo bán hàng theo sản phẩm:', error);
            console.error('Error stack:', error.stack);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi lấy báo cáo bán hàng theo sản phẩm'
            });
        }
    }

    async getTopSellingProducts(req, res) {
        try {
            const { start_date, end_date, limit } = req.query;

            const products = await orderRepo.getTopSellingProducts(start_date, end_date, limit ? parseInt(limit) : 10);

            res.json({
                success: true,
                data: products
            });
        } catch (error) {
            console.error('Lỗi khi lấy danh sách sản phẩm bán chạy:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi khi lấy danh sách sản phẩm bán chạy'
            });
        }
    }
}

module.exports = new ProductController();