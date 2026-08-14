<?php

// Load sessions, database access and shared business helpers.
require_once __DIR__ . '/../bootstrap.php';

// Status changes are allowed only for officers and technicians.
$user = require_role(['officer', 'technician']);
require_method('POST');
require_csrf();
$data = json_input();

$incidentId = filter_var($data['incident_id'] ?? null, FILTER_VALIDATE_INT);
$newStatus = clean_string($data['new_status'] ?? '');
$note = clean_string($data['note'] ?? '');
$resolutionSummary = clean_string($data['resolution_summary'] ?? '');
$storedResolutionSummary = $resolutionSummary === '' ? null : $resolutionSummary;

if (!$incidentId) {
    json_error('A valid incident ID is required.', 422);
}

$incident = find_incident((int) $incidentId);

if (!can_view_incident($user, $incident)) {
    json_error('You cannot update this incident.', 403);
}

$oldStatus = $incident['status'];

// Define the permitted workflow for each role and current state.
$officerTransitions = [
    'Submitted' => ['Under Review', 'Rejected'],
    'Resolved' => ['Closed']
];

$technicianTransitions = [
    'Assigned' => ['In Progress'],
    'In Progress' => ['Resolved']
];

if (is_superadmin($user)) {
    $allowed = array_values(array_unique(array_merge(
        $officerTransitions[$oldStatus] ?? [],
        $technicianTransitions[$oldStatus] ?? []
    )));
} else {
    $allowed = $user['role'] === 'officer'
        ? ($officerTransitions[$oldStatus] ?? [])
        : ($technicianTransitions[$oldStatus] ?? []);
}

if (!in_array($newStatus, $allowed, true)) {
    json_error(
        "The {$user['role']} role cannot change {$oldStatus} to {$newStatus}.",
        409
    );
}

if ($newStatus === 'Resolved' && mb_strlen($resolutionSummary) < 20) {
    json_error('Enter a resolution summary containing at least 20 characters.', 422);
}

if ($newStatus === 'Rejected' && mb_strlen($note) < 5) {
    json_error('Explain why the incident is being rejected.', 422);
}

db()->beginTransaction();

try {
    $statement = db()->prepare(
        'UPDATE incidents
         SET status = :status,
             resolution_summary = COALESCE(
                 :resolution_summary,
                 resolution_summary
             )
         WHERE id = :id'
    );
    $statement->execute([
        'status' => $newStatus,
        'resolution_summary' => $storedResolutionSummary,
        'id' => (int) $incidentId
    ]);

    if ($newStatus === 'Resolved') {
        $completeAssignment = db()->prepare(
            'UPDATE incident_assignments
             SET completed_at = NOW()
             WHERE incident_id = :incident_id
               AND technician_id = :technician_id
               AND completed_at IS NULL'
        );
        $completeAssignment->execute([
            'incident_id' => (int) $incidentId,
            'technician_id' => (int) $user['id']
        ]);

        if (is_superadmin($user)) {
            $completeAnyAssignment = db()->prepare(
                'UPDATE incident_assignments
                 SET completed_at = NOW()
                 WHERE incident_id = :incident_id
                   AND completed_at IS NULL'
            );
            $completeAnyAssignment->execute([
                'incident_id' => (int) $incidentId
            ]);
        }
    }

    add_status_history(
        (int) $incidentId,
        (int) $user['id'],
        $oldStatus,
        $newStatus,
        $note === '' ? null : $note
    );

    db()->commit();
} catch (Throwable $exception) {
    db()->rollBack();
    throw $exception;
}

json_success('The incident status was updated successfully.');
