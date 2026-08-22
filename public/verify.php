<?php
require __DIR__ . '/../helpers.php';

$config = app_config();
$certId = trim((string)($_GET['id'] ?? ''));

$attendee = null;
if ($certId !== '' && preg_match('/^[a-f0-9]{20}$/', $certId)) {
    $attendee = find_attendee_by_cert_id($certId);
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Certificate Verification — <?= e($config['conference_name']) ?></title>
<meta name="robots" content="noindex">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/app.css">
</head>
<body class="verify-body">
<main class="verify-card" role="main">
<?php if ($attendee !== null): ?>
    <div class="verify-badge verify-badge--ok" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
    </div>
    <p class="verify-kicker">Certificate verified</p>
    <h1 class="verify-title">This certificate is authentic</h1>
    <dl class="verify-details">
        <div><dt>Awarded to</dt><dd><?= e($attendee['first_name'] . ' ' . $attendee['last_name']) ?></dd></div>
        <div><dt>Event</dt><dd><?= e($config['conference_name']) ?></dd></div>
        <div><dt>Date</dt><dd><?= e($config['conference_date']) ?></dd></div>
        <div><dt>Location</dt><dd><?= e($config['conference_city']) ?></dd></div>
        <div><dt>Issued by</dt><dd><?= e($config['organizer']) ?></dd></div>
    </dl>
    <p class="verify-id">Certificate ID <code><?= e($certId) ?></code></p>
<?php else: ?>
    <div class="verify-badge verify-badge--fail" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6M9 9l6 6"/></svg>
    </div>
    <p class="verify-kicker">Verification failed</p>
    <h1 class="verify-title">Certificate not recognized</h1>
    <p class="verify-note">We could not find a certificate with this ID. It may have been mistyped or is not genuine. Contact <strong><?= e($config['organizer']) ?></strong> if you believe this is a mistake.</p>
<?php endif; ?>
</main>
</body>
</html>
