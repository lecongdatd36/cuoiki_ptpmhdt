const router = require("express").Router();
const statisticsController = require("../controllers/statisticsController");
const { auth } = require("../middleware/auth");

// Dashboard stats - tổng quan
router.get("/dashboard", auth(["ADMIN", "STAFF"]), statisticsController.getDashboardStats);

// Doanh thu theo tháng
router.get("/revenue/month/:year/:month", auth(["ADMIN", "STAFF"]), statisticsController.getRevenueByMonth);

// Doanh thu theo khoảng thời gian
router.get("/revenue/date-range", auth(["ADMIN", "STAFF"]), statisticsController.getRevenueByDateRange);

// Doanh thu theo gói tập
router.get("/revenue/by-plan", auth(["ADMIN", "STAFF"]), statisticsController.getRevenueByPlan);

// Top gói tập bán chạy
router.get("/top-plans", auth(["ADMIN", "STAFF"]), statisticsController.getTopSellingPlans);

// Xu hướng doanh thu (7, 30, 90 ngày)
router.get("/revenue/trend", auth(["ADMIN", "STAFF"]), statisticsController.getRevenueTrend);

// Báo cáo tổng hợp đầy đủ
router.get("/comprehensive-report", auth(["ADMIN"]), statisticsController.getComprehensiveReport);

module.exports = router;