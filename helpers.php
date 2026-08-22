<?php
/**
 * Shared helpers: config loading, CSV lookup, certificate IDs, URLs.
 */

function app_config(): array {
    static $config = null;
    if ($config === null) {
        $config = require __DIR__ . '/config.php';
    }
    return $config;
}

/**
 * Read attendees from the CSV file.
 * Expected columns (header row recommended): email, first_name, last_name
 * Column detection is tolerant of different header spellings and order.
 *
 * @return array<int, array{email:string, first_name:string, last_name:string}>
 */
function read_attendees(string $csvPath): array {
    $attendees = [];
    if (!is_readable($csvPath)) {
        return $attendees;
    }
    $handle = fopen($csvPath, 'r');
    if (!$handle) {
        return $attendees;
    }

    $colEmail = 0; $colFirst = 1; $colLast = 2;
    $firstRow = true;

    while (($row = fgetcsv($handle, 0, ',', '"', '')) !== false) {
        if ($firstRow) {
            $firstRow = false;
            $normalized = array_map(
                fn($h) => strtolower(trim(preg_replace('/[^a-z_]/', '', strtolower((string)$h)))),
                $row
            );
            if (in_array('email', $normalized, true)) {
                $colEmail = array_search('email', $normalized, true);
                $firstIdx = array_search('first_name', $normalized, true);
                if ($firstIdx === false) $firstIdx = array_search('firstname', $normalized, true);
                $colFirst = $firstIdx !== false ? $firstIdx : 1;
                $lastIdx = array_search('last_name', $normalized, true);
                if ($lastIdx === false) $lastIdx = array_search('lastname', $normalized, true);
                $colLast = $lastIdx !== false ? $lastIdx : 2;
                continue; // header row consumed
            }
            // No header row — fall through and treat this row as data.
        }
        $email = strtolower(trim($row[$colEmail] ?? ''));
        if ($email === '') {
            continue;
        }
        $attendees[] = [
            'email'      => $email,
            'first_name' => trim($row[$colFirst] ?? ''),
            'last_name'  => trim($row[$colLast] ?? ''),
        ];
    }
    fclose($handle);
    return $attendees;
}

function find_attendee_by_email(string $email): ?array {
    $email = strtolower(trim($email));
    foreach (read_attendees(app_config()['csv_path']) as $attendee) {
        if (hash_equals($attendee['email'], $email)) {
            return $attendee;
        }
    }
    return null;
}

/** Signed, unforgeable certificate ID derived from the attendee's email. */
function certificate_id(string $email): string {
    return substr(hash_hmac('sha256', strtolower(trim($email)), app_config()['secret_key']), 0, 20);
}

function find_attendee_by_cert_id(string $id): ?array {
    foreach (read_attendees(app_config()['csv_path']) as $attendee) {
        if (hash_equals(certificate_id($attendee['email']), $id)) {
            return $attendee;
        }
    }
    return null;
}

function base_url(): string {
    $config = app_config();
    if (!empty($config['base_url'])) {
        return rtrim($config['base_url'], '/');
    }
    $proto = $_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '';
    $https = $proto === 'https'
        || (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['SERVER_PORT'] ?? '') == 443);
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    return ($https ? 'https' : 'http') . '://' . $host;
}

function verify_url(string $certId): string {
    return base_url() . '/verify.php?id=' . rawurlencode($certId);
}

function e(string $value): string {
    return htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
}
