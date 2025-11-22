/**
 * Script kiểm tra dữ liệu orphan trước khi apply migrations
 * Chạy script này để xem có dữ liệu không hợp lệ không
 * Không thực hiện xóa dữ liệu - chỉ kiểm tra và báo cáo
 */

const pool = require('../db/pool');

async function checkOrphanData() {
    console.log('🔍 Kiểm tra dữ liệu orphan trong database...\n');
    
    const checks = [
        {
            name: 'Sessions với member không tồn tại',
            query: `
                SELECT COUNT(*) as count 
                FROM sessions s 
                LEFT JOIN users u ON s.member_id = u.id 
                WHERE s.member_id IS NOT NULL AND u.id IS NULL
            `
        },
        {
            name: 'Sessions với trainer không tồn tại', 
            query: `
                SELECT COUNT(*) as count 
                FROM sessions s 
                LEFT JOIN users u ON s.trainer_id = u.id 
                WHERE s.trainer_id IS NOT NULL AND u.id IS NULL
            `
        },
        {
            name: 'Transactions với membership không tồn tại',
            query: `
                SELECT COUNT(*) as count 
                FROM transactions t 
                LEFT JOIN memberships m ON t.membership_id = m.id 
                WHERE t.membership_id IS NOT NULL AND m.id IS NULL
            `
        },
        {
            name: 'Transactions với member không tồn tại',
            query: `
                SELECT COUNT(*) as count 
                FROM transactions t 
                LEFT JOIN users u ON t.member_id = u.id 
                WHERE t.member_id IS NOT NULL AND u.id IS NULL
            `
        },
        {
            name: 'Staff schedules với staff không tồn tại',
            query: `
                SELECT COUNT(*) as count 
                FROM staff_schedules ss 
                LEFT JOIN users u ON ss.staff_id = u.id 
                WHERE ss.staff_id IS NOT NULL AND u.id IS NULL
            `
        },
        {
            name: 'Membership history với membership không tồn tại',
            query: `
                SELECT COUNT(*) as count 
                FROM membership_history mh 
                LEFT JOIN memberships m ON mh.membership_id = m.id 
                WHERE mh.membership_id IS NOT NULL AND m.id IS NULL
            `
        },
        {
            name: 'Membership history với actor không tồn tại',
            query: `
                SELECT COUNT(*) as count 
                FROM membership_history mh 
                LEFT JOIN users u ON mh.actor_id = u.id 
                WHERE mh.actor_id IS NOT NULL AND u.id IS NULL
            `
        },
        {
            name: 'Workout schedules với member không tồn tại',
            query: `
                SELECT COUNT(*) as count 
                FROM workout_schedules ws 
                LEFT JOIN users u ON ws.member_id = u.id 
                WHERE ws.member_id IS NOT NULL AND u.id IS NULL
            `
        },
        {
            name: 'Workout schedules với trainer không tồn tại',
            query: `
                SELECT COUNT(*) as count 
                FROM workout_schedules ws 
                LEFT JOIN users u ON ws.trainer_id = u.id 
                WHERE ws.trainer_id IS NOT NULL AND u.id IS NULL
            `
        }
    ];

    let hasOrphanData = false;

    for (const check of checks) {
        try {
            const result = await pool.query(check.query);
            const count = parseInt(result.rows[0].count);
            
            if (count > 0) {
                console.log(`⚠️  ${check.name}: ${count} bản ghi`);
                hasOrphanData = true;
            } else {
                console.log(`✅ ${check.name}: Không có vấn đề`);
            }
        } catch (error) {
            console.log(`❌ Lỗi khi kiểm tra ${check.name}: ${error.message}`);
        }
    }

    console.log('\n' + '='.repeat(60));
    
    if (hasOrphanData) {
        console.log('⚠️  CÓ dữ liệu orphan được tìm thấy!');
        console.log('📋 Cần xử lý dữ liệu này trước khi apply FK constraints.');
        console.log('💡 Gợi ý: Có thể set NULL cho các FK hoặc xóa bản ghi không hợp lệ.');
    } else {
        console.log('✅ Không tìm thấy dữ liệu orphan!');
        console.log('🚀 Có thể tiến hành apply migrations một cách an toàn.');
    }

    // Kiểm tra thêm về cấu trúc bảng
    console.log('\n🔍 Kiểm tra cấu trúc bảng:');
    
    const tableChecks = [
        {
            name: 'sessions',
            query: "SELECT column_name FROM information_schema.columns WHERE table_name = 'sessions' AND column_name IN ('member_id', 'trainer_id')"
        },
        {
            name: 'transactions', 
            query: "SELECT column_name FROM information_schema.columns WHERE table_name = 'transactions' AND column_name IN ('membership_id', 'member_id')"
        },
        {
            name: 'staff_schedules',
            query: "SELECT column_name FROM information_schema.columns WHERE table_name = 'staff_schedules' AND column_name = 'staff_id'"
        },
        {
            name: 'membership_history',
            query: "SELECT column_name FROM information_schema.columns WHERE table_name = 'membership_history' AND column_name IN ('membership_id', 'actor_id')"
        },
        {
            name: 'workout_schedules',
            query: "SELECT column_name FROM information_schema.columns WHERE table_name = 'workout_schedules' AND column_name IN ('member_id', 'trainer_id')"
        }
    ];

    for (const tableCheck of tableChecks) {
        try {
            const result = await pool.query(tableCheck.query);
            if (result.rows.length > 0) {
                console.log(`✅ Bảng ${tableCheck.name} có các cột cần thiết: ${result.rows.map(r => r.column_name).join(', ')}`);
            } else {
                console.log(`⚠️  Bảng ${tableCheck.name} thiếu cột cần thiết`);
            }
        } catch (error) {
            console.log(`❌ Lỗi khi kiểm tra bảng ${tableCheck.name}: ${error.message}`);
        }
    }

    await pool.end();
    console.log('\n✅ Kiểm tra hoàn tất!');
}

// Chạy kiểm tra nếu file được execute trực tiếp
if (require.main === module) {
    checkOrphanData().catch(console.error);
}

module.exports = { checkOrphanData };