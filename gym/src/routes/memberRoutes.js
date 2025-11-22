const router = require("express").Router();
const controller = require("../controllers/memberController");
const { auth } = require("../middleware/auth");

// lấy danh sách member
router.get("/", auth(["ADMIN", "STAFF"]), controller.getAll);

// lấy danh sách member có membership hợp lệ
router.get("/valid-memberships", auth(["ADMIN", "STAFF"]), controller.getMembersWithValidMembership);

// lấy 1 member theo id
router.get("/:id", auth(["ADMIN", "STAFF"]), controller.getById);

// admin hoặc staff thêm member
router.post("/", auth(["ADMIN", "STAFF"]), controller.create);

// admin hoặc staff cập nhật member
router.put("/:id", auth(["ADMIN", "STAFF"]), controller.update);

// admin xoá member
router.delete("/:id", auth(["ADMIN"]), controller.remove);

module.exports = router;
