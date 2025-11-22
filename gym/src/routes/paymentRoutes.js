const express = require('express');
const router = express.Router();
const PaymentController = require('../controllers/paymentController');
const authMiddleware = require('../middleware/auth');

const paymentController = new PaymentController();

// Create VNPAY payment for membership purchase
router.post('/vnpay/create', authMiddleware.auth(), paymentController.createVnpayPayment);

// Handle VNPAY return after payment (public endpoint)
router.get('/vnpay-return', paymentController.handleVnpayReturn);

// Get payment status
router.get('/status/:order_id', authMiddleware.auth(), paymentController.getPaymentStatus);

// Test VNPAY payment (development only)
router.post('/vnpay/test', paymentController.testVnpayPayment);

module.exports = router;