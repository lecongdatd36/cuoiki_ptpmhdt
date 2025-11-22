-- Test script to verify all new relationships are properly created
-- This script checks the foreign key constraints and table structures

-- Check if all foreign key constraints exist
SELECT 
    tc.table_name, 
    tc.constraint_name, 
    tc.constraint_type,
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name 
FROM 
    information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu ON tc.constraint_name = kcu.constraint_name
    JOIN information_schema.constraint_column_usage AS ccu ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY' 
AND tc.table_schema = 'public'
ORDER BY tc.table_name, tc.constraint_name;

-- Check if new tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('facilities', 'notifications')
ORDER BY table_name;

-- Check if new columns exist in existing tables
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND (
    (table_name = 'workout_schedules' AND column_name = 'facility_id') OR
    (table_name = 'sessions' AND column_name = 'schedule_id') OR
    (table_name = 'orders' AND column_name = 'promotion_id')
)
ORDER BY table_name, column_name;

-- Check indexes on new foreign keys
SELECT 
    tablename,
    indexname,
    indexdef
FROM pg_indexes 
WHERE schemaname = 'public' 
AND (
    tablename IN ('facilities', 'notifications') OR
    indexname LIKE '%facility_id%' OR
    indexname LIKE '%schedule_id%' OR
    indexname LIKE '%promotion_id%'
)
ORDER BY tablename, indexname;