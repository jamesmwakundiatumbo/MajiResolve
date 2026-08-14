<?php

// Load sessions, security, helper functions and PDO.
require_once __DIR__ . '/../bootstrap.php';

// Every incident operation requires an authenticated user.
$user = require_auth();
$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');

// READ. Return one incident when an ID is supplied, otherwise return a list.
if ($method === 'GET') {
    $incidentId = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

    if ($incidentId) {
        $incident = find_incident((int) $incidentId);

        if (!can_view_incident($user, $incident)) {
            json_error('You cannot view this incident.', 403);
        }

        $historyStatement = db()->prepare(
            'SELECT history.old_status, history.new_status,
                    history.change_note, history.created_at,
                    users.full_name AS changed_by_name,
                    roles.name AS changed_by_role
             FROM incident_status_history AS history
             INNER JOIN users ON users.id = history.changed_by
             INNER JOIN roles ON roles.id = users.role_id
             WHERE history.incident_id = :incident_id
             ORDER BY history.created_at ASC, history.id ASC'
        );
        $historyStatement->execute(['incident_id' => (int) $incidentId]);
        $incident['time_taken'] = time_taken_label(
            $incident['created_at'] ?? null,
            $incident['sorted_at'] ?? null
        );

        json_success('Incident loaded.', [
            'incident' => $incident,
            'history' => $historyStatement->fetchAll()
        ]);
    }

    $search = clean_string($_GET['search'] ?? '');
    $status = clean_string($_GET['status'] ?? '');
    $where = ['incidents.deleted_at IS NULL'];
    $parameters = [];

    if ($user['role'] === 'resident') {
        $where[] = 'incidents.reported_by = :resident_id';
        $parameters['resident_id'] = (int) $user['id'];
    }

    if ($user['role'] === 'technician') {
        $where[] = 'assignments.technician_id = :technician_id';
        $where[] = 'assignments.completed_at IS NULL';
        $parameters['technician_id'] = (int) $user['id'];
    }

    if ($search !== '') {
        $where[] = '(incidents.tracking_number LIKE :search OR incidents.title LIKE :search)';
        $parameters['search'] = '%' . $search . '%';
    }

    if ($status !== '') {
        $where[] = 'incidents.status = :status';
        $parameters['status'] = $status;
    }

    $sql =
        'SELECT incidents.id, incidents.tracking_number, incidents.title,
                incidents.priority, incidents.status, incidents.created_at,
                categories.name AS category_name,
                areas.name AS service_area_name,
                reporters.full_name AS reporter_name,
                technicians.full_name AS technician_name
         FROM incidents
         INNER JOIN incident_categories AS categories
             ON categories.id = incidents.category_id
         INNER JOIN service_areas AS areas
             ON areas.id = incidents.service_area_id
         INNER JOIN users AS reporters
             ON reporters.id = incidents.reported_by
         LEFT JOIN incident_assignments AS assignments
             ON assignments.incident_id = incidents.id
            AND assignments.completed_at IS NULL
         LEFT JOIN users AS technicians
             ON technicians.id = assignments.technician_id
         WHERE ' . implode(' AND ', $where) . '
         ORDER BY incidents.created_at DESC';

    $statement = db()->prepare($sql);
    $statement->execute($parameters);

    json_success('Incidents loaded.', [
        'incidents' => $statement->fetchAll()
    ]);
}

// CREATE. A resident reports a new water incident.
if ($method === 'POST') {
    $resident = require_role(['resident']);
    require_csrf();
    $data = json_input();

    $title = clean_string($data['title'] ?? '');
    $description = clean_string($data['description'] ?? '');
    $landmark = clean_string($data['landmark'] ?? '');
    $priority = clean_string($data['priority'] ?? 'Medium');
    $categoryId = filter_var($data['category_id'] ?? null, FILTER_VALIDATE_INT);
    $serviceAreaId = filter_var($data['service_area_id'] ?? null, FILTER_VALIDATE_INT);
    $errors = [];

    if (mb_strlen($title) < 5 || mb_strlen($title) > 150) {
        $errors['title'] = 'The title must contain 5 to 150 characters.';
    }

    if (mb_strlen($description) < 20 || mb_strlen($description) > 2000) {
        $errors['description'] = 'The description must contain 20 to 2,000 characters.';
    }

    if (mb_strlen($landmark) > 255) {
        $errors['landmark'] = 'The landmark cannot exceed 255 characters.';
    }

    if (!in_array($priority, ['Low', 'Medium', 'High'], true)) {
        $errors['priority'] = 'Select Low, Medium or High.';
    }

    if (!$categoryId) {
        $errors['category_id'] = 'Select an incident category.';
    }

    if (!$serviceAreaId) {
        $errors['service_area_id'] = 'Select a service area.';
    }

    if ($errors !== []) {
        json_error('Please correct the incident form.', 422, $errors);
    }

    $categoryCheck = db()->prepare(
        'SELECT id FROM incident_categories WHERE id = :id AND is_active = 1 LIMIT 1'
    );
    $categoryCheck->execute(['id' => (int) $categoryId]);

    $areaCheck = db()->prepare(
        'SELECT id FROM service_areas WHERE id = :id AND is_active = 1 LIMIT 1'
    );
    $areaCheck->execute(['id' => (int) $serviceAreaId]);

    if (!$categoryCheck->fetch() || !$areaCheck->fetch()) {
        json_error('The selected category or service area is invalid.', 422);
    }

    $trackingNumber = make_tracking_number();
    db()->beginTransaction();

    try {
        $statement = db()->prepare(
            'INSERT INTO incidents
                (tracking_number, reported_by, category_id, service_area_id,
                 title, description, landmark, priority, status)
             VALUES
                (:tracking_number, :reported_by, :category_id, :service_area_id,
                 :title, :description, :landmark, :priority, :status)'
        );

        $statement->execute([
            'tracking_number' => $trackingNumber,
            'reported_by' => (int) $resident['id'],
            'category_id' => (int) $categoryId,
            'service_area_id' => (int) $serviceAreaId,
            'title' => $title,
            'description' => $description,
            'landmark' => $landmark === '' ? null : $landmark,
            'priority' => $priority,
            'status' => 'Submitted'
        ]);

        $incidentId = (int) db()->lastInsertId();
        add_status_history(
            $incidentId,
            (int) $resident['id'],
            null,
            'Submitted',
            'Incident reported by resident.'
        );

        db()->commit();
    } catch (Throwable $exception) {
        db()->rollBack();
        throw $exception;
    }

    json_success('The incident was reported successfully.', [
        'incident_id' => $incidentId,
        'tracking_number' => $trackingNumber
    ], 201);
}

// UPDATE. A resident edits an incident while it is still Submitted.
if ($method === 'PUT') {
    $resident = require_role(['resident']);
    require_csrf();
    $incidentId = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

    if (!$incidentId) {
        json_error('A valid incident ID is required.', 422);
    }

    $incident = find_incident((int) $incidentId);

    if (!is_superadmin($resident) && (int) $incident['reported_by'] !== (int) $resident['id']) {
        json_error('You can edit only your own incident.', 403);
    }

    if ($incident['status'] !== 'Submitted') {
        json_error('An incident can be edited only while it is Submitted.', 409);
    }

    $data = json_input();
    $title = clean_string($data['title'] ?? '');
    $description = clean_string($data['description'] ?? '');
    $landmark = clean_string($data['landmark'] ?? '');
    $priority = clean_string($data['priority'] ?? 'Medium');

    if (mb_strlen($title) < 5 || mb_strlen($description) < 20) {
        json_error('Enter a valid title and a detailed description.', 422);
    }

    if (!in_array($priority, ['Low', 'Medium', 'High'], true)) {
        json_error('Select a valid priority.', 422);
    }

    $statement = db()->prepare(
        'UPDATE incidents
         SET title = :title,
             description = :description,
             landmark = :landmark,
             priority = :priority
         WHERE id = :id'
    );
    $statement->execute([
        'title' => $title,
        'description' => $description,
        'landmark' => $landmark === '' ? null : $landmark,
        'priority' => $priority,
        'id' => (int) $incidentId
    ]);

    json_success('The incident was updated successfully.');
}

// DELETE. A resident cancels, rather than permanently destroys, an incident.
if ($method === 'DELETE') {
    $resident = require_role(['resident']);
    require_csrf();
    $incidentId = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

    if (!$incidentId) {
        json_error('A valid incident ID is required.', 422);
    }

    $incident = find_incident((int) $incidentId);

    if (!is_superadmin($resident) && (int) $incident['reported_by'] !== (int) $resident['id']) {
        json_error('You can cancel only your own incident.', 403);
    }

    if ($incident['status'] !== 'Submitted') {
        json_error('An incident can be cancelled only while it is Submitted.', 409);
    }

    db()->beginTransaction();

    try {
        $statement = db()->prepare(
            'UPDATE incidents
             SET status = :status
             WHERE id = :id'
        );
        $statement->execute([
            'status' => 'Cancelled',
            'id' => (int) $incidentId
        ]);

        add_status_history(
            (int) $incidentId,
            (int) $resident['id'],
            'Submitted',
            'Cancelled',
            'Incident cancelled by resident.'
        );

        db()->commit();
    } catch (Throwable $exception) {
        db()->rollBack();
        throw $exception;
    }

    json_success('The incident was cancelled successfully.');
}

json_error('Unsupported incident operation.', 405);
