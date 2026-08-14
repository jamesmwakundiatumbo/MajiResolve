<?php

// Load the shared API environment.
require_once __DIR__ . '/../bootstrap.php';

// Only an officer can assign work to a technician.
$officer = require_role(['officer']);
require_method('POST');
require_csrf();
$data = json_input();

$incidentId = filter_var($data['incident_id'] ?? null, FILTER_VALIDATE_INT);
$technicianId = filter_var($data['technician_id'] ?? null, FILTER_VALIDATE_INT);
$note = clean_string($data['assignment_note'] ?? '');

if (!$incidentId || !$technicianId) {
    json_error('Select a valid incident and technician.', 422);
}

$incident = find_incident((int) $incidentId);

if ($incident['status'] !== 'Under Review') {
    json_error('Only an incident Under Review can be assigned.', 409);
}

$technicianStatement = db()->prepare(
    'SELECT users.id
     FROM users
     INNER JOIN roles ON roles.id = users.role_id
     WHERE users.id = :id
       AND roles.name = :role
       AND users.is_active = 1
     LIMIT 1'
);
$technicianStatement->execute([
    'id' => (int) $technicianId,
    'role' => 'technician'
]);

if (!$technicianStatement->fetch()) {
    json_error('The selected user is not an active technician.', 422);
}

db()->beginTransaction();

try {
    $closePrevious = db()->prepare(
        'UPDATE incident_assignments
         SET completed_at = NOW()
         WHERE incident_id = :incident_id
           AND completed_at IS NULL'
    );
    $closePrevious->execute(['incident_id' => (int) $incidentId]);

    $insert = db()->prepare(
        'INSERT INTO incident_assignments
            (incident_id, technician_id, assigned_by, assignment_note)
         VALUES
            (:incident_id, :technician_id, :assigned_by, :assignment_note)'
    );
    $insert->execute([
        'incident_id' => (int) $incidentId,
        'technician_id' => (int) $technicianId,
        'assigned_by' => (int) $officer['id'],
        'assignment_note' => $note === '' ? null : $note
    ]);

    $update = db()->prepare(
        'UPDATE incidents SET status = :status WHERE id = :id'
    );
    $update->execute([
        'status' => 'Assigned',
        'id' => (int) $incidentId
    ]);

    add_status_history(
        (int) $incidentId,
        (int) $officer['id'],
        'Under Review',
        'Assigned',
        $note === '' ? 'Technician assigned.' : $note
    );

    db()->commit();
} catch (Throwable $exception) {
    db()->rollBack();
    throw $exception;
}

json_success('The technician was assigned successfully.');
