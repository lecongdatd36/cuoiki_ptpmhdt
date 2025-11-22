const memberRepo = require("../repositories/memberRepo");
const membershipRepo = require("../repositories/membershipRepo");
const planRepo = require("../repositories/planRepo");
const checkInRepo = require("../repositories/checkInRepo");
const pool = require("../db/pool");

class CheckInController {
    // Tạo QR code cho check-in
    generateQR = async (req, res) => {
        try {
            const memberId = req.user.id;
            const member = await memberRepo.getById(memberId);

            if (!member) {
                return res.status(404).json({ message: "Không tìm thấy hội viên" });
            }

            // Tạo QR code với format: MEMBER_{member_id}_{timestamp}
            const timestamp = Date.now();
            const qrCode = `MEMBER_${memberId}_${timestamp}`;

            return res.json({
                qr_code: qrCode,
                member: {
                    id: member.id,
                    full_name: member.full_name,
                    email: member.email
                }
            });
        } catch (err) {
            console.error("generateQR error:", err);
            return res.status(500).json({ message: err.message || "Lỗi server" });
        }
    }

    // Quét QR code để check-in/checkout
    scanQR = async (req, res) => {
        try {
            console.log('🔍 DEBUG: scanQR called with body:', req.body);
            const { qr_code } = req.body;

            if (!qr_code) {
                return res.status(400).json({ message: "Thiếu mã QR" });
            }

            // Parse member ID từ QR code
            const memberId = this.extractMemberIdFromQR(qr_code);
            console.log(`🔍 DEBUG: Extracted member ID: ${memberId}`);
            if (!memberId) {
                return res.status(400).json({ message: "Mã QR không hợp lệ" });
            }

            // Lấy thông tin hội viên
            console.log(`🔍 DEBUG: Looking up member with ID: ${memberId}`);
            const member = await memberRepo.getById(memberId);
            console.log(`🔍 DEBUG: Member lookup result:`, member ? 'Found' : 'Not found');
            if (!member) {
                return res.status(404).json({ message: "Không tìm thấy hội viên" });
            }

            // Lấy ngày hiện tại
            const today = new Date().toISOString().split('T')[0];
            const currentTime = new Date().toTimeString().split(' ')[0];

            // Kiểm tra hội viên có gói tập hợp lệ
            const validMembership = await membershipRepo.getValidMembership(memberId, today);
            if (!validMembership) {
                // Kiểm tra xem có gói nào đã hết hạn không
                const expiredMembership = await membershipRepo.getByMember(memberId);
                if (expiredMembership.length > 0) {
                    const latestMembership = expiredMembership[0];
                    const todayDate = new Date(today);
                    const endDate = new Date(latestMembership.end_date);
                    
                    if (endDate < todayDate) {
                        return res.status(400).json({ 
                            message: "Gói tập đã hết hạn. Vui lòng mua gói mới để tiếp tục sử dụng dịch vụ." 
                        });
                    }
                }
                return res.status(400).json({ message: "Hội viên không có gói tập hợp lệ" });
            }

            // Lấy thông tin gói tập
            const plan = await planRepo.getById(validMembership.plan_id);
            if (!plan) {
                return res.status(404).json({ message: "Không tìm thấy gói tập" });
            }

            // 🔥 QUAN TRỌNG: Kiểm tra trạng thái check-in cuối cùng để xác định là check-in hay check-out
            const lastStatus = await this.getLastCheckInStatus(memberId);
            
            // 🔥 TRƯỚC TIÊN: Kiểm tra xem có check-in nào chưa checkout không - bất kể trạng thái cuối cùng
            const existingCheckinResult = await pool.query(
                `SELECT * FROM check_ins 
                 WHERE member_id = $1 
                 AND check_in_date = $2 
                 AND check_out_time IS NULL
                 ORDER BY check_in_time DESC 
                 LIMIT 1`,
                [memberId, today]
            );
            
            const existingCheckin = existingCheckinResult.rows[0];
            
            // 🔥 DEBUG: Log trạng thái để kiểm tra
            console.log(`🔍 DEBUG: Member ${member.full_name} (ID: ${memberId}) - Last status: ${lastStatus}`);
            console.log(`🔍 DEBUG: QR Code: ${qr_code}`);
            console.log(`🔍 DEBUG: Found unchecked record:`, existingCheckin ? `Yes (ID: ${existingCheckin.id})` : 'No');
            
            // 🔥 DEBUG: Kiểm tra chi tiết trong database
            const debugResult = await pool.query(
                `SELECT check_in_time, check_out_time, status 
                 FROM check_ins 
                 WHERE member_id = $1 AND check_in_date = $2 
                 ORDER BY check_in_time DESC 
                 LIMIT 1`,
                [memberId, today]
            );
            if (debugResult.rows.length > 0) {
                const lastRecord = debugResult.rows[0];
                console.log(`🔍 DEBUG: Last DB record:`, lastRecord);
                console.log(`🔍 DEBUG: Check-out time:`, lastRecord.check_out_time);
                console.log(`🔍 DEBUG: Is checked out?`, lastRecord.check_out_time !== null);
            } else {
                console.log(`🔍 DEBUG: No records found for today`);
            }
            
            // 🔥 Nếu có check-in chưa checkout → thực hiện check-out (bất kể lastStatus là gì)
            if (existingCheckin) {
                console.log(`🔍 DEBUG: Found unchecked record #${existingCheckin.id} - performing CHECKOUT`);
                
                // 🔥 CHECKOUT TẤT CẢ các record chưa checkout
                const currentTime = new Date().toTimeString().split(' ')[0];
                const allUncheckedResult = await pool.query(
                    `UPDATE check_ins 
                     SET check_out_time = $1, status = 'checked_out' 
                     WHERE member_id = $2 
                     AND check_in_date = $3 
                     AND check_out_time IS NULL
                     RETURNING *`,
                    [currentTime, memberId, today]
                );
                
                const checkedOutCount = allUncheckedResult.rows.length;
                console.log(`🔍 DEBUG: Checked out ${checkedOutCount} records at once`);
                
                return res.json({
                    message: `Checkout thành công ${checkedOutCount} lần check-in! Gói tháng hết hạn ${new Date(validMembership.end_date).toLocaleDateString('vi-VN')}`,
                    member: {
                        id: member.id,
                        full_name: member.full_name,
                        email: member.email,
                        plan: plan.name
                    },
                    check_out_time: currentTime,
                    remaining_sessions: validMembership.remaining_sessions,
                    end_date: validMembership.end_date,
                    action: 'checkout',
                    checked_out_count: checkedOutCount
                });
            } else {
                // 🔥 Nếu không có check-in chưa checkout → tạo check-in mới
                console.log(`🔍 DEBUG: No unchecked records found - creating new CHECK-IN`);
            }
            
            // 🔥 Nếu KHÔNG có check-in chưa checkout → kiểm tra lastStatus để quyết định
            console.log(`🔍 DEBUG: No unchecked records found - checking lastStatus: ${lastStatus}`);
            
            // Nếu trạng thái cuối cùng là đã check-in nhưng chưa check-out → thực hiện check-out
            if (lastStatus === 'checked_in') {
                console.log(`🔍 DEBUG: lastStatus is 'checked_in' but no unchecked records found - this shouldn't happen!`);
                // Trong trường hợp này, tạo check-in mới để tránh lỗi
            }
            
            // 🔥 Nếu không có check-in chưa checkout → thực hiện check-in mới
            console.log(`🔍 DEBUG: No unchecked records found - performing CHECK-IN action`);
            
            // Logic xử lý dựa trên loại gói tập
            if (plan.sessions_limit && plan.sessions_limit > 0) {
                // Gói buổi: Có thể check-in nhiều lần trong ngày, mỗi lần trừ 1 buổi
                console.log(`🔍 DEBUG: Processing session package check-in`);
                const result = await this.processCheckin(memberId, today, currentTime, qr_code, validMembership, plan);
                
                if (!result.success) {
                    return res.status(400).json({ message: result.message });
                }

                return res.json({
                    message: result.message,
                    member: {
                        id: member.id,
                        full_name: member.full_name,
                        email: member.email,
                        plan: plan.name
                    },
                    check_in_time: currentTime,
                    remaining_sessions: result.remaining_sessions,
                    end_date: validMembership.end_date,
                    action: 'checkin' // 🔥 Thêm thông tin để debug
                });
            } else {
                console.log(`🔍 DEBUG: Processing monthly package check-in`);
                // Gói tháng: Có thể check-in nhiều lần trong ngày, mỗi lần tạo record mới
                const result = await this.processCheckin(memberId, today, currentTime, qr_code, validMembership, plan);
                
                if (!result.success) {
                    return res.status(400).json({ message: result.message });
                }

                return res.json({
                    message: result.message,
                    member: {
                        id: member.id,
                        full_name: member.full_name,
                        email: member.email,
                        plan: plan.name
                    },
                    check_in_time: currentTime,
                    remaining_sessions: result.remaining_sessions,
                    end_date: validMembership.end_date,
                    action: 'checkin' // 🔥 Thêm thông tin để debug
                });
            }
        } catch (err) {
            console.error("scanQR error:", err);
            return res.status(500).json({ message: err.message || "Lỗi server" });
        }
    }

    // Xử lý check-in
    processCheckin = async (memberId, today, currentTime, qrCode, membership, plan) => {
        try {
            // Logic cho gói buổi
            if (plan.sessions_limit && plan.sessions_limit > 0) {
                // Kiểm tra còn buổi không
                if (membership.remaining_sessions <= 0) {
                    return {
                        success: false,
                        message: "Gói tập đã hết buổi. Vui lòng mua thêm gói mới."
                    };
                }

                // KHÔNG giảm số buổi còn lại khi check-in nữa
                // Sẽ giảm khi checkout hoàn tất

                // Tạo check-in record với QR code unique
                const uniqueQrCode = `${qrCode}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                await checkInRepo.create(memberId, today, currentTime, uniqueQrCode, 'Check-in gói buổi');

                return {
                    success: true,
                    message: `Check-in thành công! Vui lòng check-out khi kết thúc buổi tập.`,
                    remaining_sessions: membership.remaining_sessions // Giữ nguyên số buổi, chưa trừ
                };
            }

            // Logic cho gói tháng
            else {
                // Gói tháng có thể check-in nhiều lần trong ngày
                // Không cần kiểm tra đã check-in chưa, cho phép check-in nhiều lần

                // Tạo check-in record mới với QR code unique
                const uniqueQrCode = `${qrCode}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                await checkInRepo.create(memberId, today, currentTime, uniqueQrCode, 'Check-in gói tháng');

                return {
                    success: true,
                    message: `Check-in thành công! Gói tháng hết hạn ${new Date(membership.end_date).toLocaleDateString('vi-VN')}`,
                    remaining_sessions: null
                };
            }
        } catch (err) {
            console.error("processCheckin error:", err);
            throw err;
        }
    }

    // Xử lý checkout
    processCheckout = async (existingCheckin, membership, plan) => {
        try {
            // Cập nhật checkout time và status
            const result = await checkInRepo.checkout(existingCheckin.id);

            let message = '';
            let remaining_sessions = null;

            if (plan.sessions_limit && plan.sessions_limit > 0) {
                // Gói buổi: CHỈ trừ buổi khi checkout hoàn tất
                const updatedMembership = await membershipRepo.decrementRemainingSessions(membership.id);
                message = `Checkout thành công! Còn lại ${updatedMembership.remaining_sessions} buổi.`;
                remaining_sessions = updatedMembership.remaining_sessions;
            } else {
                // Gói tháng
                message = `Checkout thành công! Gói tháng hết hạn ${new Date(membership.end_date).toLocaleDateString('vi-VN')}`;
                remaining_sessions = null;
            }

            return {
                message: message,
                check_out_time: result.check_out_time,
                remaining_sessions: remaining_sessions
            };
        } catch (err) {
            console.error("processCheckout error:", err);
            throw err;
        }
    }

    // Member tự scan QR của chính mình
    memberScanQR = async (req, res) => {
        try {
            const memberId = req.user.id;
            const { qr_code } = req.body;
            
            if (!qr_code) {
                return res.status(400).json({ message: "Thiếu mã QR" });
            }

            // Kiểm tra QR code có thuộc về member này không
            const qrMemberId = this.extractMemberIdFromQR(qr_code);
            if (qrMemberId !== memberId) {
                return res.status(403).json({ message: "Bạn không thể scan QR của người khác" });
            }

            // Reuse logic từ scanQR
            const result = await this.scanQR(req, res);
            return result;
        } catch (err) {
            console.error("memberScanQR error:", err);
            return res.status(500).json({ message: err.message || "Lỗi server" });
        }
    }

    // Lấy danh sách check-in theo ngày
    getCheckInsByDate = async (req, res) => {
        try {
            const { date } = req.params;

            if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
                return res.status(400).json({ message: "Ngày không hợp lệ" });
            }

            const checkins = await checkInRepo.listByDate(date);
            return res.json(checkins);
        } catch (err) {
            console.error("getCheckInsByDate error:", err);
            return res.status(500).json({ message: err.message || "Lỗi server" });
        }
    }

    // Lấy lịch sử check-in của hội viên
    getMemberCheckIns = async (req, res) => {
        try {
            const memberId = req.params.member_id;
            const requestingUserId = req.user.id;
            const userRole = req.user.role;

            // Kiểm tra quyền truy cập
            if (userRole === 'MEMBER' && requestingUserId !== parseInt(memberId)) {
                return res.status(403).json({ message: "Bạn chỉ có thể xem lịch sử của chính mình" });
            }

            const checkins = await checkInRepo.listByMember(memberId);
            return res.json(checkins);
        } catch (err) {
            console.error("getMemberCheckIns error:", err);
            return res.status(500).json({ message: err.message || "Lỗi server" });
        }
    }

    // Thống kê check-in hôm nay
    getTodayStats = async (req, res) => {
        try {
            const stats = await checkInRepo.getTodayStats();
            return res.json(stats);
        } catch (err) {
            console.error("getTodayStats error:", err);
            return res.status(500).json({ message: err.message || "Lỗi server" });
        }
    }

    // Checkout thủ công cho check-in hiện tại
    checkout = async (req, res) => {
        try {
            const { member_id } = req.body;

            if (!member_id) {
                return res.status(400).json({ message: "Thiếu ID hội viên" });
            }

            // Tìm check-in chưa checkout của hội viên hôm nay
            const existingCheckin = await checkInRepo.findCheckedInToday(member_id);

            if (!existingCheckin) {
                return res.status(400).json({ message: "Không tìm thấy check-in chưa checkout" });
            }

            // Lấy thông tin membership và plan để xử lý trừ buổi
            const membership = await membershipRepo.findActiveMembership(member_id);
            if (!membership) {
                return res.status(400).json({ message: "Không tìm thấy gói tập hợp lệ" });
            }

            const plan = await planRepo.findById(membership.plan_id);
            if (!plan) {
                return res.status(400).json({ message: "Không tìm thấy thông tin gói tập" });
            }

            // Thực hiện checkout
            const result = await checkInRepo.checkout(existingCheckin.id);

            let message = "Checkout thành công";
            let remaining_sessions = null;

            // CHỈ trừ buổi khi checkout hoàn tất (gói buổi)
            if (plan.sessions_limit && plan.sessions_limit > 0) {
                const updatedMembership = await membershipRepo.decrementRemainingSessions(membership.id);
                message = `Checkout thành công! Còn lại ${updatedMembership.remaining_sessions} buổi.`;
                remaining_sessions = updatedMembership.remaining_sessions;
            }

            return res.json({
                message: message,
                check_out_time: result.check_out_time,
                remaining_sessions: remaining_sessions
            });
        } catch (err) {
            console.error("checkout error:", err);
            return res.status(500).json({ message: err.message || "Lỗi server" });
        }
    }

    // Kiểm tra trạng thái check-in cuối cùng của member
    getLastCheckInStatus = async (memberId) => {
        try {
            const today = new Date().toISOString().split('T')[0];
            
            // Tìm tất cả check-in của member trong ngày hôm nay, sắp xếp theo thời gian mới nhất
            const result = await pool.query(
                `SELECT * FROM check_ins 
                 WHERE member_id = $1 AND check_in_date = $2 
                 ORDER BY check_in_time DESC 
                 LIMIT 1`,
                [memberId, today]
            );
            
            const lastCheckIn = result.rows[0];
            
            console.log(`🔍 getLastCheckInStatus DEBUG: Found ${result.rows.length} records for member ${memberId} on ${today}`);
            
            if (!lastCheckIn) {
                console.log(`🔍 getLastCheckInStatus DEBUG: No check-in found today - returning 'none'`);
                return 'none'; // Chưa có check-in nào trong ngày
            }
            
            console.log(`🔍 getLastCheckInStatus DEBUG: Last check-in record:`, {
                id: lastCheckIn.id,
                check_in_time: lastCheckIn.check_in_time,
                check_out_time: lastCheckIn.check_out_time,
                status: lastCheckIn.status,
                qr_code: lastCheckIn.qr_code
            });
            
            // Nếu có check-in và chưa checkout
            if (!lastCheckIn.check_out_time) {
                console.log(`🔍 getLastCheckInStatus DEBUG: check_out_time is null - returning 'checked_in'`);
                return 'checked_in';
            }
            
            // Nếu đã checkout rồi
            console.log(`🔍 getLastCheckInStatus DEBUG: check_out_time exists - returning 'checked_out'`);
            return 'checked_out';
        } catch (err) {
            console.error("getLastCheckInStatus error:", err);
            return 'none';
        }
    }

    // Helper function để extract member ID từ QR code
    extractMemberIdFromQR = (qrCode) => {
        try {
            // Format: MEMBER_{member_id}_{timestamp}
            const parts = qrCode.split('_');
            if (parts.length >= 2 && parts[0] === 'MEMBER') {
                const memberId = parseInt(parts[1]);
                return isNaN(memberId) ? null : memberId;
            }
            return null;
        } catch (err) {
            console.error("extractMemberIdFromQR error:", err);
            return null;
        }
    }
}

module.exports = new CheckInController();