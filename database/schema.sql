-- Create the project database if it does not already exist.
CREATE DATABASE IF NOT EXISTS majiresolve
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

-- Select the database for the remaining statements.
USE majiresolve;

-- Temporarily disable foreign-key checks while rebuilding development tables.
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS password_reset_tokens;
DROP TABLE IF EXISTS role_applications;
DROP TABLE IF EXISTS incident_status_history;
DROP TABLE IF EXISTS incident_assignments;
DROP TABLE IF EXISTS incidents;
DROP TABLE IF EXISTS incident_categories;
DROP TABLE IF EXISTS service_areas;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS roles;

SET FOREIGN_KEY_CHECKS = 1;

-- Store role names once instead of repeating them in every user record.
CREATE TABLE roles (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Store residents, officers and technicians.
CREATE TABLE users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    role_id INT UNSIGNED NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(190) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_users_role
        FOREIGN KEY (role_id) REFERENCES roles(id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Store the limited zones covered by the demonstration organisation.
CREATE TABLE service_areas (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255) NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

-- Store approved classifications for water incidents.
CREATE TABLE incident_categories (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255) NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

-- Store the current state of each reported incident.
CREATE TABLE incidents (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tracking_number VARCHAR(30) NOT NULL UNIQUE,
    reported_by INT UNSIGNED NOT NULL,
    category_id INT UNSIGNED NOT NULL,
    service_area_id INT UNSIGNED NOT NULL,
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    landmark VARCHAR(255) NULL,
    priority ENUM('Low', 'Medium', 'High') NOT NULL DEFAULT 'Medium',
    status ENUM(
        'Submitted',
        'Under Review',
        'Assigned',
        'In Progress',
        'Resolved',
        'Closed',
        'Rejected',
        'Cancelled'
    ) NOT NULL DEFAULT 'Submitted',
    resolution_summary TEXT NULL,
    sorted_at TIMESTAMP NULL DEFAULT NULL,
    feedback_rating TINYINT UNSIGNED NULL,
    feedback_comment VARCHAR(1000) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL DEFAULT NULL,
    CONSTRAINT fk_incidents_reporter
        FOREIGN KEY (reported_by) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_incidents_category
        FOREIGN KEY (category_id) REFERENCES incident_categories(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_incidents_area
        FOREIGN KEY (service_area_id) REFERENCES service_areas(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_incidents_status (status),
    INDEX idx_incidents_reported_by (reported_by),
    INDEX idx_incidents_created_at (created_at)
) ENGINE=InnoDB;

-- Preserve assignment history instead of storing only one technician on incidents.
CREATE TABLE incident_assignments (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    incident_id INT UNSIGNED NOT NULL,
    technician_id INT UNSIGNED NOT NULL,
    assigned_by INT UNSIGNED NOT NULL,
    assignment_note VARCHAR(1000) NULL,
    assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL DEFAULT NULL,
    CONSTRAINT fk_assignments_incident
        FOREIGN KEY (incident_id) REFERENCES incidents(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_assignments_technician
        FOREIGN KEY (technician_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_assignments_officer
        FOREIGN KEY (assigned_by) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_assignments_active (incident_id, technician_id, completed_at)
) ENGINE=InnoDB;

-- Preserve every incident-status change for accountability.
CREATE TABLE incident_status_history (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    incident_id INT UNSIGNED NOT NULL,
    changed_by INT UNSIGNED NOT NULL,
    old_status VARCHAR(50) NULL,
    new_status VARCHAR(50) NOT NULL,
    change_note VARCHAR(1000) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_history_incident
        FOREIGN KEY (incident_id) REFERENCES incidents(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_history_user
        FOREIGN KEY (changed_by) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_history_incident_date (incident_id, created_at)
) ENGINE=InnoDB;

-- Store resident requests for officer or technician access.
CREATE TABLE role_applications (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    requested_role VARCHAR(50) NOT NULL,
    reason VARCHAR(1000) NULL,
    status ENUM('Pending', 'Approved', 'Rejected') NOT NULL DEFAULT 'Pending',
    review_note VARCHAR(1000) NULL,
    reviewed_by INT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP NULL DEFAULT NULL,
    CONSTRAINT fk_applications_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_applications_reviewer
        FOREIGN KEY (reviewed_by) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_applications_status (status, created_at)
) ENGINE=InnoDB;

-- Store hashed, expiring and single-use password-reset tokens.
CREATE TABLE password_reset_tokens (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    token_hash CHAR(64) NOT NULL UNIQUE,
    expires_at DATETIME NOT NULL,
    used_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_reset_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    INDEX idx_reset_expiry (expires_at)
) ENGINE=InnoDB;

-- Insert the three system roles.
INSERT INTO roles (name, description) VALUES
('resident', 'Reports and tracks community water incidents.'),
('officer', 'Reviews incidents, assigns technicians and closes cases.'),
('technician', 'Receives assignments and records repair progress.');

-- Ministry of Water and Sanitation office in Nairobi County.
INSERT INTO roles (name, description) VALUES
('superadmin', 'Ministry of Water and Sanitation, Nairobi County office. Full access to every incident action.');

-- Insert demonstration service areas.
INSERT INTO service_areas (name, description) VALUES
('Garden Estate', 'Residential blocks inside Garden Estate.'),
('Market Zone', 'Market stalls, shops and nearby streets.'),
('School Zone', 'Schools and nearby community facilities.'),
('Health Centre Zone', 'The health centre and surrounding buildings.');

-- Insert water-related incident categories.
INSERT INTO incident_categories (name, description) VALUES
('Pipe Leakage', 'Visible leakage from a pipe, valve or connection.'),
('Water Interruption', 'Unexpected or prolonged lack of water supply.'),
('Low Pressure', 'Water is available but pressure is insufficient.'),
('Water Quality Concern', 'Unusual colour, smell, particles or suspected contamination.'),
('Meter Problem', 'Damaged, inaccessible or apparently inaccurate meter.'),
('Damaged Infrastructure', 'Damage to tanks, chambers, taps or other water assets.');
