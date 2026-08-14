<?php

// Load the PDO connection without starting an HTTP session.
require_once __DIR__ . '/../config/database.php';

// Ensure the ministry overlay role exists on databases created before this addition.
db()->exec(
    "INSERT IGNORE INTO roles (name, description) VALUES
     ('superadmin', 'Ministry of Water and Sanitation, Nairobi County office. Full access to every incident action.')"
);

// All demonstration accounts intentionally share one known classroom password.
$plainPassword = 'Password123!';
$passwordHash = password_hash($plainPassword, PASSWORD_DEFAULT);

// Define the three users as an array of associative arrays.
$demoUsers = [
    [
        'role' => 'resident',
        'full_name' => 'Demo Resident',
        'email' => 'resident@majiresolve.test',
        'phone' => '0700000001'
    ],
    [
        'role' => 'officer',
        'full_name' => 'Demo Officer',
        'email' => 'officer@majiresolve.test',
        'phone' => '0700000002'
    ],
    [
        'role' => 'technician',
        'full_name' => 'Demo Technician',
        'email' => 'technician@majiresolve.test',
        'phone' => '0700000003'
    ],
    [
        'role' => 'superadmin',
        'full_name' => 'MoWS Nairobi County Superadmin',
        'email' => 'superadmin@majiresolve.test',
        'phone' => '0700000004'
    ]
];

// Prepare reusable statements before the loop.
$roleStatement = db()->prepare('SELECT id FROM roles WHERE name = :name LIMIT 1');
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

// Create or refresh each demonstration account.
foreach ($demoUsers as $demoUser) {
    $roleStatement->execute(['name' => $demoUser['role']]);
    $role = $roleStatement->fetch();

    if (!$role) {
        throw new RuntimeException("Missing role: {$demoUser['role']}");
    }

    $userStatement->execute([
        'role_id' => (int) $role['id'],
        'full_name' => $demoUser['full_name'],
        'email' => $demoUser['email'],
        'phone' => $demoUser['phone'],
        'password_hash' => $passwordHash
    ]);
}

echo "Demo users created successfully.\n";
echo "Resident: resident@majiresolve.test\n";
echo "Officer: officer@majiresolve.test\n";
echo "Technician: technician@majiresolve.test\n";
echo "Superadmin (MoWS Nairobi County): superadmin@majiresolve.test\n";
echo "Password for all accounts: {$plainPassword}\n";
