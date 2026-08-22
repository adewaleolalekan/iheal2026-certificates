<?php
/**
 * POST /api/lookup.php
 * Body: email=<attendee email>
 * Response: { found, first_name, last_name, cert_id, verify_url }
 */

require __DIR__ . '/../../helpers.php';

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['found' => false, 'error' => 'method_not_allowed']);
    exit;
}

$email = strtolower(trim((string)($_POST['email'] ?? '')));

if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['found' => false, 'error' => 'invalid_email']);
    exit;
}

$attendee = find_attendee_by_email($email);

if ($attendee === null) {
    http_response_code(404);
    echo json_encode(['found' => false, 'error' => 'not_found']);
    exit;
}

$certId = certificate_id($attendee['email']);

echo json_encode([
    'found'      => true,
    'first_name' => $attendee['first_name'],
    'last_name'  => $attendee['last_name'],
    'cert_id'    => $certId,
    'verify_url' => verify_url($certId),
]);
