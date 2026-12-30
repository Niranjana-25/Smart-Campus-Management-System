CREATE DATABASE IF NOT EXISTS smart_campus
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE smart_campus;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('Student', 'Staff', 'Admin') NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uq_users_email UNIQUE (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS resources (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    facility_name VARCHAR(150) NOT NULL,
    facility_type ENUM(
        'Classroom',
        'Computer Laboratory',
        'Science Laboratory',
        'Seminar Hall',
        'Conference Room'
    ) NOT NULL,
    location VARCHAR(200) NOT NULL,
    capacity INT UNSIGNED NOT NULL,
    availability_status ENUM('Available', 'Unavailable', 'Maintenance') NOT NULL DEFAULT 'Available',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT chk_resources_capacity CHECK (capacity > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bookings (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    resource_id BIGINT UNSIGNED NOT NULL,
    booking_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    purpose VARCHAR(255) NOT NULL,
    status ENUM('Pending', 'Approved', 'Rejected', 'Cancelled') NOT NULL DEFAULT 'Pending',
    approved_by BIGINT UNSIGNED NULL DEFAULT NULL,
    approved_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_bookings_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_bookings_resource
        FOREIGN KEY (resource_id) REFERENCES resources(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_bookings_approved_by
        FOREIGN KEY (approved_by) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT chk_bookings_time CHECK (start_time < end_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS maintenance (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    resource_id BIGINT UNSIGNED NOT NULL,
    complaint_title VARCHAR(150) NOT NULL,
    complaint_description TEXT NOT NULL,
    complaint_date DATE NOT NULL,
    status ENUM('Open', 'In Progress', 'Resolved') NOT NULL DEFAULT 'Open',
    priority ENUM('Low', 'Medium', 'High') NOT NULL DEFAULT 'Medium',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_maintenance_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_maintenance_resource
        FOREIGN KEY (resource_id) REFERENCES resources(id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS maintenance_updates (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    complaint_id BIGINT UNSIGNED NOT NULL,
    staff_id BIGINT UNSIGNED NOT NULL,
    remarks TEXT NOT NULL,
    previous_status ENUM('Open', 'In Progress', 'Resolved') NOT NULL,
    new_status ENUM('Open', 'In Progress', 'Resolved') NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_maintenance_updates_complaint
        FOREIGN KEY (complaint_id) REFERENCES maintenance(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_maintenance_updates_staff
        FOREIGN KEY (staff_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DELIMITER //

CREATE TRIGGER trg_maintenance_updates_staff_role_before_insert
BEFORE INSERT ON maintenance_updates
FOR EACH ROW
BEGIN
    DECLARE v_role VARCHAR(10);
    SELECT role INTO v_role FROM users WHERE id = NEW.staff_id;
    IF v_role IS NULL OR v_role NOT IN ('Staff', 'Admin') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'maintenance_updates.staff_id must reference a Staff or Admin user';
    END IF;
END//

CREATE TRIGGER trg_maintenance_updates_staff_role_before_update
BEFORE UPDATE ON maintenance_updates
FOR EACH ROW
BEGIN
    DECLARE v_role VARCHAR(10);
    SELECT role INTO v_role FROM users WHERE id = NEW.staff_id;
    IF v_role IS NULL OR v_role NOT IN ('Staff', 'Admin') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'maintenance_updates.staff_id must reference a Staff or Admin user';
    END IF;
END//

CREATE PROCEDURE sp_acquire_booking_lock(
    IN p_resource_id BIGINT UNSIGNED,
    IN p_booking_date DATE,
    IN p_timeout_seconds INT
)
BEGIN
    DECLARE v_lock_name VARCHAR(100);
    SET v_lock_name = CONCAT(
        'smart_campus:booking:',
        p_resource_id,
        ':',
        DATE_FORMAT(p_booking_date, '%Y-%m-%d')
    );
    SELECT GET_LOCK(v_lock_name, p_timeout_seconds) AS lock_acquired;
END//

CREATE PROCEDURE sp_release_booking_lock(
    IN p_resource_id BIGINT UNSIGNED,
    IN p_booking_date DATE
)
BEGIN
    DECLARE v_lock_name VARCHAR(100);
    SET v_lock_name = CONCAT(
        'smart_campus:booking:',
        p_resource_id,
        ':',
        DATE_FORMAT(p_booking_date, '%Y-%m-%d')
    );
    SELECT RELEASE_LOCK(v_lock_name) AS lock_released;
END//

DELIMITER ;
