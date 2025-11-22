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
        break;

      } catch (err) {
        console.log(`❌ Thất bại với cột ${col.column_name}: ${err.message}`);
        continue;
      }
    }

    // 2. Fix membership_history
    console.log('\n2. Fix membership_history constraints...');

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

    // 3. Fix workout_schedules
    console.log('\n3. Fix workout_schedules constraints...');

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

    // 4. Fix sessions
    console.log('\n4. Fix sessions constraints...');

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

    // 5. Fix check_ins
    console.log('\n5. Fix check_ins constraints...');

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

    // 6. Fix transactions
    console.log('\n6. Fix transactions constraints...');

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

    // 7. Fix orders
    console.log('\n7. Fix orders constraints...');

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

    // 8. Fix order_items
    console.log('\n8. Fix order_items constraints...');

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

    // 9. Fix staff_schedules
    console.log('\n9. Fix staff_schedules constraints...');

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

    // 10. Fix notifications
    console.log('\n10. Fix notifications constraints...');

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

    // 11. Fix facilities relationships
    console.log('\n11. Fix facilities constraints...');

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

    await client.query('COMMIT');

    console.log('\n=== HOÀN THÀNH TẤT CẢ FK FIXES ===');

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