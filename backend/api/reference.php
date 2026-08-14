<?php

// Load the common API environment.
require_once __DIR__ . '/../bootstrap.php';

// Reference data is available only to authenticated users.
$user = require_auth();
require_method('GET');

// Load active incident categories.
$categories = db()->query(
    'SELECT id, name FROM incident_categories WHERE is_active = 1 ORDER BY name'
)->fetchAll();

// Load active service areas.
$areas = db()->query(
    'SELECT id, name FROM service_areas WHERE is_active = 1 ORDER BY name'
)->fetchAll();

// Officers additionally need the technician list for assignment.
$technicians = [];

if ($user['role'] === 'officer' || is_superadmin($user)) {
    $statement = db()->prepare(
        'SELECT users.id, users.full_name
         FROM users
         INNER JOIN roles ON roles.id = users.role_id
         WHERE roles.name = :role AND users.is_active = 1
         ORDER BY users.full_name'
    );
    $statement->execute(['role' => 'technician']);
    $technicians = $statement->fetchAll();
}

json_success('Reference data loaded.', [
    'categories' => $categories,
    'service_areas' => $areas,
    'technicians' => $technicians
]);
