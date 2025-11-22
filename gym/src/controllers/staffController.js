const staffRepo = require("../repositories/staffRepo");
const bcrypt = require("bcryptjs");

exports.getAll = async (req, res) => {
    try {
        const data = await staffRepo.getAll();
        return res.json(data);
    } catch (err) {
        console.log(err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.getTrainers = async (req, res) => {
    try {
        console.log('getTrainers called, user:', req.user);
        // Lấy danh sách huấn luyện viên (chỉ STAFF role, không lấy ADMIN)
        const data = await staffRepo.getTrainers();
        console.log('Trainers data:', data);
        return res.json(data);
    } catch (err) {
        console.log('getTrainers error:', err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.getById = async (req, res) => {
    try {
        const data = await staffRepo.getById(req.params.id);
        if (!data) {
            return res.status(404).json({ message: "Không tìm thấy" });
        }
        return res.json(data);
    } catch (err) {
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.create = async (req, res) => {
    try {
        const { full_name, email, phone, password, role, status } = req.body;

        // Check email tồn tại chưa
        const exist = await staffRepo.findByEmail(email);
        if (exist) {
            return res.status(400).json({ message: "Email đã tồn tại" });
        }

        if (!full_name || !email || !password) {
            return res.status(400).json({ message: "Thiếu dữ liệu bắt buộc" });
        }

        const r = (role || 'STAFF');
        const s = (status || 'active');
        if (!['STAFF', 'ADMIN'].includes(r)) {
            return res.status(400).json({ message: "Vai trò không hợp lệ" });
        }
        if (!['active', 'inactive'].includes(s)) {
            return res.status(400).json({ message: "Trạng thái không hợp lệ" });
        }

        const hash = await bcrypt.hash(password, 10);

        await staffRepo.create(full_name, email, hash, phone, r, s);

        return res.json({ message: "Tạo nhân viên thành công" });

    } catch (err) {
        console.log(err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.update = async (req, res) => {
    try {
        const { full_name, phone, password, role, status } = req.body;
        const id = req.params.id;

        let hash = null;
        if (password) {
            hash = await bcrypt.hash(password, 10);
        }

        const r = role;
        const s = status;
        if (r && !['STAFF', 'ADMIN'].includes(r)) {
            return res.status(400).json({ message: "Vai trò không hợp lệ" });
        }
        if (s && !['active', 'inactive'].includes(s)) {
            return res.status(400).json({ message: "Trạng thái không hợp lệ" });
        }

        await staffRepo.update(id, full_name, phone, hash, r, s);

        return res.json({ message: "Cập nhật thành công" });

    } catch (err) {
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.remove = async (req, res) => {
    try {
        const id = req.params.id;
        const data = await staffRepo.getById(id);
        if (!data) {
            return res.status(404).json({ message: "Không tìm thấy" });
        }
        if (data.role === 'ADMIN') {
            return res.status(403).json({ message: "Không thể xoá ADMIN" });
        }
        await staffRepo.remove(id);
        return res.json({ message: "Xóa nhân viên thành công" });
    } catch (err) {
        return res.status(500).json({ message: "Lỗi server" });
    }
};
