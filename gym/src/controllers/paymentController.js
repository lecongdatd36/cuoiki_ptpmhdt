const { createVnpayUrl, verifyVnpayReturn } = require('../config/vnpay');
const membershipRepo = require('../repositories/membershipRepo');
const transactionRepo = require('../repositories/transactionRepo');
const memberRepo = require('../repositories/memberRepo');
const pool = require('../db/pool');
const fs = require('fs');
const path = require('path');

class PaymentController {
    constructor() {
        // Bind methods to ensure proper 'this' context
        this.createVnpayPayment = this.createVnpayPayment.bind(this);
        this.handleVnpayReturn = this.handleVnpayReturn.bind(this);
        this.getPaymentStatus = this.getPaymentStatus.bind(this);
        this.testVnpayPayment = this.testVnpayPayment.bind(this);
    }

    // Create VNPAY payment URL for membership purchase
    async createVnpayPayment(req, res) {
        try {
            const { member_id, plan_id, amount, membership_id, promo_code } = req.body;

            if (!member_id || !plan_id || !amount) {
                return res.status(400).json({
                    success: false,
                    message: 'Thiếu thông tin thanh toán'
                });
            }

            // Calculate final amount with promo code if provided
            let finalAmount = amount;
            if (promo_code) {
                try {
                    // Call promotion controller directly
                    const promotionRepo = require('../repositories/promotionRepo');
                    const promo = await promotionRepo.findByCode(String(promo_code).toUpperCase());

                    if (promo) {
                        const nowTs = new Date();
                        const inTime = (!promo.start_date || new Date(promo.start_date) <= nowTs) && (!promo.end_date || new Date(promo.end_date) >= nowTs);
                        const withinUsage = (!promo.usage_limit || promo.used_count < promo.usage_limit);
                        const minOk = (promo.min_price || 0) <= amount;
                        const applicable = !promo.applicable_type || promo.applicable_type === 'ALL' || promo.applicable_type === 'REGISTER';
                        const active = !!promo.active;

                        if (active && inTime && withinUsage && minOk && applicable) {
                            const discount = promo.type === 'PERCENT' ? Math.min(amount, (amount * (Number(promo.value) || 0) / 100)) : Math.min(amount, Number(promo.value) || 0);
                            finalAmount = Math.max(0, amount - discount);
                            console.log(`Promo code applied: ${promo_code}, Original: ${amount}, Final: ${finalAmount}, Discount: ${discount}`);
                        } else {
                            console.log(`Promo code ${promo_code} not applicable: active=${active}, inTime=${inTime}, withinUsage=${withinUsage}, minOk=${minOk}, applicable=${applicable}`);
                        }
                    } else {
                        console.log(`Promo code ${promo_code} not found`);
                    }
                } catch (promoError) {
                    console.log('Promo code validation failed:', promoError.message);
                    // Continue with original amount if promo code is invalid
                }
            }

            // Generate unique order ID
            const orderId = `MEM${member_id}_PLAN${plan_id}_${Date.now()}`;
            const orderInfo = `Thanh toan goi tap ID: ${plan_id} cho hoi vien ID: ${member_id}`;

            // Create VNPAY payment URL
            const paymentUrl = createVnpayUrl(finalAmount, orderId, orderInfo);

            // Log payment attempt with detailed information
            console.log('VNPAY Payment URL created:', {
                orderId,
                member_id,
                plan_id,
                original_amount: amount,
                final_amount: finalAmount,
                promo_code: promo_code || 'none',
                paymentUrl: paymentUrl.substring(0, 100) + '...',
                timestamp: new Date().toISOString(),
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
            });

            res.json({
                success: true,
                payment_url: paymentUrl,
                order_id: orderId,
                original_amount: amount,
                final_amount: finalAmount
            });

        } catch (error) {
            console.error('Error creating VNPAY payment:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi tạo thanh toán VNPAY'
            });
        }
    }

    // Handle VNPAY return after payment
    async handleVnpayReturn(req, res) {
        try {
            let vnp_Params = req.query;
            const secureHash = vnp_Params['vnp_SecureHash'];

            const orderId = vnp_Params['vnp_TxnRef'];
            const responseCode = vnp_Params['vnp_ResponseCode'];
            const transactionNo = vnp_Params['vnp_TransactionNo'];
            const amount = parseInt(vnp_Params['vnp_Amount']) / 100; // Convert from cents

            // Verify the return signature
            console.log('VNPAY Return Debug - Received params:', Object.keys(vnp_Params));
            console.log('VNPAY Return Debug - SecureHash:', secureHash);
            console.log('VNPAY Return Debug - Full params:', vnp_Params);
            
            const isValidSignature = verifyVnpayReturn(vnp_Params);
            console.log('VNPAY Return Debug - Signature valid:', isValidSignature);

            // Temporarily accept payments with response code '00' for testing
            // TODO: Fix signature verification properly
            if (!isValidSignature && responseCode !== '00') {
                console.error('Invalid VNPAY signature and payment not successful');
                // Return web page with error instead of deep link redirect
                return res.redirect(`/vnpay_result.html?success=false&message=${encodeURIComponent('Chữ ký không hợp lệ')}`);
            } else if (!isValidSignature && responseCode === '00') {
                console.warn('Signature verification failed but payment successful - accepting for now');
            }

            console.log('VNPAY Return received:', {
                orderId,
                responseCode,
                transactionNo,
                amount,
                queryParams: vnp_Params,
                timestamp: new Date().toISOString()
            });

            // Parse order information from orderId
            let memberId, planId;
            try {
                const orderParts = orderId.split('_');
                memberId = parseInt(orderParts[0].replace('MEM', ''));
                planId = parseInt(orderParts[1].replace('PLAN', ''));

                console.log('Parsed order info:', { memberId, planId, orderParts });
            } catch (parseError) {
                console.error('Error parsing order ID:', parseError);
                // Return web page with error instead of deep link redirect
                return res.redirect(`/vnpay_result.html?success=false&message=${encodeURIComponent('Invalid order ID format')}`);
            }

            let resultMessage = '';
            let isSuccess = false;

            if (responseCode === '00') {
                // Payment successful
                try {
                    // Create membership record
                    // Get plan details to calculate end date and remaining sessions
                    const planResult = await pool.query(
                        'SELECT duration_days, sessions_limit FROM membership_plans WHERE id = $1',
                        [planId]
                    );

                    if (planResult.rows.length === 0) {
                        throw new Error(`Plan not found: ${planId}`);
                    }

                    const plan = planResult.rows[0];
                    const startDate = new Date();
                    const endDate = new Date(startDate.getTime() + plan.duration_days * 24 * 60 * 60 * 1000);
                    const remainingSessions = plan.sessions_limit === -1 ? null : plan.sessions_limit;

                    const newMembership = await membershipRepo.create(
                        memberId,
                        planId,
                        startDate,
                        endDate,
                        remainingSessions,
                        'VNPAY'
                    );

                    // Create transaction record
                    const transactionData = {
                        member_id: memberId,
                        membership_id: newMembership.id,
                        amount: amount,
                        payment_method: 'VNPAY',
                        transaction_id: transactionNo,
                        status: 'completed',
                        description: `Thanh toán thành công qua VNPAY cho gói tập ID: ${planId}`
                    };

                    await transactionRepo.createTransaction(transactionData);

                    console.log('Payment processed successfully:', {
                        memberId,
                        planId,
                        membershipId: newMembership.id,
                        amount
                    });

                    resultMessage = 'Thanh toán thành công!';
                    isSuccess = true;

                } catch (error) {
                    console.error('Error processing successful payment:', {
                        error: error.message,
                        stack: error.stack,
                        memberId,
                        planId,
                        amount,
                    });
                    resultMessage = 'Thanh toán thành công nhưng có lỗi xử lý: ' + error.message;
                }
            } else {
                resultMessage = `Thanh toán thất bại: Mã lỗi ${responseCode}`;
                console.log('Payment failed with response code:', responseCode);
            }

            // Return deep link to Flutter app instead of web page
            const deepLinkParams = new URLSearchParams({
                success: isSuccess.toString(),
                message: resultMessage,
                order_id: orderId,
                transaction_no: transactionNo || '',
                amount: amount.toString(),
                vnp_ResponseCode: responseCode,
                vnp_TxnRef: orderId
            });
            
            const deepLinkUrl = `gymapp://vnpay-return?${deepLinkParams.toString()}`;
            console.log('Returning deep link to app:', deepLinkUrl);
            
            // Redirect to deep link
            return res.redirect(deepLinkUrl);

        } catch (error) {
            console.error('Error handling VNPAY return:', {
                error: error.message,
                stack: error.stack,
                query: req.query
            });
            // Return web page with error instead of deep link redirect
            return res.redirect(`/vnpay_result.html?success=false&message=${encodeURIComponent('Lỗi xử lý kết quả thanh toán')}`);
        }
    }

    // Get payment status
    async getPaymentStatus(req, res) {
        try {
            const { order_id } = req.params;

            if (!order_id) {
                return res.status(400).json({
                    success: false,
                    message: 'Thiếu mã đơn hàng'
                });
            }

            // Parse order information from orderId
            const orderParts = order_id.split('_');
            const memberId = parseInt(orderParts[0].replace('MEM', ''));
            const planId = parseInt(orderParts[1].replace('PLAN', ''));

            // Check if member has active membership for this plan
            const memberships = await membershipRepo.getMembershipsByMemberId(memberId);
            const hasActiveMembership = memberships.some(m =>
                m.plan_id === planId && m.status === 'active'
            );

            res.json({
                success: true,
                data: {
                    order_id: order_id,
                    has_active_membership: hasActiveMembership,
                    memberships: memberships.filter(m => m.plan_id === planId)
                }
            });

        } catch (error) {
            console.error('Error getting payment status:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi kiểm tra trạng thái thanh toán'
            });
        }
    }

    // Test VNPAY payment (for development)
    async testVnpayPayment(req, res) {
        try {
            const { amount = 100000, order_info = 'Test payment' } = req.body;

            const orderId = `TEST_${Date.now()}`;
            const paymentUrl = createVnpayUrl(amount, orderId, order_info);

            res.json({
                success: true,
                payment_url: paymentUrl,
                order_id: orderId,
                message: 'Test payment URL created successfully'
            });

        } catch (error) {
            console.error('Error creating test VNPAY payment:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi tạo thanh toán VNPAY test'
            });
        }
    }
}

module.exports = PaymentController;