<?php

// Load sessions, database access and helper functions.
require_once __DIR__ . '/../bootstrap.php';

// Select the requested authentication operation from the query string.
$action = clean_string($_GET['action'] ?? 'current');

// Return the current user and CSRF token.
if ($action === 'current') {
    $userId = current_user_id();

    if ($userId === null) {
        json_error('No authenticated session exists.', 401);
    }

    $user = require_auth();
    json_success('Authenticated session restored.', [
        'user' => $user,
        'csrf_token' => $_SESSION['csrf_token']
    ]);
}

// Register a new resident account.
if ($action === 'register') {
    require_method('POST');
    $data = json_input();

    $fullName = clean_string($data['full_name'] ?? '');
    $email = strtolower(clean_string($data['email'] ?? ''));
    $phone = clean_string($data['phone'] ?? '');
    $password = clean_string($data['password'] ?? '');
    $confirmation = clean_string($data['password_confirmation'] ?? '');
    $errors = [];

    if (mb_strlen($fullName) < 2 || mb_strlen($fullName) > 100) {
        $errors['full_name'] = 'Enter a name containing 2 to 100 characters.';
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $errors['email'] = 'Enter a valid email address.';
    }

    if (mb_strlen($phone) < 7 || mb_strlen($phone) > 20) {
        $errors['phone'] = 'Enter a valid telephone number.';
    }

    if (mb_strlen($password) < 8) {
        $errors['password'] = 'The password must contain at least 8 characters.';
    }

    if ($password !== $confirmation) {
        $errors['password_confirmation'] = 'The passwords do not match.';
    }

    if ($errors !== []) {
        json_error('Please correct the registration form.', 422, $errors);
    }

    $duplicate = db()->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
    $duplicate->execute(['email' => $email]);

    if ($duplicate->fetch()) {
        json_error('That email address is already registered.', 409, [
            'email' => 'Choose another email address or log in.'
        ]);
    }

    $role = db()->prepare('SELECT id FROM roles WHERE name = :name LIMIT 1');
    $role->execute(['name' => 'resident']);
    $residentRole = $role->fetch();

    if (!$residentRole) {
        json_error('The resident role is missing from the database.', 500);
    }

    $statement = db()->prepare(
        'INSERT INTO users
            (role_id, full_name, email, phone, password_hash)
         VALUES
            (:role_id, :full_name, :email, :phone, :password_hash)'
    );

    $statement->execute([
        'role_id' => (int) $residentRole['id'],
        'full_name' => $fullName,
        'email' => $email,
        'phone' => $phone,
        'password_hash' => password_hash($password, PASSWORD_DEFAULT)
    ]);

    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) db()->lastInsertId();
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));

    $user = require_auth();
    json_success('Registration completed successfully.', [
        'user' => $user,
        'csrf_token' => $_SESSION['csrf_token']
    ], 201);
}

// Authenticate an existing account.
if ($action === 'login') {
    require_method('POST');
    $data = json_input();

    $email = strtolower(clean_string($data['email'] ?? ''));
    $password = clean_string($data['password'] ?? '');

    $statement = db()->prepare(
        'SELECT users.id, users.password_hash, users.is_active
         FROM users
         WHERE users.email = :email
         LIMIT 1'
    );

    $statement->execute(['email' => $email]);
    $account = $statement->fetch();

    if (
        !$account ||
        (int) $account['is_active'] !== 1 ||
        !password_verify($password, $account['password_hash'])
    ) {
        json_error('The email address or password is incorrect.', 401);
    }

    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) $account['id'];
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));

    $user = require_auth();
    json_success('Login completed successfully.', [
        'user' => $user,
        'csrf_token' => $_SESSION['csrf_token']
    ]);
}

// Destroy the authenticated session.
if ($action === 'logout') {
    require_method('POST');
    require_auth();
    require_csrf();

    $_SESSION = [];

    if (ini_get('session.use_cookies')) {
        $parameters = session_get_cookie_params();
        setcookie(
            session_name(),
            '',
            time() - 42000,
            $parameters['path'],
            $parameters['domain'],
            $parameters['secure'],
            $parameters['httponly']
        );
    }

    session_destroy();
    json_success('Logout completed successfully.');
}

// Create an expiring password-reset token.
if ($action === 'forgot') {
    require_method('POST');
    $data = json_input();
    $email = strtolower(clean_string($data['email'] ?? ''));

    $statement = db()->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
    $statement->execute(['email' => $email]);
    $user = $statement->fetch();

    $developmentToken = null;

    if ($user) {
        $plainToken = bin2hex(random_bytes(32));
        $tokenHash = hash('sha256', $plainToken);
        $expiresAt = date('Y-m-d H:i:s', time() + 1800);

        $deleteOld = db()->prepare(
            'DELETE FROM password_reset_tokens
             WHERE user_id = :user_id OR expires_at < NOW()'
        );
        $deleteOld->execute(['user_id' => (int) $user['id']]);

        $insert = db()->prepare(
            'INSERT INTO password_reset_tokens
                (user_id, token_hash, expires_at)
             VALUES
                (:user_id, :token_hash, :expires_at)'
        );
        $insert->execute([
            'user_id' => (int) $user['id'],
            'token_hash' => $tokenHash,
            'expires_at' => $expiresAt
        ]);

        // The token is returned only to make the local classroom demo possible.
        $developmentToken = $plainToken;
    }

    json_success(
        'If the account exists, a password-reset instruction has been created.',
        ['development_token' => $developmentToken]
    );
}

// Replace a forgotten password using a valid token.
if ($action === 'reset') {
    require_method('POST');
    $data = json_input();

    $token = clean_string($data['token'] ?? '');
    $password = clean_string($data['password'] ?? '');
    $confirmation = clean_string($data['password_confirmation'] ?? '');
    $errors = [];

    if ($token === '') {
        $errors['token'] = 'A reset token is required.';
    }

    if (mb_strlen($password) < 8) {
        $errors['password'] = 'The password must contain at least 8 characters.';
    }

    if ($password !== $confirmation) {
        $errors['password_confirmation'] = 'The passwords do not match.';
    }

    if ($errors !== []) {
        json_error('Please correct the reset form.', 422, $errors);
    }

    $tokenHash = hash('sha256', $token);
    $statement = db()->prepare(
        'SELECT id, user_id
         FROM password_reset_tokens
         WHERE token_hash = :token_hash
           AND used_at IS NULL
           AND expires_at > NOW()
         LIMIT 1'
    );
    $statement->execute(['token_hash' => $tokenHash]);
    $record = $statement->fetch();

    if (!$record) {
        json_error('The reset token is invalid, expired or already used.', 422);
    }

    db()->beginTransaction();

    try {
        $updateUser = db()->prepare(
            'UPDATE users SET password_hash = :password_hash WHERE id = :user_id'
        );
        $updateUser->execute([
            'password_hash' => password_hash($password, PASSWORD_DEFAULT),
            'user_id' => (int) $record['user_id']
        ]);

        $useToken = db()->prepare(
            'UPDATE password_reset_tokens SET used_at = NOW() WHERE id = :id'
        );
        $useToken->execute(['id' => (int) $record['id']]);

        db()->commit();
    } catch (Throwable $exception) {
        db()->rollBack();
        throw $exception;
    }

    json_success('The password was reset successfully. You may now log in.');
}

// Reject unknown actions instead of silently doing nothing.
json_error('Unknown authentication action.', 404);
