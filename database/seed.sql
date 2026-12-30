USE smart_campus;

INSERT INTO users (id, name, email, password_hash, role)
VALUES
    (1, 'Asha Kumar', 'asha.kumar@example.test', CONCAT('$2b$12$', REPEAT('0', 53)), 'Student'),
    (2, 'Ravi Menon', 'ravi.menon@example.test', CONCAT('$2b$12$', REPEAT('0', 53)), 'Student'),
    (3, 'Priya Nair', 'priya.nair@example.test', CONCAT('$2b$12$', REPEAT('0', 53)), 'Staff'),
    (4, 'Campus Admin', 'admin@example.test', CONCAT('$2b$12$', REPEAT('0', 53)), 'Admin')
ON DUPLICATE KEY UPDATE
    name = VALUES(name),
    password_hash = VALUES(password_hash),
    role = VALUES(role);

INSERT INTO resources (
    id, facility_name, facility_type, location, capacity, availability_status
)
VALUES
    (1, 'Room B-201', 'Classroom', 'Block B, Second Floor', 60, 'Available'),
    (2, 'Computer Lab C-101', 'Computer Laboratory', 'Block C, First Floor', 40, 'Available'),
    (3, 'Physics Lab S-204', 'Science Laboratory', 'Science Block, Second Floor', 30, 'Maintenance'),
    (4, 'Seminar Hall A-101', 'Seminar Hall', 'Block A, First Floor', 120, 'Available'),
    (5, 'Conference Room D-301', 'Conference Room', 'Admin Block, Third Floor', 25, 'Available'),
    (6, 'Room B-202', 'Classroom', 'Block B, Second Floor', 55, 'Unavailable')
ON DUPLICATE KEY UPDATE
    facility_name = VALUES(facility_name),
    facility_type = VALUES(facility_type),
    location = VALUES(location),
    capacity = VALUES(capacity),
    availability_status = VALUES(availability_status);

INSERT INTO bookings (
    id, user_id, resource_id, booking_date, start_time, end_time,
    purpose, status, approved_by, approved_at
)
VALUES
    (1, 1, 1, '2026-12-31', '09:00:00', '10:30:00', 'Data Structures tutorial', 'Approved', 4, '2026-12-30 10:00:00'),
    (2, 2, 2, '2026-12-31', '11:00:00', '13:00:00', 'Programming workshop', 'Pending', NULL, NULL),
    (3, 1, 4, '2027-01-02', '14:00:00', '16:00:00', 'Project presentation', 'Approved', 3, '2026-12-30 11:30:00'),
    (4, 2, 5, '2027-01-03', '10:00:00', '11:00:00', 'Department meeting', 'Rejected', NULL, NULL),
    (5, 1, 1, '2027-01-04', '09:00:00', '10:00:00', 'Cancelled tutorial', 'Cancelled', NULL, NULL)
ON DUPLICATE KEY UPDATE
    user_id = VALUES(user_id),
    resource_id = VALUES(resource_id),
    booking_date = VALUES(booking_date),
    start_time = VALUES(start_time),
    end_time = VALUES(end_time),
    purpose = VALUES(purpose),
    status = VALUES(status),
    approved_by = VALUES(approved_by),
    approved_at = VALUES(approved_at);

INSERT INTO maintenance (
    id, user_id, resource_id, complaint_title,
    complaint_description, complaint_date, status, priority
)
VALUES
    (1, 1, 2, 'Projector not working', 'The ceiling projector shows no display.', '2026-12-28', 'In Progress', 'High'),
    (2, 2, 3, 'Oscilloscope fault', 'One oscilloscope has an unstable reading.', '2026-12-29', 'In Progress', 'Medium'),
    (3, 1, 4, 'Air conditioner leakage', 'Water is leaking from the rear AC unit.', '2026-12-25', 'Resolved', 'High'),
    (4, 2, 1, 'Broken desk', 'The third desk in the front row has a loose leg.', '2026-12-30', 'In Progress', 'Low')
ON DUPLICATE KEY UPDATE
    user_id = VALUES(user_id),
    resource_id = VALUES(resource_id),
    complaint_title = VALUES(complaint_title),
    complaint_description = VALUES(complaint_description),
    complaint_date = VALUES(complaint_date),
    status = VALUES(status),
    priority = VALUES(priority);

INSERT INTO maintenance_updates (
    id, complaint_id, staff_id, remarks, previous_status, new_status
)
VALUES
    (1, 1, 3, 'Complaint reviewed and technician assigned.', 'Open', 'In Progress'),
    (2, 2, 3, 'Faulty oscilloscope isolated for repair.', 'Open', 'In Progress'),
    (3, 3, 3, 'AC drain pipe replaced and tested.', 'In Progress', 'Resolved'),
    (4, 3, 4, 'Resolved status confirmed by administrator.', 'Resolved', 'Resolved'),
    (5, 4, 3, 'Desk inspected and replacement parts ordered.', 'Open', 'In Progress')
ON DUPLICATE KEY UPDATE
    complaint_id = VALUES(complaint_id),
    staff_id = VALUES(staff_id),
    remarks = VALUES(remarks),
    previous_status = VALUES(previous_status),
    new_status = VALUES(new_status);
