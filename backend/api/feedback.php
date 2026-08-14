<?php

// Load sessions, security, helper functions and PDO.
require_once __DIR__ . '/../bootstrap.php';

// A resident confirms that one reported issue is now sorted.
$user = require_auth();
require_method('POST');
require_csrf();
$data = json_input();

$incidentId = filter_var($data['incident_id'] ?? null, FILTER_VALIDATE_INT);
$rating = filter_var($data['feedback_rating'] ?? null, FILTER_VALIDATE_INT);
$comment = clean_string($data['feedback_comment'] ?? '');

if (!$incidentId) {
    json_error('A valid incident ID is required.', 422);
}

$incident = find_incident((int) $incidentId);
$isOwner = (int) $incident['reported_by'] === (int) $user['id'];

if (!$isOwner && !is_superadmin($user)) {
    json_error('Only the person who reported this issue can mark it as sorted.', 403);
}

if ($incident['sorted_at']) {
    json_error('This issue has already been marked as sorted.', 409);
}

if (!in_array($incident['status'], ['In Progress', 'Resolved', 'Closed'], true)) {
    json_error('This issue cannot be marked as sorted yet.', 409);
}

if ($rating === false || $rating < 1 || $rating > 5) {
    json_error('Choose a rating from 1 to 5.', 422);
}

if (mb_strlen($comment) < 5 || mb_strlen($comment) > 1000) {
    json_error('Enter a short comment so the service can improve.', 422);
}

db()->beginTransaction();

try {
    $statement = db()->prepare(
        'UPDATE incidents
         SET status = :status,
             sorted_at = NOW(),
             feedback_rating = :feedback_rating,
             feedback_comment = :feedback_comment
         WHERE id = :id'
    );
    $statement->execute([
        'status' => 'Closed',
        'feedback_rating' => $rating,
        'feedback_comment' => $comment,
        'id' => (int) $incidentId
    ]);

    add_status_history(
        (int) $incidentId,
        (int) $user['id'],
        $incident['status'],
        'Closed',
        'Resident confirmed the issue is sorted. Rating: ' . $rating . '/5. ' . $comment
    );

    db()->commit();
} catch (Throwable $exception) {
    db()->rollBack();
    throw $exception;
}

json_success('Thank you. The issue is marked as sorted.');
