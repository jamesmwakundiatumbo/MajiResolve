<?php

/**
 * Add the role-application table to an existing MajiResolve database.
 */

require_once __DIR__ . '/../config/database.php';

db()->exec(
    "CREATE TABLE IF NOT EXISTS role_applications (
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
    ) ENGINE=InnoDB"
);

echo "Role application table is ready.\n";
echo "Residents can request officer or technician access.\n";
echo "The Nairobi County ministry superadmin can review and upgrade permissions.\n";
