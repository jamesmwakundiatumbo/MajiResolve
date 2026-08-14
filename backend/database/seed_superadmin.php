<?php

/**
 * Add the Ministry of Water and Sanitation, Nairobi County superadmin.
 * Run this on an existing database without rebuilding other demo users.
 */

require_once __DIR__ . '/../config/database.php';

$plainPassword = 'Password123!';
$passwordHash = password_hash($plainPassword, PASSWORD_DEFAULT);

db()->exec(
    "INSERT IGNORE INTO roles (name, description) VALUES
     ('superadmin', 'Ministry of Water and Sanitation, Nairobi County office. Full access to every incident action.')"
);

$roleStatement = db()->prepare('SELECT id FROM roles WHERE name = :name LIMIT 1');
$roleStatement->execute(['name' => 'superadmin']);
$role = $roleStatement->fetch();

if (!$role) {
    throw new RuntimeException('The superadmin role could not be created.');
}

$userStatement = db()->prepare(
    'INSERT INTO users (role_id, full_name, email, phone, password_hash)
     VALUES (:role_id, :full_name, :email, :phone, :password_hash)
     ON DUPLICATE KEY UPDATE
        role_id = VALUES(role_id),
        full_name = VALUES(full_name),
        phone = VALUES(phone),
        password_hash = VALUES(password_hash),
        is_active = 1'
);

$userStatement->execute([
    'role_id' => (int) $role['id'],
    'full_name' => 'MoWS Nairobi County Superadmin',
    'email' => 'superadmin@majiresolve.test',
    'phone' => '0700000004',
    'password_hash' => $passwordHash
]);

echo "Ministry superadmin created successfully.\n";
echo "Office: Ministry of Water and Sanitation, Nairobi County\n";
echo "Email: superadmin@majiresolve.test\n";
echo "Password: {$plainPassword}\n";
echo "This account can perform every resident, officer and technician action.\n";
