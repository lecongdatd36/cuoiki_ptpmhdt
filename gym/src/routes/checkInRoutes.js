const router = require("express").Router();
const controller = require("../controllers/checkInController");
const { auth } = require("../middleware/auth");

// Tạo QR code cho check-in (hội viên hoặc nhân viên)
router.post("/generate-qr", auth(["MEMBER", "STAFF", "ADMIN"]), controller.generateQR);

// Quét QR code để check-in (nhân viên hoặc admin)
router.post("/scan", auth(["STAFF", "ADMIN"]), controller.scanQR);

// Quét QR code cho member tự scan (member scan QR của chính mình)
router.post("/member-scan", auth(["MEMBER"]), controller.memberScanQR);

// Lấy danh sách check-in theo ngày
router.get("/by-date/:date", auth(["STAFF", "ADMIN"]), controller.getCheckInsByDate);

// Lấy lịch sử check-in của hội viên
router.get("/member/:member_id", auth(["MEMBER", "STAFF", "ADMIN"]), controller.getMemberCheckIns);

// Thống kê check-in hôm nay
router.get("/today-stats", auth(["STAFF", "ADMIN"]), controller.getTodayStats);

// Checkout cho check-in hiện tại
router.post("/checkout", auth(["STAFF", "ADMIN"]), controller.checkout);

// Test route để kiểm tra logic quét QR (không cần auth)
router.post("/test-scan", controller.scanQR);

// Test route để xem members hiện có
router.get("/test-members", async (req, res) => {
    try {
        const memberRepo = require("../repositories/memberRepo");
        const members = await memberRepo.getAll();
        res.json({ members: members.map(m => ({ id: m.id, name: m.full_name, email: m.email })) });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Test route để kiểm tra membership của member
router.get("/test-membership/:memberId", async (req, res) => {
    try {
        const membershipRepo = require("../repositories/membershipRepo");
        const today = new Date().toISOString().split('T')[0];
        const membership = await membershipRepo.getValidMembership(req.params.memberId, today);
        
        if (!membership) {
            // Check if there are any expired memberships
            const allMemberships = await membershipRepo.getByMember(req.params.memberId);
            res.json({ 
                valid: false, 
                message: "No valid membership found",
                all_memberships: allMemberships,
                today: today
            });
        } else {
            res.json({ 
                valid: true, 
                membership: {
                    id: membership.id,
                    plan_name: membership.plan_name,
                    sessions_limit: membership.sessions_limit,
                    remaining_sessions: membership.remaining_sessions,
                    start_date: membership.start_date,
                    end_date: membership.end_date
                }
            });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;