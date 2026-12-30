USE smart_campus;

CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_email_role ON users(email, role);

CREATE INDEX idx_resources_type_status ON resources(facility_type, availability_status);
CREATE INDEX idx_resources_location ON resources(location);

CREATE INDEX idx_bookings_user_date ON bookings(user_id, booking_date);
CREATE INDEX idx_bookings_resource_date ON bookings(resource_id, booking_date);
CREATE INDEX idx_bookings_status_date ON bookings(status, booking_date);
CREATE INDEX idx_bookings_resource_date_time
    ON bookings(resource_id, booking_date, start_time, end_time);

CREATE INDEX idx_maintenance_user ON maintenance(user_id);
CREATE INDEX idx_maintenance_resource ON maintenance(resource_id);
CREATE INDEX idx_maintenance_status_created ON maintenance(status, created_at);

CREATE INDEX idx_maintenance_updates_complaint
    ON maintenance_updates(complaint_id, updated_at);
CREATE INDEX idx_maintenance_updates_staff ON maintenance_updates(staff_id);
