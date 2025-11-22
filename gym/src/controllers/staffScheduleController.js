const repo = require("../repositories/staffScheduleRepo");
const staffRepo = require("../repositories/staffRepo");

exports.list = async (req, res) => {
    try { const rows = await repo.list(); return res.json(rows); } catch (err) { console.error("staff schedule list error", err); return res.status(500).json({ message: err.message || "Lỗi server" }); }
};

exports.create = async (req, res) => {
    try {
        const { staff_id, date, shift, start_time, end_time, status } = req.body;
        if (!staff_id || !date) {
            return res.status(400).json({ message: "Thiếu nhân viên hoặc ngày" });
        }
        const idNum = Number(staff_id);
        if (!Number.isFinite(idNum)) {
            return res.status(400).json({ message: "Nhân viên không hợp lệ" });
        }
        const user = await staffRepo.getById(idNum);
        if (!user) {
            return res.status(400).json({ message: "Nhân viên không tồn tại" });
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
            return res.status(400).json({ message: "Ngày không hợp lệ" });
        }
        const timeRegex = /^\d{2}:\d{2}(:\d{2})?$/;
        const stRaw = start_time && String(start_time).trim();
        const etRaw = end_time && String(end_time).trim();
        const st = stRaw ? (stRaw.length === 5 ? `${stRaw}:00` : stRaw) : null;
        const et = etRaw ? (etRaw.length === 5 ? `${etRaw}:00` : etRaw) : null;
        if (st && !timeRegex.test(st)) {
            return res.status(400).json({ message: "Giờ bắt đầu không hợp lệ" });
        }
        if (et && !timeRegex.test(et)) {
            return res.status(400).json({ message: "Giờ kết thúc không hợp lệ" });
        }
        if (st && et && et <= st) {
            return res.status(400).json({ message: "Giờ kết thúc phải sau giờ bắt đầu" });
        }
        const row = await repo.create(idNum, date, shift || null, st, et, status || 'scheduled');
        return res.json(row);
    } catch (err) { console.error("staff schedule create error", err); return res.status(500).json({ message: err.message || "Lỗi server" }); }
};

exports.update = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { staff_id, date, shift, start_time, end_time, status } = req.body;
        if (!Number.isFinite(id)) {
            return res.status(400).json({ message: "ID không hợp lệ" });
        }
        const idNum = Number(staff_id);
        if (!Number.isFinite(idNum)) {
            return res.status(400).json({ message: "Nhân viên không hợp lệ" });
        }
        const user = await staffRepo.getById(idNum);
        if (!user) {
            return res.status(400).json({ message: "Nhân viên không tồn tại" });
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
            return res.status(400).json({ message: "Ngày không hợp lệ" });
        }
        const timeRegex = /^\d{2}:\d{2}(:\d{2})?$/;
        const stRaw = start_time && String(start_time).trim();
        const etRaw = end_time && String(end_time).trim();
        const st = stRaw ? (stRaw.length === 5 ? `${stRaw}:00` : stRaw) : null;
        const et = etRaw ? (etRaw.length === 5 ? `${etRaw}:00` : etRaw) : null;
        if (st && !timeRegex.test(st)) {
            return res.status(400).json({ message: "Giờ bắt đầu không hợp lệ" });
        }
        if (et && !timeRegex.test(et)) {
            return res.status(400).json({ message: "Giờ kết thúc không hợp lệ" });
        }
        if (st && et && et <= st) {
            return res.status(400).json({ message: "Giờ kết thúc phải sau giờ bắt đầu" });
        }
        const row = await repo.update(id, idNum, date, shift || null, st, et, status || 'scheduled');
        if (!row) return res.status(404).json({ message: "Không tìm thấy" });
        return res.json(row);
    } catch (err) { console.error("staff schedule update error", err); return res.status(500).json({ message: err.message || "Lỗi server" }); }
};

exports.remove = async (req, res) => {
    try { const id = Number(req.params.id); if (!Number.isFinite(id)) { return res.status(400).json({ message: "ID không hợp lệ" }); } const row = await repo.remove(id); if (!row) return res.status(404).json({ message: "Không tìm thấy" }); return res.json({ message: "Đã xoá" }); } catch (err) { console.error("staff schedule remove error", err); return res.status(500).json({ message: err.message || "Lỗi server" }); }
};