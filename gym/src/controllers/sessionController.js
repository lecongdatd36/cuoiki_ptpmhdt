const repo = require("../repositories/sessionRepo");
const memberRepo = require("../repositories/memberRepo");
const staffRepo = require("../repositories/staffRepo");
const membershipRepo = require("../repositories/membershipRepo");

exports.list = async (req, res) => {
    try {
        const rows = await repo.list();
        return res.json(rows);
    } catch (err) {
        console.error("sessions list error", err);
        return res.status(500).json({ message: err.message || "Lỗi server" });
    }
};

exports.create = async (req, res) => {
    try {
        const { member_id, date, start_time, end_time, trainer_id, status, notes } = req.body;
        if (!member_id || !date || !start_time) {
            return res.status(400).json({ message: "Thiếu học viên, ngày hoặc giờ bắt đầu" });
        }
        const memberNum = Number(member_id);
        if (!Number.isFinite(memberNum)) {
            return res.status(400).json({ message: "Học viên không hợp lệ" });
        }
        const member = await memberRepo.getById(memberNum);
        if (!member) {
            return res.status(400).json({ message: "Học viên không tồn tại" });
        }
        
        // Kiểm tra hội viên có gói tập hợp lệ
        const validMembership = await membershipRepo.getValidMembership(memberNum, date);
        if (!validMembership) {
            return res.status(400).json({ message: "Hội viên không có gói tập hợp lệ trong ngày này" });
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
            return res.status(400).json({ message: "Ngày không hợp lệ" });
        }
        const timeRegex = /^\d{2}:\d{2}(:\d{2})?$/;
        const stRaw = String(start_time).trim();
        const st = stRaw.length === 5 ? `${stRaw}:00` : stRaw;
        if (!timeRegex.test(st)) {
            return res.status(400).json({ message: "Giờ bắt đầu không hợp lệ" });
        }
        let et = null;
        if (end_time) {
            const etRaw = String(end_time).trim();
            et = etRaw.length === 5 ? `${etRaw}:00` : etRaw;
            if (!timeRegex.test(et)) {
                return res.status(400).json({ message: "Giờ kết thúc không hợp lệ" });
            }
            if (et <= st) {
                return res.status(400).json({ message: "Giờ kết thúc phải sau giờ bắt đầu" });
            }
        }
        if (trainer_id) {
            const trainerNum = Number(trainer_id);
            if (!Number.isFinite(trainerNum)) {
                return res.status(400).json({ message: "Huấn luyện viên không hợp lệ" });
            }
            const trainer = await staffRepo.getById(trainerNum);
            if (!trainer) {
                return res.status(400).json({ message: "Huấn luyện viên không tồn tại" });
            }
        }
        const row = await repo.create(memberNum, date, st, et, trainer_id || null, status || 'scheduled', notes || null);
        return res.json(row);
    } catch (err) {
        console.error("sessions create error", err);
        return res.status(500).json({ message: err.message || "Lỗi server" });
    }
};

exports.update = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ message: "ID không hợp lệ" });
        }
        const { member_id, date, start_time, end_time, trainer_id, status, notes } = req.body;
        if (!member_id || !date || !start_time) {
            return res.status(400).json({ message: "Thiếu học viên, ngày hoặc giờ bắt đầu" });
        }
        const memberNum = Number(member_id);
        if (!Number.isFinite(memberNum)) {
            return res.status(400).json({ message: "Học viên không hợp lệ" });
        }
        const member = await memberRepo.getById(memberNum);
        if (!member) {
            return res.status(400).json({ message: "Học viên không tồn tại" });
        }
        
        // Kiểm tra hội viên có gói tập hợp lệ
        const validMembership = await membershipRepo.getValidMembership(memberNum, date);
        if (!validMembership) {
            return res.status(400).json({ message: "Hội viên không có gói tập hợp lệ trong ngày này" });
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
            return res.status(400).json({ message: "Ngày không hợp lệ" });
        }
        const timeRegex = /^\d{2}:\d{2}(:\d{2})?$/;
        const stRaw = String(start_time).trim();
        const st = stRaw.length === 5 ? `${stRaw}:00` : stRaw;
        if (!timeRegex.test(st)) {
            return res.status(400).json({ message: "Giờ bắt đầu không hợp lệ" });
        }
        let et = null;
        if (end_time) {
            const etRaw = String(end_time).trim();
            et = etRaw.length === 5 ? `${etRaw}:00` : etRaw;
            if (!timeRegex.test(et)) {
                return res.status(400).json({ message: "Giờ kết thúc không hợp lệ" });
            }
            if (et <= st) {
                return res.status(400).json({ message: "Giờ kết thúc phải sau giờ bắt đầu" });
            }
        }
        if (trainer_id) {
            const trainerNum = Number(trainer_id);
            if (!Number.isFinite(trainerNum)) {
                return res.status(400).json({ message: "Huấn luyện viên không hợp lệ" });
            }
            const trainer = await staffRepo.getById(trainerNum);
            if (!trainer) {
                return res.status(400).json({ message: "Huấn luyện viên không tồn tại" });
            }
        }
        const row = await repo.update(id, memberNum, date, st, et, trainer_id || null, status || 'scheduled', notes || null);
        if (!row) return res.status(404).json({ message: "Không tìm thấy" });
        return res.json(row);
    } catch (err) {
        console.error("sessions update error", err);
        return res.status(500).json({ message: err.message || "Lỗi server" });
    }
};

exports.remove = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ message: "ID không hợp lệ" });
        }
        const row = await repo.remove(id);
        if (!row) return res.status(404).json({ message: "Không tìm thấy" });
        return res.json({ message: "Đã xoá" });
    } catch (err) {
        console.error("sessions remove error", err);
        return res.status(500).json({ message: err.message || "Lỗi server" });
    }
};

exports.getByMember = async (req, res) => {
    try {
        const member_id = Number(req.params.member_id);
        if (!Number.isFinite(member_id)) {
            return res.status(400).json({ message: "ID học viên không hợp lệ" });
        }
        const rows = await repo.getByMember(member_id);
        return res.json(rows);
    } catch (err) {
        console.error("sessions by member error", err);
        return res.status(500).json({ message: err.message || "Lỗi server" });
    }
};

exports.getByDate = async (req, res) => {
    try {
        const date = req.params.date;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return res.status(400).json({ message: "Ngày không hợp lệ" });
        }
        const rows = await repo.getByDate(date);
        return res.json(rows);
    } catch (err) {
        console.error("sessions by date error", err);
        return res.status(500).json({ message: err.message || "Lỗi server" });
    }
};