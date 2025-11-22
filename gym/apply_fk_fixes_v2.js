require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASS,
  port: process.env.DB_PORT
});

async function applyFKFixes() {
  const client = await pool.connect();
  
  try {
    console.log('=== BẮT ĐẦU ÁP DỤNG FIX FK ===');
    
    await client.query('BEGIN');
    
    // 0. Clean up orphaned data first
    console.log('\n0. Dọn dẹp dữ liệu rời rạc...');
    
    // Clean orphaned memberships
    const deletedMemberships = await client.query(`
      DELETE FROM memberships 
      WHERE member_id NOT IN (SELECT id FROM users)
    `);
    console.log(`✅ Đã xoá ${deletedMemberships.rowCount} memberships rời rạc`);
    
    // Clean orphaned membership_history
    const deletedHistory = await client.query(`
      DELETE FROM membership_history 
      WHERE membership_id NOT IN (SELECT id FROM memberships)
      OR actor_id NOT IN (SELECT id FROM users)
    `);
    console.log(`✅ Đã xoá ${deletedHistory.rowCount} membership_history rời rạc`);
    
    // Clean orphaned workout_schedules
    const deletedSchedules = await client.query(`
      DELETE FROM workout_schedules 
      WHERE member_id NOT IN (SELECT id FROM users)
      OR (trainer_id IS NOT NULL AND trainer_id NOT IN (SELECT id FROM users))
    `);
    console.log(`✅ Đã xoá ${deletedSchedules.rowCount} workout_schedules rời rạc`);
    
    // Clean orphaned sessions
    const deletedSessions = await client.query(`
      DELETE FROM sessions 
      WHERE member_id NOT IN (SELECT id FROM users)
      OR (trainer_id IS NOT NULL AND trainer_id NOT IN (SELECT id FROM users))
      OR (schedule_id IS NOT NULL AND schedule_id NOT IN (SELECT id FROM workout_schedules))
    `);
    console.log(`✅ Đã xoá ${deletedSessions.rowCount} sessions rời rạc`);
    
    // Clean orphaned check_ins
    const deletedCheckIns = await client.query(`
      DELETE FROM check_ins 
      WHERE member_id NOT IN (SELECT id FROM users)
    `);
    console.log(`✅ Đã xoá ${deletedCheckIns.rowCount} check_ins rời rạc`);
    
    // Clean orphaned transactions
    const deletedTransactions = await client.query(`
      DELETE FROM transactions 
      WHERE member_id NOT IN (SELECT id FROM users)
    `);
    console.log(`✅ Đã xoá ${deletedTransactions.rowCount} transactions rời rạc`);
    
    // Clean orphaned orders
    const deletedOrders = await client.query(`
      DELETE FROM orders 
      WHERE member_id NOT IN (SELECT id FROM users)
      OR (staff_id IS NOT NULL AND staff_id NOT IN (SELECT id FROM users))
      OR (promotion_id IS NOT NULL AND promotion_id NOT IN (SELECT id FROM promotions))
    `);
    console.log(`✅ Đã xoá ${deletedOrders.rowCount} orders rời rạc`);
    
    // Clean orphaned order_items
    const deletedOrderItems = await client.query(`
      DELETE FROM order_items 
      WHERE order_id NOT IN (SELECT id FROM orders)
    `);
    console.log(`✅ Đã xoá ${deletedOrderItems.rowCount} order_items rời rạc`);
    
    // Clean orphaned staff_schedules
    const deletedStaffSchedules = await client.query(`
      DELETE FROM staff_schedules 
      WHERE staff_id NOT IN (SELECT id FROM users WHERE role IN ('STAFF', 'ADMIN'))
    `);
    console.log(`✅ Đã xoá ${deletedStaffSchedules.rowCount} staff_schedules rời rạc`);
    
    // Clean orphaned notifications
    const deletedNotifications = await client.query(`
      DELETE FROM notifications 
      WHERE user_id NOT IN (SELECT id FROM users)
    `);
    console.log(`✅ Đã xoá ${deletedNotifications.rowCount} notifications rời rạc`);
    
    // 1. Fix memberships table - try different column approaches
    console.log('\n1. Kiểm tra cấu trúc memberships...');
    
    // Check what columns exist in memberships
    const membershipCols = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'memberships' 
      AND column_name IN ('user_id', 'member_id', 'users_id', 'id')
      ORDER BY ordinal_position
    `);
    
    console.log('Các cột trong memberships:', membershipCols.rows);
    
    // Try to create FK for memberships based on available columns
    let membershipsFKCreated = false;
    for (const col of membershipCols.rows) {
      try {
        console.log(`Thử tạo FK với cột ${col.column_name}...`);
        
        await client.query(`
          ALTER TABLE memberships 
          DROP CONSTRAINT IF EXISTS fk_memberships_user
        `);
        
        await client.query(`
          ALTER TABLE memberships 
          ADD CONSTRAINT fk_memberships_user 
          FOREIGN KEY (${col.column_name}) REFERENCES users(id) ON DELETE CASCADE
        `);
        
        console.log(`✅ THÀNH CÔNG: FK memberships.${col.column_name} → users.id`);
        membershipsFKCreated = true;
        break;
        
      } catch (err) {
        console.log(`❌ Thất bại với cột ${col.column_name}: ${err.message}`);
        continue;
      }
    }
    
    if (!membershipsFKCreated) {
      console.log('⚠️ KHÔNG THỂ tạo FK cho memberships - bỏ qua');
    }
    
    // 2. Fix membership_history
    console.log('\n2. Fix membership_history constraints...');
    
    try {
      await client.query(`
        ALTER TABLE membership_history 
        DROP CONSTRAINT IF EXISTS fk_membership_history_membership
      `);
      
      await client.query(`
        ALTER TABLE membership_history 
        ADD CONSTRAINT fk_membership_history_membership 
        FOREIGN KEY (membership_id) REFERENCES memberships(id) ON DELETE CASCADE
      `);
      
      await client.query(`
        ALTER TABLE membership_history 
        DROP CONSTRAINT IF EXISTS fk_membership_history_actor
      `);
      
      await client.query(`
        ALTER TABLE membership_history 
        ADD CONSTRAINT fk_membership_history_actor 
        FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE CASCADE
      `);
      
      console.log('✅ membership_history constraints applied');
    } catch (err) {
      console.log(`⚠️ membership_history constraints failed: ${err.message}`);
    }
    
    // 3. Fix workout_schedules
    console.log('\n3. Fix workout_schedules constraints...');
    
    try {
      await client.query(`
        ALTER TABLE workout_schedules 
        DROP CONSTRAINT IF EXISTS fk_workout_schedules_member
      `);
      
      await client.query(`
        ALTER TABLE workout_schedules 
        ADD CONSTRAINT fk_workout_schedules_member 
        FOREIGN KEY (member_id) REFERENCES users(id) ON DELETE CASCADE
      `);
      
      await client.query(`
        ALTER TABLE workout_schedules 
        DROP CONSTRAINT IF EXISTS fk_workout_schedules_trainer
      `);
      
      await client.query(`
        ALTER TABLE workout_schedules 
        ADD CONSTRAINT fk_workout_schedules_trainer 
        FOREIGN KEY (trainer_id) REFERENCES users(id) ON DELETE SET NULL
      `);
      
      console.log('✅ workout_schedules constraints applied');
    } catch (err) {
      console.log(`⚠️ workout_schedules constraints failed: ${err.message}`);
    }
    
    // 4. Fix sessions
    console.log('\n4. Fix sessions constraints...');
    
    try {
      await client.query(`
        ALTER TABLE sessions 
        DROP CONSTRAINT IF EXISTS fk_sessions_member
      `);
      
      await client.query(`
        ALTER TABLE sessions 
        ADD CONSTRAINT fk_sessions_member 
        FOREIGN KEY (member_id) REFERENCES users(id) ON DELETE CASCADE
      `);
      
      await client.query(`
        ALTER TABLE sessions 
        DROP CONSTRAINT IF EXISTS fk_sessions_trainer
      `);
      
      await client.query(`
        ALTER TABLE sessions 
        ADD CONSTRAINT fk_sessions_trainer 
        FOREIGN KEY (trainer_id) REFERENCES users(id) ON DELETE SET NULL
      `);
      
      await client.query(`
        ALTER TABLE sessions 
        DROP CONSTRAINT IF EXISTS fk_sessions_schedule
      `);
      
      await client.query(`
        ALTER TABLE sessions 
        ADD CONSTRAINT fk_sessions_schedule 
        FOREIGN KEY (schedule_id) REFERENCES workout_schedules(id) ON DELETE CASCADE
      `);
      
      console.log('✅ sessions constraints applied');
    } catch (err) {
      console.log(`⚠️ sessions constraints failed: ${err.message}`);
    }
    
    // 5. Fix check_ins
    console.log('\n5. Fix check_ins constraints...');
    
    try {
      await client.query(`
        ALTER TABLE check_ins 
        DROP CONSTRAINT IF EXISTS fk_check_ins_member
      `);
      
      await client.query(`
        ALTER TABLE check_ins 
        ADD CONSTRAINT fk_check_ins_member 
        FOREIGN KEY (member_id) REFERENCES users(id) ON DELETE CASCADE
      `);
      
      console.log('✅ check_ins constraints applied');
    } catch (err) {
      console.log(`⚠️ check_ins constraints failed: ${err.message}`);
    }
    
    // 6. Fix transactions
    console.log('\n6. Fix transactions constraints...');
    
    try {
      await client.query(`
        ALTER TABLE transactions 
        DROP CONSTRAINT IF EXISTS fk_transactions_member
      `);
      
      await client.query(`
        ALTER TABLE transactions 
        ADD CONSTRAINT fk_transactions_member 
        FOREIGN KEY (member_id) REFERENCES users(id) ON DELETE CASCADE
      `);
      
      console.log('✅ transactions constraints applied');
    } catch (err) {
      console.log(`⚠️ transactions constraints failed: ${err.message}`);
    }
    
    // 7. Fix orders
    console.log('\n7. Fix orders constraints...');
    
    try {
      await client.query(`
        ALTER TABLE orders 
        DROP CONSTRAINT IF EXISTS fk_orders_member
      `);
      
      await client.query(`
        ALTER TABLE orders 
        ADD CONSTRAINT fk_orders_member 
        FOREIGN KEY (member_id) REFERENCES users(id) ON DELETE CASCADE
      `);
      
      await client.query(`
        ALTER TABLE orders 
        DROP CONSTRAINT IF EXISTS fk_orders_staff
      `);
      
      await client.query(`
        ALTER TABLE orders 
        ADD CONSTRAINT fk_orders_staff 
        FOREIGN KEY (staff_id) REFERENCES users(id) ON DELETE SET NULL
      `);
      
      await client.query(`
        ALTER TABLE orders 
        DROP CONSTRAINT IF EXISTS fk_orders_promotion
      `);
      
      await client.query(`
        ALTER TABLE orders 
        ADD CONSTRAINT fk_orders_promotion 
        FOREIGN KEY (promotion_id) REFERENCES promotions(id) ON DELETE SET NULL
      `);
      
      console.log('✅ orders constraints applied');
    } catch (err) {
      console.log(`⚠️ orders constraints failed: ${err.message}`);
    }
    
    // 8. Fix order_items
    console.log('\n8. Fix order_items constraints...');
    
    try {
      await client.query(`
        ALTER TABLE order_items 
        DROP CONSTRAINT IF EXISTS fk_order_items_order
      `);
      
      await client.query(`
        ALTER TABLE order_items 
        ADD CONSTRAINT fk_order_items_order 
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
      `);
      
      console.log('✅ order_items constraints applied');
    } catch (err) {
      console.log(`⚠️ order_items constraints failed: ${err.message}`);
    }
    
    // 9. Fix staff_schedules
    console.log('\n9. Fix staff_schedules constraints...');
    
    try {
      await client.query(`
        ALTER TABLE staff_schedules 
        DROP CONSTRAINT IF EXISTS fk_staff_schedules_staff
      `);
      
      await client.query(`
        ALTER TABLE staff_schedules 
        ADD CONSTRAINT fk_staff_schedules_staff 
        FOREIGN KEY (staff_id) REFERENCES users(id) ON DELETE CASCADE
      `);
      
      console.log('✅ staff_schedules constraints applied');
    } catch (err) {
      console.log(`⚠️ staff_schedules constraints failed: ${err.message}`);
    }
    
    // 10. Fix notifications
    console.log('\n10. Fix notifications constraints...');
    
    try {
      await client.query(`
        ALTER TABLE notifications 
        DROP CONSTRAINT IF EXISTS fk_notifications_user
      `);
      
      await client.query(`
        ALTER TABLE notifications 
        ADD CONSTRAINT fk_notifications_user 
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      `);
      
      console.log('✅ notifications constraints applied');
    } catch (err) {
      console.log(`⚠️ notifications constraints failed: ${err.message}`);
    }
    
    // 11. Fix facilities relationships
    console.log('\n11. Fix facilities constraints...');
    
    try {
      await client.query(`
        ALTER TABLE workout_schedules 
        DROP CONSTRAINT IF EXISTS fk_workout_schedules_facility
      `);
      
      await client.query(`
        ALTER TABLE workout_schedules 
        ADD CONSTRAINT fk_workout_schedules_facility 
        FOREIGN KEY (facility_id) REFERENCES facilities(id) ON DELETE SET NULL
      `);
      
      console.log('✅ facilities constraints applied');
    } catch (err) {
      console.log(`⚠️ facilities constraints failed: ${err.message}`);
    }
    
    await client.query('COMMIT');
    
    console.log('\n=== HOÀN THÀNH TẤT CẢ FK FIXES ===');
    console.log('Tổng kết dọn dẹp:');
    console.log(`- memberships: ${deletedMemberships.rowCount} bản ghi`);
    console.log(`- membership_history: ${deletedHistory.rowCount} bản ghi`);
    console.log(`- workout_schedules: ${deletedSchedules.rowCount} bản ghi`);
    console.log(`- sessions: ${deletedSessions.rowCount} bản ghi`);
    console.log(`- check_ins: ${deletedCheckIns.rowCount} bản ghi`);
    console.log(`- transactions: ${deletedTransactions.rowCount} bản ghi`);
    console.log(`- orders: ${deletedOrders.rowCount} bản ghi`);
    console.log(`- order_items: ${deletedOrderItems.rowCount} bản ghi`);
    console.log(`- staff_schedules: ${deletedStaffSchedules.rowCount} bản ghi`);
    console.log(`- notifications: ${deletedNotifications.rowCount} bản ghi`);
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ LỖI KHI ÁP DỤNG FK FIXES:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the fixes
applyFKFixes().catch(console.error);