<?php

// Load the shared API environment.
require_once __DIR__ . '/../bootstrap.php';

// County reports are for the ministry superadmin only.
$user = require_auth();
require_method('GET');

if (!is_superadmin($user)) {
    json_error('Only the ministry office can view these reports.', 403);
}

$summary = db()->query(
    'SELECT
        COUNT(*) AS total,
        SUM(status IN ("Submitted", "Under Review", "Assigned", "In Progress", "Resolved")) AS open_count,
        SUM(sorted_at IS NOT NULL) AS sorted_count,
        ROUND(AVG(TIMESTAMPDIFF(HOUR, created_at, sorted_at)), 1) AS average_hours,
        ROUND(AVG(feedback_rating), 1) AS average_rating
     FROM incidents
     WHERE deleted_at IS NULL'
)->fetch();

$feedback = db()->query(
    'SELECT incidents.tracking_number, incidents.title, incidents.feedback_rating,
            incidents.feedback_comment, incidents.created_at, incidents.sorted_at,
            areas.name AS service_area_name
     FROM incidents
     INNER JOIN service_areas AS areas
         ON areas.id = incidents.service_area_id
     WHERE incidents.deleted_at IS NULL
       AND incidents.sorted_at IS NOT NULL
     ORDER BY incidents.sorted_at DESC
     LIMIT 20'
)->fetchAll();

foreach ($feedback as &$item) {
    $item['time_taken'] = time_taken_label($item['created_at'] ?? null, $item['sorted_at'] ?? null);
}
unset($item);

json_success('Reports loaded.', [
    'summary' => [
        'total' => (int) ($summary['total'] ?? 0),
        'open_count' => (int) ($summary['open_count'] ?? 0),
        'sorted_count' => (int) ($summary['sorted_count'] ?? 0),
        'average_hours' => $summary['average_hours'] !== null ? (float) $summary['average_hours'] : null,
        'average_rating' => $summary['average_rating'] !== null ? (float) $summary['average_rating'] : null
    ],
    'feedback' => $feedback
]);
