const memberRepo = require("../repositories/memberRepo");
const bcrypt = require("bcryptjs");

exports.getAll = async (req, res) => {
    try {
        const data = await memberRepo.getAll();
        return res.json({ success: true, data: data });
    } catch (err) {
        console.error("getAll members error:", err);
        return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    }
};

exports.getMembersWithValidMembership = async (req, res) => {
    try {
        const date = req.query.date || new Date().toISOString().split('T')[0];
        const data = await memberRepo.getMembersWithValidMembership(date);
        return res.json(data);
    } catch (err) {
        console.error("getMembersWithValidMembership error:", err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.getById = async (req, res) => {
    try {
        const data = await memberRepo.getById(req.params.id);
        return res.json(data);
    } catch (err) {
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.create = async (req, res) => {
    try {
        const { full_name, email, phone, password } = req.body;

        const exist = await memberRepo.findByEmail(email);
        if (exist) {
            return res.status(400).json({ message: "Email đã tồn tại" });
        }

        // 🔥 FIX LỖI: nếu password không gửi lên → tự set password mặc định
        const finalPassword = password || "123456";

        const hash = await bcrypt.hash(finalPassword, 10);

        await memberRepo.create(full_name, email, hash, phone);

        return res.json({
            message: "Tạo học viên thành công",
            default_password: finalPassword
        });

    } catch (err) {
        console.log(err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};
exports.update = async (req, res) => {
    try {
        const { full_name, phone, password } = req.body;
        const id = req.params.id;

        let hash = null;
        if (password) {
            hash = await bcrypt.hash(password, 10);
        }

        await memberRepo.update(id, full_name, phone, hash);

        return res.json({ message: "Cập nhật thành công" });

    } catch (err) {
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.remove = async (req, res) => {
    try {
        await memberRepo.remove(req.params.id);
        return res.json({ message: "Xóa học viên thành công" });
    } catch (err) {
        return res.status(500).json({ message: "Lỗi server" });
    }
};
