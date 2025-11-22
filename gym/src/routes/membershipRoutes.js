const express = require("express");
const router = express.Router();
const membershipController = require("../controllers/membershipController");
const { auth } = require("../middleware/auth");

// ADMIN + STAFF được phép đăng ký gói tập
router.post("/register", auth(["ADMIN", "STAFF"]), membershipController.register);

// MEMBER tự mua gói tập
router.post("/buy", auth(["MEMBER"]), membershipController.buyMembership);

// Tất cả role đều xem memberships
router.get("/member/:id", auth(["ADMIN", "STAFF", "MEMBER"]), membershipController.getByMember);
// Lấy toàn bộ memberships
router.get("/all", auth(["ADMIN", "STAFF"]), membershipController.getAll);
// Lấy 1 membership theo id
router.get("/:id", auth(["ADMIN", "STAFF"]), membershipController.getOne);
// Xoá đăng ký (ADMIN/STAFF)
router.delete("/:id", auth(["ADMIN", "STAFF"]), membershipController.remove);

// Gia hạn gói
router.post("/:id/renew", auth(["ADMIN", "STAFF"]), membershipController.renew);
// Nâng cấp gói
router.post("/:id/upgrade", auth(["ADMIN", "STAFF"]), membershipController.upgrade);
// Chuyển nhượng gói
router.post("/:id/transfer", auth(["ADMIN", "STAFF"]), membershipController.transfer);
router.get("/:id/transactions", auth(["ADMIN", "STAFF"]), membershipController.listTransactions);
router.get("/:id/history", auth(["ADMIN", "STAFF"]), membershipController.listHistory);
router.put("/transactions/:txId/status", auth(["ADMIN", "STAFF"]), membershipController.updateTransactionStatus);

module.exports = router;
