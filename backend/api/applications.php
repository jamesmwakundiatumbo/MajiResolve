<?php

// Load sessions, security, helper functions and PDO.
require_once __DIR__ . '/../bootstrap.php';

// Role applications are available only after login.
$user = require_auth();
$action = clean_string($_GET['action'] ?? 'list');
$allowedStaffRoles = ['officer', 'technician'];

// READ. Residents see their own requests. Superadmin sees every request and user.
if ($action === 'list') {
    require_method('GET');

    if (is_superadmin($user)) {
        $applications = db()->query(
            "SELECT applications.id, applications.requested_role, applications.reason,
                    applications.status, applications.review_note, applications.created_at,
                    applications.reviewed_at, applicants.full_name, applicants.email,
                    applicants.phone, current_roles.name AS applicant_role,
                    reviewers.full_name AS reviewer_name
             FROM role_applications AS applications
             INNER JOIN users AS applicants
                 ON applicants.id = applications.user_id
             INNER JOIN roles AS current_roles
                 ON current_roles.id = applicants.role_id
             LEFT JOIN users AS reviewers
                 ON reviewers.id = applications.reviewed_by
             ORDER BY applications.status = 'Pending' DESC,
                      applications.created_at DESC"
        )->fetchAll();

        $accounts = db()->query(
            'SELECT users.id, users.full_name, users.email, users.phone,
                    users.is_active, roles.name AS role
             FROM users
             INNER JOIN roles ON roles.id = users.role_id
             ORDER BY roles.name, users.full_name'
        )->fetchAll();

        json_success('Access applications loaded.', [
            'applications' => $applications,
            'users' => $accounts
        ]);
    }

    $statement = db()->prepare(
        'SELECT id, requested_role, reason, status, review_note, created_at, reviewed_at
         FROM role_applications
         WHERE user_id = :user_id
         ORDER BY created_at DESC'
    );
    $statement->execute(['user_id' => (int) $user['id']]);

    json_success('Your access applications were loaded.', [
        'applications' => $statement->fetchAll()
    ]);
}

// CREATE. A resident asks the ministry office to upgrade their permission.
if ($action === 'apply') {
    require_method('POST');
    require_csrf();

    if ($user['role'] !== 'resident') {
        json_error('Only a resident account can request additional access.', 403);
    }

    $data = json_input();
    $requestedRole = clean_string($data['requested_role'] ?? '');
    $reason = clean_string($data['reason'] ?? '');
    $errors = [];

    if (!in_array($requestedRole, $allowedStaffRoles, true)) {
        $errors['requested_role'] = 'Select the access you are requesting.';
    }

    if (mb_strlen($reason) < 10 || mb_strlen($reason) > 1000) {
        $errors['reason'] = 'Explain why you need this access using 10 to 1,000 characters.';
    }

    if ($errors !== []) {
        json_error('Please correct the access request.', 422, $errors);
    }

    if ($user['pending_application']) {
        json_error('You already have an access request waiting for review.', 409);
    }

    $statement = db()->prepare(
        'INSERT INTO role_applications
            (user_id, requested_role, reason, status)
         VALUES
            (:user_id, :requested_role, :reason, :status)'
    );
    $statement->execute([
        'user_id' => (int) $user['id'],
        'requested_role' => $requestedRole,
        'reason' => $reason,
        'status' => 'Pending'
    ]);

    json_success('Your access request was submitted for review.', [
        'pending_application' => current_pending_application((int) $user['id'])
    ], 201);
}

// UPDATE. Superadmin approves or rejects one application.
if ($action === 'review') {
    require_method('POST');
    require_csrf();

    if (!is_superadmin($user)) {
        json_error('Only the ministry office can review access requests.', 403);
    }

    $data = json_input();
    $applicationId = filter_var($data['application_id'] ?? null, FILTER_VALIDATE_INT);
    $decision = clean_string($data['decision'] ?? '');
    $reviewNote = clean_string($data['review_note'] ?? '');

    if (!$applicationId || !in_array($decision, ['Approved', 'Rejected'], true)) {
        json_error('Select a valid application and decision.', 422);
    }

    if ($decision === 'Rejected' && mb_strlen($reviewNote) < 5) {
        json_error('Explain why the request is being rejected.', 422);
    }

    $statement = db()->prepare(
        'SELECT applications.id, applications.user_id, applications.requested_role,
                applications.status, roles.name AS applicant_role
         FROM role_applications AS applications
         INNER JOIN users ON users.id = applications.user_id
         INNER JOIN roles ON roles.id = users.role_id
         WHERE applications.id = :id
         LIMIT 1'
    );
    $statement->execute(['id' => (int) $applicationId]);
    $application = $statement->fetch();

    if (!$application) {
        json_error('The access request was not found.', 404);
    }

    if ($application['status'] !== 'Pending') {
        json_error('This access request has already been reviewed.', 409);
    }

    if (!in_array($application['requested_role'], $allowedStaffRoles, true)) {
        json_error('That requested role cannot be granted.', 422);
    }

    db()->beginTransaction();

    try {
        if ($decision === 'Approved') {
            $updateUser = db()->prepare(
                'UPDATE users SET role_id = :role_id WHERE id = :id'
            );
            $updateUser->execute([
                'role_id' => find_role_id($application['requested_role']),
                'id' => (int) $application['user_id']
            ]);
        }

        $updateApplication = db()->prepare(
            'UPDATE role_applications
             SET status = :status,
                 review_note = :review_note,
                 reviewed_by = :reviewed_by,
                 reviewed_at = NOW()
             WHERE id = :id'
        );
        $updateApplication->execute([
            'status' => $decision,
            'review_note' => $reviewNote === '' ? null : $reviewNote,
            'reviewed_by' => (int) $user['id'],
            'id' => (int) $applicationId
        ]);

        db()->commit();
    } catch (Throwable $exception) {
        db()->rollBack();
        throw $exception;
    }

    json_success(
        $decision === 'Approved'
            ? 'The account permission was upgraded.'
            : 'The access request was rejected.'
    );
}

// UPDATE. Superadmin can also change a permission without a written request.
if ($action === 'upgrade') {
    require_method('POST');
    require_csrf();

    if (!is_superadmin($user)) {
        json_error('Only the ministry office can upgrade permissions.', 403);
    }

    $data = json_input();
    $userId = filter_var($data['user_id'] ?? null, FILTER_VALIDATE_INT);
    $newRole = clean_string($data['role'] ?? '');

    if (!$userId || !in_array($newRole, ['resident', 'officer', 'technician'], true)) {
        json_error('Select a valid account and permission.', 422);
    }

    if ((int) $userId === (int) $user['id']) {
        json_error('The ministry superadmin account cannot change its own role.', 403);
    }

    $accountStatement = db()->prepare(
        'SELECT users.id, roles.name AS role
         FROM users
         INNER JOIN roles ON roles.id = users.role_id
         WHERE users.id = :id
         LIMIT 1'
    );
    $accountStatement->execute(['id' => (int) $userId]);
    $account = $accountStatement->fetch();

    if (!$account) {
        json_error('The account was not found.', 404);
    }

    if ($account['role'] === 'superadmin') {
        json_error('A ministry superadmin account cannot be changed here.', 403);
    }

    $updateUser = db()->prepare(
        'UPDATE users SET role_id = :role_id WHERE id = :id'
    );
    $updateUser->execute([
        'role_id' => find_role_id($newRole),
        'id' => (int) $userId
    ]);

    json_success('The account permission was updated.');
}

json_error('Unknown application action.', 404);
