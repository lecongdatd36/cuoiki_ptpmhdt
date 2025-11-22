-- Create workout_schedules table
CREATE TABLE IF NOT EXISTS workout_schedules (
    id SERIAL PRIMARY KEY,
    member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    trainer_id INTEGER REFERENCES members(id) ON DELETE SET NULL,
    workout_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    workout_type VARCHAR(100) NOT NULL,
    notes TEXT,
    status VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled', 'no_show')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index for efficient querying
CREATE INDEX IF NOT EXISTS idx_workout_schedules_member_date ON workout_schedules(member_id, workout_date);
CREATE INDEX IF NOT EXISTS idx_workout_schedules_trainer_date ON workout_schedules(trainer_id, workout_date);
CREATE INDEX IF NOT EXISTS idx_workout_schedules_date ON workout_schedules(workout_date);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for updated_at
DROP TRIGGER IF EXISTS update_workout_schedules_updated_at ON workout_schedules;
CREATE TRIGGER update_workout_schedules_updated_at 
    BEFORE UPDATE ON workout_schedules 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Grant permissions
GRANT ALL PRIVILEGES ON workout_schedules TO authenticated;
GRANT ALL PRIVILEGES ON workout_schedules TO anon;
GRANT USAGE, SELECT ON SEQUENCE workout_schedules_id_seq TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE workout_schedules_id_seq TO anon;