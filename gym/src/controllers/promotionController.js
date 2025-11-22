const promotionRepo = require("../repositories/promotionRepo");

exports.create = async (req, res) => {
    try {
        const { code, type, value, start_date, end_date, usage_limit, min_price, applicable_type, active } = req.body;
        if (!code || !type || !value) return res.status(400).json({ message: "Thiếu dữ liệu" });
        const created = await promotionRepo.create({ code: String(code).toUpperCase(), type, value, start_date, end_date, usage_limit, min_price: min_price || 0, applicable_type: applicable_type || 'ALL', active: active !== false });
        return res.json(created);
    } catch (err) {
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.update = async (req, res) => {
    try {
        const id = req.params.id;
        const { code, type, value, start_date, end_date, usage_limit, min_price, applicable_type, active } = req.body;
        const updated = await promotionRepo.update(id, { code: String(code).toUpperCase(), type, value, start_date, end_date, usage_limit, min_price, applicable_type, active });
        if (!updated) return res.status(404).json({ message: "Không tìm thấy" });
        return res.json(updated);
    } catch (err) {
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.list = async (req, res) => {
    try {
        const list = await promotionRepo.list();
        return res.json(list);
    } catch (err) {
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.remove = async (req, res) => {
    try {
        const id = req.params.id;
        const deleted = await promotionRepo.remove(id);
        if (!deleted) return res.status(404).json({ message: "Không tìm thấy" });
        return res.json({ message: "Đã xoá", promotion: deleted });
    } catch (err) {
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.apply = async (req, res) => {
    try {
        const { code, amount, context } = req.body; // context: REGISTER/RENEW/UPGRADE/ALL
        const payable = Number(amount || 0);
        if (!code || payable <= 0) return res.status(400).json({ message: "Thiếu mã hoặc số tiền" });
        const promo = await promotionRepo.findByCode(String(code).toUpperCase());
        if (!promo) return res.status(404).json({ message: "Mã không tồn tại" });
        const nowTs = new Date();
        const inTime = (!promo.start_date || new Date(promo.start_date) <= nowTs) && (!promo.end_date || new Date(promo.end_date) >= nowTs);
        const withinUsage = (!promo.usage_limit || promo.used_count < promo.usage_limit);
        const minOk = (promo.min_price || 0) <= payable;
        const applicable = !promo.applicable_type || promo.applicable_type === 'ALL' || promo.applicable_type === String(context || '').toUpperCase();
        const active = !!promo.active;
        if (!(active && inTime && withinUsage && minOk && applicable)) {
            return res.json({ valid: false, discount: 0, payable, reason: "Không đủ điều kiện áp mã" });
        }
        const discount = promo.type === 'PERCENT' ? Math.min(payable, (payable * (Number(promo.value) || 0) / 100)) : Math.min(payable, Number(promo.value) || 0);
        const newPayable = Math.max(0, payable - discount);
        return res.json({ valid: true, discount, payable: newPayable });
    } catch (err) {
        return res.status(500).json({ message: "Lỗi server" });
    }
};