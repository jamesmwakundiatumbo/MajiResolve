<?php

// Use strict typing for all helper functions.
declare(strict_types=1);

/**
 * Send a successful JSON response and stop execution.
 *
 * @param array<string, mixed> $data
 */
function json_success(string $message, array $data = [], int $status = 200): never
{
    http_response_code($status);
    echo json_encode([
        'success' => true,
        'message' => $message,
        'data' => $data
    ], JSON_UNESCAPED_SLASHES);
    exit;
}

/**
 * Send an error JSON response and stop execution.
 *
 * @param array<string, string> $errors
 */
function json_error(string $message, int $status = 400, array $errors = []): never
{
    http_response_code($status);
    echo json_encode([
        'success' => false,
        'message' => $message,
        'errors' => $errors
    ], JSON_UNESCAPED_SLASHES);
    exit;
}

/**
 * Require one expected HTTP request method.
 */
function require_method(string $expected): void
{
    $actual = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');

    if ($actual !== strtoupper($expected)) {
        json_error("This endpoint requires {$expected}.", 405);
    }
}

/**
 * Decode the JSON request body into a PHP associative array.
 *
 * @return array<string, mixed>
 */
function json_input(): array
{
    $rawBody = file_get_contents('php://input');
    $data = json_decode($rawBody ?: '{}', true);

    if (!is_array($data)) {
        json_error('The request body must contain valid JSON.', 400);
    }

    return $data;
}

/**
 * Return a trimmed string or an empty string.
 *
 * @param mixed $value
 */
function clean_string(mixed $value): string
{
    return is_string($value) ? trim($value) : '';
}

/**
 * Return the logged-in user ID or null.
 */
function current_user_id(): ?int
{
    $value = $_SESSION['user_id'] ?? null;
    return is_numeric($value) ? (int) $value : null;
}

/**
 * Require authentication and return the trusted user record.
 *
 * @return array<string, mixed>
 */
function require_auth(): array
{
    $userId = current_user_id();

    if ($userId === null) {
        json_error('Authentication is required.', 401);
    }

    $statement = db()->prepare(
        'SELECT users.id, users.full_name, users.email, users.phone,
                users.is_active, roles.name AS role
         FROM users
         INNER JOIN roles ON roles.id = users.role_id
         WHERE users.id = :id
         LIMIT 1'
    );

    $statement->execute(['id' => $userId]);
    $user = $statement->fetch();

    if (!$user || (int) $user['is_active'] !== 1) {
        session_unset();
        session_destroy();
        json_error('The authenticated account is unavailable.', 401);
    }

    $user['pending_application'] = current_pending_application((int) $user['id']);

    return $user;
}

/**
 * Return the most recent pending role application for one user.
 *
 * @return array<string, mixed>|null
 */
function current_pending_application(int $userId): ?array
{
    try {
        $statement = db()->prepare(
            'SELECT id, requested_role, reason, status, created_at
             FROM role_applications
             WHERE user_id = :user_id AND status = :status
             ORDER BY id DESC
             LIMIT 1'
        );
        $statement->execute([
            'user_id' => $userId,
            'status' => 'Pending'
        ]);
        $application = $statement->fetch();

        return $application ?: null;
    } catch (Throwable $exception) {
        return null;
    }
}

/**
 * Return a role identifier by its unique name.
 */
function find_role_id(string $name): int
{
    $statement = db()->prepare('SELECT id FROM roles WHERE name = :name LIMIT 1');
    $statement->execute(['name' => $name]);
    $role = $statement->fetch();

    if (!$role) {
        json_error("The {$name} role is missing from the database.", 500);
    }

    return (int) $role['id'];
}

/**
 * Ministry of Water and Sanitation, Nairobi County overlay role.
 * Superadmin keeps existing resident, officer and technician rules unchanged.
 *
 * @param array<string, mixed> $user
 */
function is_superadmin(array $user): bool
{
    return ($user['role'] ?? '') === 'superadmin';
}

/**
 * Require one of the allowed application roles.
 *
 * @param list<string> $allowedRoles
 * @return array<string, mixed>
 */
function require_role(array $allowedRoles): array
{
    $user = require_auth();

    if (is_superadmin($user)) {
        return $user;
    }

    if (!in_array($user['role'], $allowedRoles, true)) {
        json_error('You do not have permission for this action.', 403);
    }

    return $user;
}

/**
 * Check the CSRF token for an authenticated state-changing request.
 */
function require_csrf(): void
{
    $submitted = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    $stored = $_SESSION['csrf_token'] ?? '';

    if (
        !is_string($submitted) ||
        !is_string($stored) ||
        $stored === '' ||
        !hash_equals($stored, $submitted)
    ) {
        json_error('The security token is invalid or expired.', 419);
    }
}

/**
 * Load one incident by its numeric identifier.
 *
 * @return array<string, mixed>
 */
function find_incident(int $incidentId): array
{
    $statement = db()->prepare(
        'SELECT incidents.*, categories.name AS category_name,
                areas.name AS service_area_name,
                reporters.full_name AS reporter_name,
                technicians.id AS technician_id,
                technicians.full_name AS technician_name
         FROM incidents
         INNER JOIN incident_categories AS categories
             ON categories.id = incidents.category_id
         INNER JOIN service_areas AS areas
             ON areas.id = incidents.service_area_id
         INNER JOIN users AS reporters
             ON reporters.id = incidents.reported_by
         LEFT JOIN incident_assignments AS assignments
             ON assignments.id = (
                 SELECT latest_assignment.id
                 FROM incident_assignments AS latest_assignment
                 WHERE latest_assignment.incident_id = incidents.id
                 ORDER BY latest_assignment.assigned_at DESC,
                          latest_assignment.id DESC
                 LIMIT 1
             )
         LEFT JOIN users AS technicians
             ON technicians.id = assignments.technician_id
         WHERE incidents.id = :id
         LIMIT 1'
    );

    $statement->execute(['id' => $incidentId]);
    $incident = $statement->fetch();

    if (!$incident) {
        json_error('The incident was not found.', 404);
    }

    return $incident;
}

/**
 * Determine whether a user can view one incident.
 *
 * @param array<string, mixed> $user
 * @param array<string, mixed> $incident
 */
function can_view_incident(array $user, array $incident): bool
{
    if (is_superadmin($user)) {
        return true;
    }

    if ($user['role'] === 'officer') {
        return true;
    }

    if ($user['role'] === 'resident') {
        return (int) $incident['reported_by'] === (int) $user['id'];
    }

    if ($user['role'] === 'technician') {
        $statement = db()->prepare(
            'SELECT id
             FROM incident_assignments
             WHERE incident_id = :incident_id
               AND technician_id = :technician_id
             LIMIT 1'
        );
        $statement->execute([
            'incident_id' => (int) $incident['id'],
            'technician_id' => (int) $user['id']
        ]);

        return (bool) $statement->fetch();
    }

    return false;
}

/**
 * Generate a readable, unique tracking number.
 */
function make_tracking_number(): string
{
    do {
        $candidate = 'MR-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(3)));
        $statement = db()->prepare(
            'SELECT id FROM incidents WHERE tracking_number = :number LIMIT 1'
        );
        $statement->execute(['number' => $candidate]);
    } while ($statement->fetch());

    return $candidate;
}

/**
 * Record one status-history row.
 */
function add_status_history(
    int $incidentId,
    int $changedBy,
    ?string $oldStatus,
    string $newStatus,
    ?string $note
): void {
    $statement = db()->prepare(
        'INSERT INTO incident_status_history
            (incident_id, changed_by, old_status, new_status, change_note)
         VALUES
            (:incident_id, :changed_by, :old_status, :new_status, :change_note)'
    );

    $statement->execute([
        'incident_id' => $incidentId,
        'changed_by' => $changedBy,
        'old_status' => $oldStatus,
        'new_status' => $newStatus,
        'change_note' => $note
    ]);
}

/**
 * Turn two timestamps into a short readable duration.
 */
function time_taken_label(?string $from, ?string $to): ?string
{
    if (!$from || !$to) {
        return null;
    }

    $seconds = strtotime($to) - strtotime($from);

    if ($seconds < 0) {
        return null;
    }

    $hours = intdiv($seconds, 3600);
    $days = intdiv($hours, 24);
    $remainHours = $hours % 24;

    if ($days > 0) {
        return $days . ' day(s), ' . $remainHours . ' hour(s)';
    }

    if ($hours > 0) {
        return $hours . ' hour(s)';
    }

    $minutes = max(1, intdiv($seconds, 60));
    return $minutes . ' minute(s)';
}
