<?php

// Load the shared API environment.
require_once __DIR__ . '/../bootstrap.php';

// Dashboard information is visible only after login.
$user = require_auth();
require_method('GET');

$where = ['incidents.deleted_at IS NULL'];
$parameters = [];
$join = '';

if ($user['role'] === 'resident') {
    $where[] = 'incidents.reported_by = :user_id';
    $parameters['user_id'] = (int) $user['id'];
}

if ($user['role'] === 'technician') {
    $join =
        ' INNER JOIN incident_assignments AS assignments
              ON assignments.incident_id = incidents.id
             AND assignments.completed_at IS NULL ';
    $where[] = 'assignments.technician_id = :user_id';
    $parameters['user_id'] = (int) $user['id'];
}

$sql =
    'SELECT
        COUNT(*) AS total,
        SUM(incidents.status IN ("Submitted", "Under Review", "Assigned", "In Progress")) AS open_count,
        SUM(incidents.status = "Resolved") AS resolved_count,
        SUM(incidents.status = "Closed") AS closed_count
     FROM incidents' . $join . '
     WHERE ' . implode(' AND ', $where);

$statement = db()->prepare($sql);
$statement->execute($parameters);
$summary = $statement->fetch();

json_success('Dashboard summary loaded.', [
    'summary' => [
        'total' => (int) ($summary['total'] ?? 0),
        'open_count' => (int) ($summary['open_count'] ?? 0),
        'resolved_count' => (int) ($summary['resolved_count'] ?? 0),
        'closed_count' => (int) ($summary['closed_count'] ?? 0)
    ]
]);
