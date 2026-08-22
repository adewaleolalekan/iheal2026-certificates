<?php
require __DIR__ . '/../helpers.php';
$config = app_config();
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title><?= e($config['certificate_title']) ?> — <?= e($config['conference_name']) ?></title>
<meta name="description" content="Download your <?= e($config['certificate_title']) ?> from <?= e($config['conference_name']) ?>">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,700&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/app.css">
</head>
<body>
<main class="page">

    <header class="masthead">
        <?php if (!empty($config['logo_path'])): ?>
        <img class="masthead-logo" src="<?= e($config['logo_path']) ?>" alt="<?= e($config['organizer']) ?> logo">
        <?php endif; ?>
        <p class="masthead-over"><?= e($config['organizer']) ?></p>
        <h1 class="masthead-title"><?= e($config['conference_name']) ?></h1>
        <p class="masthead-sub"><?= e($config['conference_date']) ?> · <?= e($config['conference_city']) ?></p>
        <div class="masthead-rule" aria-hidden="true"><span></span><i></i><span></span></div>
    </header>

    <section class="card" id="lookup-section" aria-labelledby="lookup-heading">
        <h2 id="lookup-heading" class="card-heading">Claim your certificate</h2>
        <p class="card-text">Enter the email address you registered with and we'll generate your <?= e($config['certificate_title']) ?>.</p>

        <form id="lookup-form" novalidate>
            <label class="field-label" for="email">Email address</label>
            <input
                class="field-input"
                type="email"
                id="email"
                name="email"
                inputmode="email"
                autocomplete="email"
                autocapitalize="none"
                spellcheck="false"
                placeholder="you@example.com"
                required>
            <button class="btn" type="submit" id="lookup-btn">Get my certificate</button>
            <p class="form-status" id="form-status" role="status" aria-live="polite"></p>
        </form>
    </section>

    <section class="card card--cert" id="cert-section" hidden aria-labelledby="cert-heading">
        <h2 id="cert-heading" class="card-heading">Your certificate is ready</h2>
        <p class="card-text" id="cert-greeting"></p>

        <div class="cert-frame">
            <canvas id="certificate" width="2000" height="1414" aria-label="Generated certificate preview"></canvas>
        </div>

        <a class="btn btn--gold" id="download-btn" href="#" download="certificate.png">Download certificate (PNG)</a>
        <p class="cert-id-line">Certificate ID: <code id="cert-id"></code></p>
        <p class="card-text card-text--small">The QR code on your certificate links to a live verification page anyone can use to confirm it is genuine.</p>
        <button class="link-btn" id="start-over" type="button">Use a different email</button>
    </section>

</main>

<script>
window.CERT_CONFIG = <?= json_encode([
    'conference_name'   => $config['conference_name'],
    'conference_date'   => $config['conference_date'],
    'conference_city'   => $config['conference_city'],
    'organizer'         => $config['organizer'],
    'certificate_title' => $config['certificate_title'],
    'logo_path'         => $config['logo_path'],
    'convener_name'     => $config['convener_name'],
    'convener_title'    => $config['convener_title'],
    'signature_path'    => $config['signature_path'],
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?>;
</script>
<script src="assets/vendor/qrcode.js"></script>
<script src="assets/js/app.js"></script>
</body>
</html>
