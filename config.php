<?php
/**
 * Conference Certificate Generator — configuration.
 *
 * EDIT THIS FILE before going live. Keep it outside the web root if possible.
 */

return [
    // ---- Conference identity (shown on the certificate & verify page) ----
    'conference_name'    => 'Global Digital Innovation Summit 2026',
    'conference_date'    => '14–15 August 2026',
    'conference_city'    => 'Lagos, Nigeria',
    'organizer'          => 'GDIS Organizing Committee',
    'certificate_title'  => 'Certificate of Participation',

    // ---- Branding & signatory ----
    // Logo shown at the top of the page and the certificate. Replace
    // public/assets/img/logo.png with your host's logo (PNG, square-ish).
    // Set to '' to hide it entirely.
    'logo_path'          => 'assets/img/logo.png',

    // Signature block on the certificate. Replace
    // public/assets/img/signature.png with a scanned signature on a
    // transparent background (~700x260px). Set signature_path to '' to
    // leave a blank space for a wet-ink signature.
    'convener_name'      => 'Dr. Adaeze Nwosu',
    'convener_title'     => 'Event Convener',
    'signature_path'     => 'assets/img/signature.png',

    // ---- Security ----
    // Change this to a long random string BEFORE going live. It is used to
    // sign certificate IDs so they cannot be forged from an email address.
    'secret_key'         => 'CHANGE-ME-64-random-characters-please',

    // ---- Data ----
    'csv_path'           => __DIR__ . '/data/attendees.csv',

    // ---- URL ----
    // Leave empty to auto-detect from the current request, or set explicitly,
    // e.g. 'https://certs.yourdomain.com'
    'base_url'           => '',
];
