// Simple cleanup to checkout all unchecked records for member 28 today
const pool = require('./src/db/pool');

async function cleanup() {
    try {
        // Get current time
        const currentTime = new Date().toTimeString().split(' ')[0];
        
        // Update all unchecked records to checked out
        const result = await pool.query(
            `UPDATE check_ins 
             SET check_out_time = $1, status = 'checked_out' 
             WHERE member_id = 28 
             AND check_in_date = '2025-11-20' 
             AND check_out_time IS NULL`,
            [currentTime]
        );
        
        console.log(`Cleaned up ${result.rowCount} unchecked records`);
        
    } catch (error) {
        console.error('Error:', error);
    } finally {
        pool.end();
    }
}

cleanup();