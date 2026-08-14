<?php

/**
 * Add resident sorted-confirmation fields to an existing database.
 */

require_once __DIR__ . '/../config/database.php';

$columns = [
    'sorted_at' => 'TIMESTAMP NULL DEFAULT NULL',
    'feedback_rating' => 'TINYINT UNSIGNED NULL',
    'feedback_comment' => 'VARCHAR(1000) NULL'
];

foreach ($columns as $name => $definition) {
    $exists = db()->prepare(
        'SELECT COUNT(*) AS total
         FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = :table_name
           AND COLUMN_NAME = :column_name'
    );
    $exists->execute([
        'table_name' => 'incidents',
        'column_name' => $name
    ]);
    $row = $exists->fetch();

    if ((int) ($row['total'] ?? 0) === 0) {
        db()->exec("ALTER TABLE incidents ADD COLUMN {$name} {$definition}");
    }
}

echo "Resident sorted confirmation fields are ready.\n";
