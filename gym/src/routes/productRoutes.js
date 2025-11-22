const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { auth } = require('../middleware/auth');

// Product Categories Routes
router.get('/categories', productController.getCategories);
router.post('/categories', auth(['ADMIN', 'STAFF']), productController.createCategory);
router.put('/categories/:id', auth(['ADMIN', 'STAFF']), productController.updateCategory);
router.delete('/categories/:id', auth(['ADMIN']), productController.deleteCategory);

// Product Routes
router.get('/', productController.getProducts);
router.post('/', auth(['ADMIN', 'STAFF']), productController.createProduct);

// Order Routes - Đặt trước route /:id để tránh bị nhầm
router.post('/orders', auth(['ADMIN', 'STAFF']), productController.createOrder);
router.get('/orders', auth(['ADMIN', 'STAFF']), productController.getOrders);
router.get('/orders/:id', auth(['ADMIN', 'STAFF']), productController.getOrderById);
router.put('/orders/:id/status', auth(['ADMIN', 'STAFF']), productController.updateOrderStatus);

// Reports
router.get('/reports/sales', auth(['ADMIN']), productController.getSalesReport);
router.get('/reports/product-sales', auth(['ADMIN']), productController.getProductSalesReport);
router.get('/reports/top-selling', auth(['ADMIN']), productController.getTopSellingProducts);

// Product detail routes - Đặt sau các route cụ thể
router.get('/:id', productController.getProductById);
router.put('/:id', auth(['ADMIN', 'STAFF']), productController.updateProduct);
router.delete('/:id', auth(['ADMIN']), productController.deleteProduct);

// Stock Management
router.post('/:id/stock', auth(['ADMIN', 'STAFF']), productController.updateStock);

module.exports = router;