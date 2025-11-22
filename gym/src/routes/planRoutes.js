const router = require("express").Router();
const controller = require("../controllers/planController");
const { auth } = require("../middleware/auth");

// Lấy tất cả gói (STAFF/ADMIN/MEMBER)
router.get("/", auth(["ADMIN", "STAFF", "MEMBER"]), controller.getAll);

// Tạo gói tập (ADMIN)
router.post("/", auth(["ADMIN"]), controller.create);

// Cập nhật (ADMIN)
router.put("/:id", auth(["ADMIN"]), controller.update);

// Xóa (ADMIN)
router.delete("/:id", auth(["ADMIN"]), controller.remove);

module.exports = router;
