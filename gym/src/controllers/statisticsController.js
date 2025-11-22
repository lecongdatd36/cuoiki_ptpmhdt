const statisticsRepo = require("../repositories/statisticsRepo");

class StatisticsController {
    // Thống kê tổng quát dashboard
    async getDashboardStats(req, res) {
        try {
            const stats = await statisticsRepo.getDashboardStats();
            return res.json({
                success: true,
                data: stats
            });
        } catch (error) {
            console.error("Dashboard stats error:", error);
            return res.status(500).json({
                success: false,
                message: "Lỗi server khi lấy thống kê"
            });
        }
    }

    // Doanh thu theo tháng
    async getRevenueByMonth(req, res) {
        try {
            const { year, month } = req.params;
            
            if (!year || !month) {
                return res.status(400).json({
                    success: false,
                    message: "Thiếu thông tin tháng/năm"
                });
            }

            const revenue = await statisticsRepo.getRevenueByMonth(parseInt(year), parseInt(month));
            return res.json({
                success: true,
                data: revenue
            });
        } catch (error) {
            console.error("Revenue by month error:", error);
            return res.status(500).json({
                success: false,
                message: "Lỗi server khi lấy doanh thu tháng"
            });
        }
    }

    // Doanh thu theo khoảng thời gian
    async getRevenueByDateRange(req, res) {
        try {
            const { start_date, end_date } = req.query;
            
            if (!start_date || !end_date) {
                return res.status(400).json({
                    success: false,
                    message: "Thiếu ngày bắt đầu/kết thúc"
                });
            }

            const revenue = await statisticsRepo.getRevenueByDateRange(start_date, end_date);
            return res.json({
                success: true,
                data: revenue
            });
        } catch (error) {
            console.error("Revenue by date range error:", error);
            return res.status(500).json({
                success: false,
                message: "Lỗi server khi lấy doanh thu theo ngày"
            });
        }
    }

    // Doanh thu theo gói tập
    async getRevenueByPlan(req, res) {
        try {
            const { start_date, end_date } = req.query;
            
            if (!start_date || !end_date) {
                return res.status(400).json({
                    success: false,
                    message: "Thiếu ngày bắt đầu/kết thúc"
                });
            }

            const revenue = await statisticsRepo.getRevenueByPlan(start_date, end_date);
            return res.json({
                success: true,
                data: revenue
            });
        } catch (error) {
            console.error("Revenue by plan error:", error);
            return res.status(500).json({
                success: false,
                message: "Lỗi server khi lấy doanh thu theo gói"
            });
        }
    }

    // Top gói tập bán chạy
    async getTopSellingPlans(req, res) {
        try {
            const { start_date, end_date, limit = 5 } = req.query;
            
            if (!start_date || !end_date) {
                return res.status(400).json({
                    success: false,
                    message: "Thiếu ngày bắt đầu/kết thúc"
                });
            }

            const topPlans = await statisticsRepo.getTopSellingPlans(parseInt(limit), start_date, end_date);
            return res.json({
                success: true,
                data: topPlans
            });
        } catch (error) {
            console.error("Top selling plans error:", error);
            return res.status(500).json({
                success: false,
                message: "Lỗi server khi lấy top gói tập"
            });
        }
    }

    // Xu hướng doanh thu (7, 30, 90 ngày)
    async getRevenueTrend(req, res) {
        try {
            const { days = 7 } = req.query;
            const validDays = [7, 30, 90];
            
            if (!validDays.includes(parseInt(days))) {
                return res.status(400).json({
                    success: false,
                    message: "Số ngày không hợp lệ. Chọn 7, 30 hoặc 90"
                });
            }

            const trend = await statisticsRepo.getRevenueTrend(parseInt(days));
            return res.json({
                success: true,
                data: trend
            });
        } catch (error) {
            console.error("Revenue trend error:", error);
            return res.status(500).json({
                success: false,
                message: "Lỗi server khi lấy xu hướng doanh thu"
            });
        }
    }

    // Báo cáo tổng hợp
    async getComprehensiveReport(req, res) {
        try {
            const { start_date, end_date } = req.query;
            
            if (!start_date || !end_date) {
                return res.status(400).json({
                    success: false,
                    message: "Thiếu ngày bắt đầu/kết thúc"
                });
            }

            console.log(`Getting comprehensive report for ${start_date} to ${end_date}`);

            const [revenueByDate, revenueByPlan, topPlans] = await Promise.all([
                statisticsRepo.getRevenueByDateRange(start_date, end_date),
                statisticsRepo.getRevenueByPlan(start_date, end_date),
                statisticsRepo.getTopSellingPlans(5, start_date, end_date)
            ]);

            console.log('Revenue by date:', revenueByDate.length, 'records');
            console.log('Revenue by plan:', revenueByPlan.length, 'records');
            console.log('Top plans:', topPlans.length, 'records');

            const totalRevenue = revenueByDate.reduce((sum, item) => sum + parseFloat(item.daily_revenue || 0), 0);
            const totalTransactions = revenueByDate.reduce((sum, item) => sum + parseInt(item.daily_transactions || 0), 0);

            const summary = {
                total_revenue: totalRevenue,
                total_transactions: totalTransactions,
                avg_transaction: totalTransactions > 0 ? totalRevenue / totalTransactions : 0,
                date_range: { start_date, end_date }
            };

            console.log('Summary:', summary);

            return res.json({
                success: true,
                data: {
                    summary,
                    daily_revenue: revenueByDate,
                    revenue_by_plan: revenueByPlan,
                    top_selling_plans: topPlans
                }
            });
        } catch (error) {
            console.error("Comprehensive report error:", error);
            return res.status(500).json({
                success: false,
                message: "Lỗi server khi lấy báo cáo tổng hợp"
            });
        }
    }
}

module.exports = new StatisticsController();