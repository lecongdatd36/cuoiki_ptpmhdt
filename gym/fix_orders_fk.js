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
    console.log('=== BẮT ĐẦU ÁP DỤNG FIX FK (TẬP TRUNG VÀO ORDERS) ===');
    
    await client.query('BEGIN');
    
    // 0. Clean up orphaned data first - FOCUS ON ORDERS
    console.log('\n0. Dọn dẹp dữ liệu rời rạc cho ORDERS...');
    
    // Check current orders status
    const ordersCheck = await client.query(`
      SELECT COUNT(*) as total_orders,
             COUNT(CASE WHEN member_id NOT IN (SELECT id FROM users) THEN 1 END) as orphaned_member_orders,
             COUNT(CASE WHEN staff_id IS NOT NULL AND staff_id NOT IN (SELECT id FROM users) THEN 1 END) as orphaned_staff_orders,
             COUNT(CASE WHEN promotion_id IS NOT NULL AND promotion_id NOT IN (SELECT id FROM promotions) THEN 1 END) as orphaned_promotion_orders
      FROM orders
    `);
    
    console.log('Orders status:', ordersCheck.rows[0]);
    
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
    
    // 1. Fix orders - PRIORITY
    console.log('\n1. Fix orders constraints (ƯU TIÊN)...');
    
    try {
      // Drop existing constraints
      await client.query(`ALTER TABLE orders DROP CONSTRAINT IF EXISTS fk_orders_member`);
      await client.query(`ALTER TABLE orders DROP CONSTRAINT IF EXISTS fk_orders_staff`);
      await client.query(`ALTER TABLE orders DROP CONSTRAINT IF EXISTS fk_orders_promotion`);
      
      // Add new constraints
      await client.query(`
        ALTER TABLE orders 
        ADD CONSTRAINT fk_orders_member 
        FOREIGN KEY (member_id) REFERENCES users(id) ON DELETE CASCADE
      `);
      
      await client.query(`
        ALTER TABLE orders 
        ADD CONSTRAINT fk_orders_staff 
        FOREIGN KEY (staff_id) REFERENCES users(id) ON DELETE SET NULL
      `);
      
      await client.query(`
        ALTER TABLE orders 
        ADD CONSTRAINT fk_orders_promotion 
        FOREIGN KEY (promotion_id) REFERENCES promotions(id) ON DELETE SET NULL
      `);
      
      console.log('✅ orders constraints applied successfully');
      
      // Verify orders after fix
      const ordersAfter = await client.query(`
        SELECT COUNT(*) as total_orders_after_cleanup
        FROM orders o
        JOIN users m ON o.member_id = m.id
        LEFT JOIN users s ON o.staff_id = s.id
        LEFT JOIN promotions p ON o.promotion_id = p.id
      `);
      console.log('Orders after cleanup:', ordersAfter.rows[0]);
      
    } catch (err) {
      console.log(`⚠️ orders constraints failed: ${err.message}`);
    }
    
    // 2. Fix order_items
    console.log('\n2. Fix order_items constraints...');
    
    try {
      await client.query(`ALTER TABLE order_items DROP CONSTRAINT IF EXISTS fk_order_items_order`);
      
      await client.query(`
        ALTER TABLE order_items 
        ADD CONSTRAINT fk_order_items_order 
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
      `);
      
      console.log('✅ order_items constraints applied');
      
      // Verify order_items
      const orderItemsAfter = await client.query(`
        SELECT COUNT(*) as total_order_items
        FROM order_items oi
        JOIN orders o ON oi.order_id = o.id
      `);
      console.log('Order items after cleanup:', orderItemsAfter.rows[0]);
      
    } catch (err) {
      console.log(`⚠️ order_items constraints failed: ${err.message}`);
    }
    
    // 3. Fix other tables only if they exist and need fixing
    console.log('\n3. Kiểm tra và fix các bảng khác...');
    
    // Check if notifications table exists
    const notificationsExists = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'notifications'
      )
    `);
    
    if (notificationsExists.rows[0].exists) {
      console.log('Notifications table exists - cleaning...');
      try {
        await client.query(`ALTER TABLE notifications DROP CONSTRAINT IF EXISTS fk_notifications_user`);
        await client.query(`
          ALTER TABLE notifications 
          ADD CONSTRAINT fk_notifications_user 
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        `);
        console.log('✅ notifications constraints applied');
      } catch (err) {
        console.log(`⚠️ notifications constraints failed: ${err.message}`);
      }
    } else {
      console.log('Notifications table does not exist - skipping');
    }
    
    // Check if facilities table exists
    const facilitiesExists = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'facilities'
      )
    `);
    
    if (facilitiesExists.rows[0].exists) {
      console.log('Facilities table exists - cleaning...');
      try {
        await client.query(`ALTER TABLE workout_schedules DROP CONSTRAINT IF EXISTS fk_workout_schedules_facility`);
        await client.query(`
          ALTER TABLE workout_schedules 
          ADD CONSTRAINT fk_workout_schedules_facility 
          FOREIGN KEY (facility_id) REFERENCES facilities(id) ON DELETE SET NULL
        `);
        console.log('✅ facilities constraints applied');
      } catch (err) {
        console.log(`⚠️ facilities constraints failed: ${err.message}`);
      }
    } else {
      console.log('Facilities table does not exist - skipping');
    }
    
    await client.query('COMMIT');
    
    console.log('\n=== HOÀN THÀNH FIX FK CHO ORDERS ===');
    console.log('✅ Đã xử lý xong orders và order_items');
    console.log('✅ Các FK constraints đã được áp dụng');
    
    // Final verification
    console.log('\n=== KIỂM TRA CUỐI CÙNG ===');
    const finalCheck = await client.query(`
      SELECT COUNT(*) as total_orders,
             COUNT(CASE WHEN o.member_id IS NULL THEN 1 END) as null_member_orders,
             COUNT(CASE WHEN o.staff_id IS NOT NULL AND s.id IS NULL THEN 1 END) as invalid_staff_orders,
             COUNT(CASE WHEN o.promotion_id IS NOT NULL AND p.id IS NULL THEN 1 END) as invalid_promotion_orders
      FROM orders o
      LEFT JOIN users s ON o.staff_id = s.id
      LEFT JOIN promotions p ON o.promotion_id = p.id
    `);
    
    console.log('Final orders status:', finalCheck.rows[0]);
    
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