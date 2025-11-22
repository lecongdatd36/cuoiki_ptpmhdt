// Simple script to add facility_id column
const fs = require('fs');
const path = require('path');

// Create a simple SQL file to run manually
const sql = `-- Add facility_id column to workout_schedules table
ALTER TABLE workout_schedules 
ADD COLUMN IF NOT EXISTS facility_id INTEGER REFERENCES facilities(id) ON DELETE SET NULL;

-- Add index for facility queries
CREATE INDEX IF NOT EXISTS idx_workout_schedules_facility ON workout_schedules(facility_id);

-- Grant permissions on new column
GRANT ALL PRIVILEGES ON workout_schedules TO authenticated;
GRANT ALL PRIVILEGES ON workout_schedules TO anon;`;

const sqlFile = path.join(__dirname, 'fix_workout_schedules.sql');
fs.writeFileSync(sqlFile, sql);

console.log('SQL file created:', sqlFile);
console.log('Please run this SQL manually in your database client:');
console.log(sql);