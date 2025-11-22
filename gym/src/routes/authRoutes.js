const router = require("express").Router();
const controller = require("../controllers/authController");
const { auth } = require("../middleware/auth");

// đăng nhập chung
router.post("/login", controller.login);

// đăng ký MEMBER
router.post("/register", controller.registerMember);

// đăng ký ADMIN - CHỈ ADMIN ĐÃ ĐĂNG NHẬP MỚI ĐƯỢC TẠO ADMIN MỚI
router.post("/register-admin", auth(["ADMIN"]), controller.registerAdmin);

// Tạm thời: đăng ký ADMIN không cần auth (sẽ xóa sau)
router.post("/register-admin-temp", controller.registerAdmin);

// Đổi mật khẩu cho MEMBER
router.post("/change-password", auth(["MEMBER"]), controller.changePassword);

// Lấy thông tin cá nhân
router.get("/profile", auth(["MEMBER"]), controller.getProfile);

// Cập nhật thông tin cá nhân
router.put("/profile", auth(["MEMBER"]), controller.updateProfile);

module.exports = router;
