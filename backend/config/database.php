<?php

// Require PHP to respect the declared parameter and return types.
declare(strict_types=1);

/**
 * Return one reusable PDO database connection.
 */
function db(): PDO
{
    // static keeps the connection available after the function's first call.
    static $connection = null;

    // Return the existing connection instead of creating another one.
    if ($connection instanceof PDO) {
        return $connection;
    }

    // These values match a normal local XAMPP installation.
    $host = '127.0.0.1';
    $database = 'majiresolve';
    $username = 'root';
    $password = '';

    // The DSN tells PDO the database type, host, database and character set.
    $dsn = "mysql:host={$host};dbname={$database};charset=utf8mb4";

    // Configure PDO to throw exceptions and return associative arrays.
    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false
    ];

    // Open the connection. A PDOException is thrown if it fails.
    $connection = new PDO($dsn, $username, $password, $options);

    // Return the working connection to the calling code.
    return $connection;
}
