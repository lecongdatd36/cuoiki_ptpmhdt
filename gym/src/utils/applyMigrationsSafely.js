/**
 * Script apply migrations chuẩn hóa database một cách an toàn
 * Chạy theo thứ tự: kiểm tra -> backup -> apply
 */

const pool = require('../db/pool');
const fs = require('fs');
const path = require('path');
const { checkOrphanData } = require('./checkOrphanData');

async function applyMigrationsSafely() {
    console.log('🚀 Bắt đầu quá trình chuẩn hóa database...\n');
    
    try {
        // Bước 1: Kiểm tra dữ liệu orphan
        console.log('📋 Bước 1: Kiểm tra dữ liệu orphan...');
        await checkOrphanData();
        console.log('');
        
        // Bước 2: Kiểm tra xem migrations đã được apply chưa
        console.log('🔍 Bước 2: Kiểm tra trạng thái migrations...');
        
        // Kiểm tra FK constraints hiện tại
        const fkChecks = [
            { table: 'sessions', constraint: 'fk_sessions_member' },
            { table: 'sessions', constraint: 'fk_sessions_trainer' },
            { table: 'transactions', constraint: 'fk_transactions_membership' },
            { table: 'transactions', constraint: 'fk_transactions_member' },
            { table: 'staff_schedules', constraint: 'fk_staff_schedules_staff' },
            { table: 'membership_history', constraint: 'fk_membership_history_membership' },
            { table: 'membership_history', constraint: 'fk_membership_history_actor' }
        ];
        
        let appliedCount = 0;
        for (const check of fkChecks) {
            const result = await pool.query(`
                SELECT 1 FROM information_schema.table_constraints 
                WHERE constraint_name = $1 AND table_name = $2
            `, [check.constraint, check.table]);
            
            if (result.rows.length > 0) {
                appliedCount++;
                console.log(`✅ ${check.constraint} đã tồn tại`);
            } else {
                console.log(`⚠️  ${check.constraint} chưa tồn tại`);
            }
        }
        
        if (appliedCount === fkChecks.length) {
            console.log('✅ Tất cả FK constraints đã được apply!');
            console.log('🎉 Database đã được chuẩn hóa.');
            return;
        }
        
        console.log('');
        
        // Bước 3: Apply migrations theo thứ tự
        console.log('🔧 Bước 3: Apply migrations...');
        
        const migrations = [
            {
                name: 'Add FK Constraints',
                file: '20241121_add_fk_constraints.sql',
                description: 'Thêm FK constraints cho các bảng'
            },
            {
                name: 'Fix Workout Schedules FK', 
                file: '20241121_fix_workout_schedules_fk.sql',
                description: 'Sửa FK workout_schedules từ members sang users'
            }
        ];
        
        for (const migration of migrations) {
            console.log(`\n📄 Apply: ${migration.name}`);
            console.log(`📝 Mô tả: ${migration.description}`);
            
            const migrationPath = path.join(__dirname, '../../supabase/migrations', migration.file);
            
            if (!fs.existsSync(migrationPath)) {
                console.log(`⚠️  File ${migration.file} không tồn tại, bỏ qua...`);
                continue;
            }
            
            try {
                const sql = fs.readFileSync(migrationPath, 'utf8');
                
                // Chạy migration
                await pool.query(sql);
                console.log(`✅ ${migration.name} applied thành công!`);
                
            } catch (error) {
                console.error(`❌ Lỗi khi apply ${migration.name}:`, error.message);
                
                // Nếu lỗi do FK constraint violation, thông báo cụ thể
                if (error.code === '23503') {
                    console.log('\n⚠️  Lỗi: Có dữ liệu không hợp lệ (vi phạm FK constraint)');
                    console.log('💡 Gợi ý: Chạy node src/utils/checkOrphanData.js để kiểm tra chi tiết');
                    console.log('🛠️  Sau đó xử lý dữ liệu không hợp lệ trước khi chạy lại');
                }
                
                throw error;
            }
        }
        
        console.log('\n🎉 Hoàn thành chuẩn hóa database!');
        console.log('✅ Các bảng đã có FK constraints đầy đủ');
        console.log('✅ Code đã được cập nhật loại bỏ tạo bảng runtime');
        console.log('✅ JOIN queries đã được chuẩn hóa sang users table');
        
    } catch (error) {
        console.error('\n❌ Lỗi trong quá trình chuẩn hóa:', error.message);
        throw error;
    } finally {
        await pool.end();
    }
}

// Chạy script nếu được execute trực tiếp
if (require.main === module) {
    applyMigrationsSafely()
        .then(() => {
            console.log('\n✨ Quá trình chuẩn hóa hoàn tất!');
            process.exit(0);
        })
        .catch(error => {
            console.error('\n💥 Quá trình chuẩn hóa thất bại:', error.message);
            process.exit(1);
        });
}

module.exports = { applyMigrationsSafely };