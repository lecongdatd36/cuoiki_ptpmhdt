const membershipRepo = require("../repositories/membershipRepo");
const planRepo = require("../repositories/planRepo");
const transactionRepo = require("../repositories/transactionRepo");
const historyRepo = require("../repositories/membershipHistoryRepo");
const promotionRepo = require("../repositories/promotionRepo");

// Member tự mua gói tập
exports.buyMembership = async (req, res) => {
    try {
        const member_id = req.user.id; // Lấy từ token
        const { plan_id, payment_method, promo_code } = req.body;

        // Validate input
        if (!plan_id || !payment_method) {
            return res.status(400).json({ message: "Thiếu thông tin gói tập hoặc phương thức thanh toán" });
        }

        // Kiểm tra plan có tồn tại
        const plan = await planRepo.getById(plan_id);
        if (!plan) {
            return res.status(404).json({ message: "Gói tập không tồn tại" });
        }

        // Kiểm tra nếu học viên đang có gói còn hiệu lực
        const existingMemberships = await membershipRepo.getByMember(member_id);
        const now = new Date();
        const hasActive = (existingMemberships || []).some(m => {
            const end = new Date(m.end_date);
            const rem = m.remaining_sessions;
            return end >= now && (rem === null || typeof rem === 'undefined' || rem > 0);
        });
        if (hasActive) {
            return res.status(400).json({ message: "Bạn đang có gói tập đang hoạt động, không thể mua thêm." });
        }

        // Tính toán ngày bắt đầu và kết thúc
        const start_date = new Date();
        const end_date = new Date();
        end_date.setDate(start_date.getDate() + plan.duration_days);

        // Số buổi còn lại
        const remaining = (plan.sessions_limit === null || typeof plan.sessions_limit === 'undefined') ? null : plan.sessions_limit;

        // Tạo membership
        const membership = await membershipRepo.create(
            member_id,
            plan_id,
            start_date,
            end_date,
            remaining,
            payment_method
        );

        // Tính số tiền cần thanh toán và áp dụng khuyến mãi
        let payable_amount = plan.price || 0;
        if (promo_code) {
            const promo = await promotionRepo.findByCode(String(promo_code).toUpperCase());
            const nowTs = new Date();
            const inTime = (!promo?.start_date || new Date(promo.start_date) <= nowTs) && (!promo?.end_date || new Date(promo.end_date) >= nowTs);
            const withinUsage = (!promo?.usage_limit || promo.used_count < promo.usage_limit);
            const minOk = (promo?.min_price || 0) <= payable_amount;
            const applicable = !promo?.applicable_type || promo.applicable_type === 'ALL' || promo.applicable_type === 'REGISTER';
            if (promo && promo.active && inTime && withinUsage && minOk && applicable) {
                const discount = promo.type === 'PERCENT' ? Math.min(payable_amount, (payable_amount * (Number(promo.value) || 0) / 100)) : Math.min(payable_amount, Number(promo.value) || 0);
                payable_amount = Math.max(0, payable_amount - discount);
                await promotionRepo.incrementUse(promo.id);
            }
        }

        // Tạo transaction
        const initStatus = (payment_method === 'cash') ? 'PAID' : 'PENDING';
        await transactionRepo.create(membership.id, 'REGISTER', payable_amount, payment_method, { plan_id }, initStatus);

        return res.json({
            message: "Mua gói tập thành công",
            membership,
            payable_amount
        });

    } catch (err) {
        console.log("Buy Membership ERROR:", err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.register = async (req, res) => {
    try {
        const { member_id, plan_id, payment_method, promo_code } = req.body;

        // lấy plan từ membership_plans
        const plan = await planRepo.getById(plan_id);
        if (!plan) {
            return res.status(404).json({ message: "Gói tập không tồn tại" });
        }

        // Kiểm tra nếu học viên đang có gói còn hiệu lực thì chặn mua thêm
        const existingMemberships = await membershipRepo.getByMember(member_id);
        const now = new Date();
        const hasActive = (existingMemberships || []).some(m => {
            const end = new Date(m.end_date);
            const rem = m.remaining_sessions;
            // active nếu chưa hết thời hạn AND (còn buổi (rem > 0) hoặc không giới hạn (rem === null/undefined))
            return end >= now && (rem === null || typeof rem === 'undefined' || rem > 0);
        });
        if (hasActive) {
            return res.status(400).json({ message: "Học viên đang có gói đang hoạt động, không thể mua thêm." });
        }

        const start_date = new Date();
        const end_date = new Date();
        // end_date = start_date + duration_days (keeps same time of day)
        end_date.setDate(start_date.getDate() + plan.duration_days);

        // If plan.sessions_limit is null in DB => unlimited (store null)
        // Use explicit null check so that a value of 0 is treated as 0 (not unlimited)
        const remaining = (plan.sessions_limit === null || typeof plan.sessions_limit === 'undefined') ? null : plan.sessions_limit;

        const membership = await membershipRepo.create(
            member_id,
            plan_id,
            start_date,
            end_date,
            remaining,
            payment_method
        );
        // payable and promotion
        let payable_amount = plan.price || 0;
        if (promo_code) {
            const promo = await promotionRepo.findByCode(String(promo_code).toUpperCase());
            const nowTs = new Date();
            const inTime = (!promo?.start_date || new Date(promo.start_date) <= nowTs) && (!promo?.end_date || new Date(promo.end_date) >= nowTs);
            const withinUsage = (!promo?.usage_limit || promo.used_count < promo.usage_limit);
            const minOk = (promo?.min_price || 0) <= payable_amount;
            const applicable = !promo?.applicable_type || promo.applicable_type === 'ALL' || promo.applicable_type === 'REGISTER';
            if (promo && promo.active && inTime && withinUsage && minOk && applicable) {
                const discount = promo.type === 'PERCENT' ? Math.min(payable_amount, (payable_amount * (Number(promo.value) || 0) / 100)) : Math.min(payable_amount, Number(promo.value) || 0);
                payable_amount = Math.max(0, payable_amount - discount);
                await promotionRepo.incrementUse(promo.id);
            }
        }
        const initStatus = (payment_method === 'cash') ? 'PAID' : 'PENDING';
        await transactionRepo.create(membership.id, 'REGISTER', payable_amount, payment_method, { plan_id }, initStatus);

        return res.json({
            message: "Mua gói tập thành công",
            membership,
            payable_amount
        });
    } catch (err) {
        console.log("Membership ERROR:", err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.getByMember = async (req, res) => {
    try {
        const member_id = req.params.id;
        const memberships = await membershipRepo.getByMember(member_id);
        return res.json(memberships);
    } catch (err) {
        console.log(err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.getAll = async (req, res) => {
    try {
        const list = await membershipRepo.getAll();
        return res.json(list);
    } catch (err) {
        console.log(err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.getOne = async (req, res) => {
    try {
        const id = req.params.id;
        const item = await membershipRepo.getById(id);
        if (!item) return res.status(404).json({ message: "Membership not found" });
        return res.json(item);
    } catch (err) {
        console.log(err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.listTransactions = async (req, res) => {
    try {
        const id = req.params.id;
        const list = await transactionRepo.listByMembership(id);
        return res.json(list);
    } catch (err) {
        console.log(err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.listHistory = async (req, res) => {
    try {
        const id = req.params.id;
        const list = await historyRepo.listByMembership(id);
        return res.json(list);
    } catch (err) {
        console.log(err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.updateTransactionStatus = async (req, res) => {
    try {
        const id = req.params.txId;
        const { status } = req.body;
        if (!['PENDING', 'PAID', 'FAILED'].includes(String(status).toUpperCase())) {
            return res.status(400).json({ message: "Trạng thái không hợp lệ" });
        }
        const updated = await transactionRepo.updateStatus(id, String(status).toUpperCase());
        if (!updated) return res.status(404).json({ message: "Không tìm thấy giao dịch" });
        return res.json({ message: "Cập nhật trạng thái thành công", transaction: updated });
    } catch (err) {
        console.log(err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.remove = async (req, res) => {
    try {
        const id = req.params.id;
        const deleted = await membershipRepo.remove(id);
        if (!deleted) return res.status(404).json({ message: "Membership not found" });
        return res.json({ message: "Đã xoá đăng ký gói", membership: deleted });
    } catch (err) {
        console.log(err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.renew = async (req, res) => {
    try {
        const id = req.params.id;
        const membership = await membershipRepo.getById(id);
        if (!membership) return res.status(404).json({ message: "Membership not found" });

        const now = new Date();
        const currentEnd = new Date(membership.end_date);
        const base = currentEnd > now ? currentEnd : now;
        const newEnd = new Date(base);
        newEnd.setDate(base.getDate() + (membership.duration_days || 0));

        let remaining = membership.remaining_sessions;
        const sessionsLimit = membership.sessions_limit;
        if (sessionsLimit === null || typeof sessionsLimit === 'undefined') {
            remaining = null; // unlimited stays unlimited
        } else {
            // if remaining is null (unlimited), keep null; else add sessionsLimit
            remaining = (remaining === null || typeof remaining === 'undefined') ? null : (remaining + sessionsLimit);
        }

        const updated = await membershipRepo.renew(id, newEnd, remaining);
        let payable_amount = membership.plan_price || 0;
        const payment_method = req.body?.payment_method || null;
        const promo_code = req.body?.promo_code;
        if (promo_code) {
            const promo = await promotionRepo.findByCode(String(promo_code).toUpperCase());
            const nowTs = new Date();
            const inTime = (!promo?.start_date || new Date(promo.start_date) <= nowTs) && (!promo?.end_date || new Date(promo.end_date) >= nowTs);
            const withinUsage = (!promo?.usage_limit || promo.used_count < promo.usage_limit);
            const minOk = (promo?.min_price || 0) <= payable_amount;
            const applicable = !promo?.applicable_type || promo.applicable_type === 'ALL' || promo.applicable_type === 'RENEW';
            if (promo && promo.active && inTime && withinUsage && minOk && applicable) {
                const discount = promo.type === 'PERCENT' ? Math.min(payable_amount, (payable_amount * (Number(promo.value) || 0) / 100)) : Math.min(payable_amount, Number(promo.value) || 0);
                payable_amount = Math.max(0, payable_amount - discount);
                await promotionRepo.incrementUse(promo.id);
            }
        }
        const initStatusRenew = (payment_method === 'cash') ? 'PAID' : 'PENDING';
        await transactionRepo.create(id, 'RENEW', payable_amount, payment_method, { before_end_date: membership.end_date, after_end_date: newEnd }, initStatusRenew);
        await historyRepo.log(id, 'RENEW', { end_date: membership.end_date, remaining_sessions: membership.remaining_sessions }, { end_date: newEnd, remaining_sessions: updated.remaining_sessions }, req.user?.id || null);
        return res.json({ message: "Gia hạn thành công", membership: updated, payable_amount });
    } catch (err) {
        console.log(err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.upgrade = async (req, res) => {
    try {
        const id = req.params.id;
        const { new_plan_id, payment_method } = req.body;
        const membership = await membershipRepo.getById(id);
        if (!membership) return res.status(404).json({ message: "Membership not found" });

        const plan = await planRepo.getById(new_plan_id);
        if (!plan) return res.status(404).json({ message: "Gói tập không tồn tại" });

        const start = new Date();
        const end = new Date(start);
        end.setDate(start.getDate() + (plan.duration_days || 0));
        const remaining = (plan.sessions_limit === null || typeof plan.sessions_limit === 'undefined') ? null : plan.sessions_limit;

        const msPerDay = 24 * 60 * 60 * 1000;
        const now = new Date();
        const remainingDays = Math.max(0, Math.ceil((new Date(membership.end_date) - now) / msPerDay));
        const oldDuration = membership.duration_days || 0;
        const creditRatio = oldDuration > 0 ? (remainingDays / oldDuration) : 0;
        const credit = (membership.plan_price || 0) * Math.min(1, Math.max(0, creditRatio));
        const payable_amount = Math.max(0, (plan.price || 0) - credit);

        // apply promotion on payable_amount
        const promo_code = req.body?.promo_code;
        if (promo_code) {
            const promo = await promotionRepo.findByCode(String(promo_code).toUpperCase());
            const nowTs = new Date();
            const inTime = (!promo?.start_date || new Date(promo.start_date) <= nowTs) && (!promo?.end_date || new Date(promo.end_date) >= nowTs);
            const withinUsage = (!promo?.usage_limit || promo.used_count < promo.usage_limit);
            const minOk = (promo?.min_price || 0) <= payable_amount;
            const applicable = !promo?.applicable_type || promo.applicable_type === 'ALL' || promo.applicable_type === 'UPGRADE';
            if (promo && promo.active && inTime && withinUsage && minOk && applicable) {
                const discount = promo.type === 'PERCENT' ? Math.min(payable_amount, (payable_amount * (Number(promo.value) || 0) / 100)) : Math.min(payable_amount, Number(promo.value) || 0);
                payable_amount = Math.max(0, payable_amount - discount);
                await promotionRepo.incrementUse(promo.id);
            }
        }
        const updated = await membershipRepo.upgrade(id, new_plan_id, start, end, remaining, payment_method || membership.payment_method);
        const initStatusUpgrade = (payment_method === 'cash') ? 'PAID' : 'PENDING';
        await transactionRepo.create(id, 'UPGRADE', payable_amount, payment_method || membership.payment_method, { from_plan_id: membership.plan_id, to_plan_id: new_plan_id }, initStatusUpgrade);
        await historyRepo.log(id, 'UPGRADE', { plan_id: membership.plan_id }, { plan_id: new_plan_id }, req.user?.id || null);
        return res.json({ message: "Nâng cấp thành công", membership: updated, payable_amount });
    } catch (err) {
        console.log(err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.transfer = async (req, res) => {
    try {
        const id = req.params.id;
        const { new_member_id, transfer_fee } = req.body;
        const membership = await membershipRepo.getById(id);
        if (!membership) return res.status(404).json({ message: "Membership not found" });

        const updated = await membershipRepo.transfer(id, new_member_id);
        const payable_amount = Number(transfer_fee || 0) || 0;
        await transactionRepo.create(id, 'TRANSFER', payable_amount, null, { from_member_id: membership.member_id, to_member_id: new_member_id }, 'PENDING');
        await historyRepo.log(id, 'TRANSFER', { member_id: membership.member_id }, { member_id: new_member_id }, req.user?.id || null);
        return res.json({ message: "Chuyển nhượng thành công", membership: updated, payable_amount });
    } catch (err) {
        console.log(err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};
