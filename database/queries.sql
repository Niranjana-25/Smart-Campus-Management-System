USE smart_campus;

-- Query 1: View all facilities.
SELECT id, facility_name, facility_type, location, capacity,
       availability_status, created_at
FROM resources
ORDER BY facility_name;

-- Query 2: Check bookings for a selected facility on a selected date.
SET @resource_id = 1;
SET @booking_date = '2026-12-31';
SELECT b.id, b.booking_date, b.start_time, b.end_time,
       b.purpose, b.status, u.name AS user_name
FROM bookings b
JOIN users u ON u.id = b.user_id
WHERE b.resource_id = @resource_id
  AND b.booking_date = @booking_date
ORDER BY b.start_time;

-- Query 3: View a user's complete booking history.
SET @user_id = 1;
SELECT b.id, r.facility_name, r.location, b.booking_date,
       b.start_time, b.end_time, b.purpose, b.status,
       b.created_at
FROM bookings b
JOIN resources r ON r.id = b.resource_id
WHERE b.user_id = @user_id
ORDER BY b.booking_date DESC, b.start_time DESC;

-- Query 4: View pending requests.
SELECT b.id, u.name AS user_name, u.email, r.facility_name,
       b.booking_date, b.start_time, b.end_time, b.purpose,
       b.created_at
FROM bookings b
JOIN users u ON u.id = b.user_id
JOIN resources r ON r.id = b.resource_id
WHERE b.status = 'Pending'
ORDER BY b.created_at;

-- Query 5: View all maintenance complaints with user and facility details.
SELECT m.id, m.complaint_title, m.complaint_description,
       m.status, m.priority, m.created_at, m.updated_at,
       u.name AS submitted_by, u.email,
       r.facility_name, r.location
FROM maintenance m
JOIN users u ON u.id = m.user_id
JOIN resources r ON r.id = m.resource_id
ORDER BY m.created_at DESC;

-- Query 6: Facility usage statistics: approved booking count per facility.
SELECT r.id, r.facility_name, r.facility_type,
       COUNT(b.id) AS approved_booking_count
FROM resources r
LEFT JOIN bookings b
       ON b.resource_id = r.id
      AND b.status = 'Approved'
GROUP BY r.id, r.facility_name, r.facility_type
ORDER BY approved_booking_count DESC, r.facility_name;

-- Query 7: Complaint statistics by status.
SELECT
    SUM(CASE WHEN status = 'Open' THEN 1 ELSE 0 END) AS open_count,
    SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) AS in_progress_count,
    SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved_count,
    COUNT(*) AS total_count
FROM maintenance;

-- Display all users.
SELECT id, name, email, role, created_at
FROM users
ORDER BY name;

-- Search facilities by type.
SET @facility_type = 'Classroom';
SELECT id, facility_name, location, capacity, availability_status
FROM resources
WHERE facility_type = @facility_type
ORDER BY facility_name;

-- Display approved bookings.
SELECT b.id, u.name AS user_name, r.facility_name,
       b.booking_date, b.start_time, b.end_time, b.purpose
FROM bookings b
JOIN users u ON u.id = b.user_id
JOIN resources r ON r.id = b.resource_id
WHERE b.status = 'Approved'
ORDER BY b.booking_date, b.start_time;

-- Display complaints by status.
SET @complaint_status = 'Open';
SELECT m.id, m.complaint_title, m.complaint_description,
       m.priority, m.created_at, u.name AS submitted_by, r.facility_name
FROM maintenance m
JOIN users u ON u.id = m.user_id
JOIN resources r ON r.id = m.resource_id
WHERE m.status = @complaint_status
ORDER BY m.created_at;

-- Display complete update history for a selected complaint.
SET @complaint_id = 3;
SELECT mu.id, mu.previous_status, mu.new_status, mu.remarks,
       mu.updated_at, u.name AS staff_name, u.role AS staff_role
FROM maintenance_updates mu
JOIN users u ON u.id = mu.staff_id
WHERE mu.complaint_id = @complaint_id
ORDER BY mu.updated_at, mu.id;

-- Check overlap candidates for a proposed booking.
-- Pending and Approved records are considered blocking.
SET @candidate_resource_id = 1;
SET @candidate_date = '2026-12-31';
SET @candidate_start = '09:30:00';
SET @candidate_end = '10:00:00';
SELECT id, start_time, end_time, status
FROM bookings
WHERE resource_id = @candidate_resource_id
  AND booking_date = @candidate_date
  AND status IN ('Pending', 'Approved')
  AND start_time < @candidate_end
  AND end_time > @candidate_start
ORDER BY start_time
FOR UPDATE;

-- Update booking status (e.g., approve or reject a pending booking).
SET @target_booking_id = 2;
SET @new_booking_status = 'Approved';
SET @approver_id = 4;
UPDATE bookings
SET status = @new_booking_status,
    approved_by = CASE WHEN @new_booking_status = 'Approved' THEN @approver_id ELSE NULL END,
    approved_at = CASE WHEN @new_booking_status = 'Approved' THEN CURRENT_TIMESTAMP ELSE NULL END
WHERE id = @target_booking_id;

-- Update complaint status and record the update in maintenance_updates.
SET @target_complaint_id = 1;
SET @staff_id = 3;
SET @new_complaint_status = 'Resolved';
SET @update_remarks = 'Projector lamp replaced and display verified.';

START TRANSACTION;
INSERT INTO maintenance_updates (
    complaint_id, staff_id, remarks, previous_status, new_status
)
SELECT id, @staff_id, @update_remarks, status, @new_complaint_status
FROM maintenance
WHERE id = @target_complaint_id;

UPDATE maintenance
SET status = @new_complaint_status
WHERE id = @target_complaint_id;
COMMIT;
