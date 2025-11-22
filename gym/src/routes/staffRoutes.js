const router = require("express").Router();
const controller = require("../controllers/staffController");
const { auth } = require("../middleware/auth");

// ADMIN xem tất cả nhân viên
router.get("/", auth(["ADMIN"]), controller.getAll);

// PUBLIC: MEMBER và ADMIN xem danh sách huấn luyện viên (chỉ STAFF role)
router.get("/trainers/public", auth(["MEMBER", "ADMIN"]), controller.getTrainers);

// ADMIN xem 1 nhân viên
router.get("/:id", auth(["ADMIN"]), controller.getById);

// ADMIN tạo nhân viên
router.post("/", auth(["ADMIN"]), controller.create);

// ADMIN cập nhật nhân viên
router.put("/:id", auth(["ADMIN"]), controller.update);

// ADMIN xóa nhân viên
router.delete("/:id", auth(["ADMIN"]), controller.remove);

module.exports = router;
