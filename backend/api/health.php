<?php

// Load JSON headers, helpers and the database connection.
require_once __DIR__ . '/../bootstrap.php';

// The SELECT statement proves that PHP can communicate with MySQL.
$statement = db()->query('SELECT NOW() AS database_time');
$result = $statement->fetch();

// Return a success response for the setup test.
json_success('MajiResolve API and database are available.', [
    'database_time' => $result['database_time'] ?? null,
    'php_version' => PHP_VERSION
]);
