const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const userRepo = require("../repositories/userRepo");
bcrypt.hash("admin123", 10).then(hash => {
    console.log("HASH NEW:", hash);
});
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await userRepo.findByEmail(email);
        if (!user) {
            return res.status(400).json({ message: "Email không tồn tại" });
        }

        const match = await bcrypt.compare(password, user.password);
        if (!match) {
            return res.status(400).json({ message: "Sai mật khẩu" });
        }

        // tạo token
        const token = jwt.sign(
            { id: user.id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        return res.json({
            token,
            role: user.role,
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email,
                role: user.role
            }
        });

    } catch (err) {
        console.log(err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};

exports.registerAdmin = async (req, res) => {
    try {
        const { full_name, email, password, phone } = req.body;

        // Validation dữ liệu đầu vào
        if (!full_name || !email || !password) {
            return res.status(400).json({ message: "Thiếu thông tin bắt buộc" });
        }

        // Kiểm tra định dạng email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ message: "Email không hợp lệ" });
        }

        // Kiểm tra độ mạnh mật khẩu
        if (password.length < 6) {
            return res.status(400).json({ message: "Mật khẩu phải có ít nhất 6 ký tự" });
        }

        const exist = await userRepo.findByEmail(email);
        if (exist) {
            return res.status(400).json({ message: "Email đã tồn tại" });
        }

        const hash = await bcrypt.hash(password, 10);

        await userRepo.createUser(full_name, email, hash, phone, 'ADMIN');

        // Log người tạo admin mới
        const creator = req.user; // từ middleware auth
        console.log(`[SECURITY] Admin ${creator.email} (ID: ${creator.id}) vừa tạo admin mới: ${email}`);

        return res.json({ 
            message: "Tạo tài khoản admin thành công",
            user: { full_name, email, role: 'ADMIN' }
        });

    } catch (err) {
        console.error("registerAdmin error:", err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};


exports.registerMember = async (req, res) => {
    try {
        const { full_name, email, password, phone } = req.body;

        const exist = await userRepo.findByEmail(email);
        if (exist) {
            return res.status(400).json({ message: "Email đã tồn tại" });
        }

        const hash = await bcrypt.hash(password, 10);

        await userRepo.createMember(full_name, email, hash, phone);

        return res.json({ message: "Tạo tài khoản thành công" });

    } catch (err) {
        console.log(err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};

// Đổi mật khẩu cho MEMBER
exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const userId = req.user.id;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ message: "Thiếu mật khẩu hiện tại hoặc mật khẩu mới" });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({ message: "Mật khẩu mới phải có ít nhất 6 ký tự" });
        }

        // Lấy thông tin user hiện tại
        const user = await userRepo.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "Không tìm thấy người dùng" });
        }

        // Kiểm tra mật khẩu hiện tại
        const isValidPassword = await bcrypt.compare(currentPassword, user.password);
        if (!isValidPassword) {
            return res.status(400).json({ message: "Mật khẩu hiện tại không đúng" });
        }

        // Hash mật khẩu mới và cập nhật
        const hash = await bcrypt.hash(newPassword, 10);
        await userRepo.updatePassword(userId, hash);

        return res.json({ message: "Đổi mật khẩu thành công" });

    } catch (err) {
        console.error("changePassword error:", err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};

// Lấy thông tin cá nhân
exports.getProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await userRepo.findById(userId);
        
        if (!user) {
            return res.status(404).json({ message: "Không tìm thấy người dùng" });
        }

        return res.json({
            id: user.id,
            full_name: user.full_name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            status: user.status,
            qr_code: user.qr_code,
            created_at: user.created_at
        });

    } catch (err) {
        console.error("getProfile error:", err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};

// Cập nhật thông tin cá nhân
exports.updateProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const { full_name, phone } = req.body;

        if (!full_name) {
            return res.status(400).json({ message: "Tên không được để trống" });
        }

        await userRepo.updateProfile(userId, full_name, phone);
        
        return res.json({ message: "Cập nhật thông tin thành công" });

    } catch (err) {
        console.error("updateProfile error:", err);
        return res.status(500).json({ message: "Lỗi server" });
    }
};
