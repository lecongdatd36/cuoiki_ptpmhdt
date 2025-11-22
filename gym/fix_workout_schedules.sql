-- Add facility_id column to workout_schedules table
ALTER TABLE workout_schedules 
ADD COLUMN IF NOT EXISTS facility_id INTEGER REFERENCES facilities(id) ON DELETE SET NULL;

-- Add index for facility queries
CREATE INDEX IF NOT EXISTS idx_workout_schedules_facility ON workout_schedules(facility_id);

-- Grant permissions on new column
GRANT ALL PRIVILEGES ON workout_schedules TO authenticated;
GRANT ALL PRIVILEGES ON workout_schedules TO anon;