<?php

/**
 * MajiResolve PHP bootstrap.
 * CLASS CONCEPTS: PHP variables, arrays, functions, conditions and sessions.
 * PROJECT EXTENSIONS: JSON responses, CSRF protection and exception handling.
 */

// Use strict types in every API file that includes this file.
declare(strict_types=1);

// Configure the session cookie before the session starts.
session_set_cookie_params([
    'httponly' => true,
    'secure' => false,
    'samesite' => 'Lax',
    'path' => '/'
]);

// Start a new session or continue an existing session.
session_start();

// Tell the browser that every API response is JSON.
header('Content-Type: application/json; charset=utf-8');

// Prevent the browser from guessing another content type.
header('X-Content-Type-Options: nosniff');

// Prevent private API responses from being cached.
header('Cache-Control: no-store');

// Load the database and reusable helper functions once.
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/helpers.php';

// Create one random CSRF token for the current session.
if (!isset($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

// Convert unexpected server exceptions into controlled JSON.
set_exception_handler(function (Throwable $exception): void {
    // Store complete technical details in the PHP error log.
    error_log((string) $exception);

    // Return a safe message instead of exposing SQL or passwords.
    json_error('An unexpected server error occurred.', 500);
});
