-- Create membership for user 31
INSERT INTO memberships (member_id, plan_id, start_date, end_date, remaining_sessions, status, payment_method, payment_status, created_at)
VALUES (31, 1, '2024-11-01', '2025-12-31', 20, 'active', 'cash', 'completed', NOW());

-- Verify the membership
SELECT m.*, p.name as plan_name 
FROM memberships m 
JOIN membership_plans p ON p.id = m.plan_id 
WHERE m.member_id = 31 
ORDER BY m.end_date DESC;