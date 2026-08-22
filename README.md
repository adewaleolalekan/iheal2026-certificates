# iheal2026-certificates

Certificate generator for the **i-HEAL Global Youth Forum 2026**.

A lightweight PHP web app for issuing verifiable conference certificates.
Attendees enter their email address; the app looks them up in a CSV file and
generates a personalized certificate (PNG download) with a QR code that links
to a live verification page. **No database required** — perfect for Hostinger
shared hosting.

## How it works

1. **Claim** — `index.php`: attendee enters their email (mobile-first UI).
2. **Lookup** — `api/lookup.php`: matches the email (case-insensitive) against
   `data/attendees.csv` and returns the name plus a signed certificate ID.
3. **Certificate** — rendered in the browser on an HTML canvas and downloaded
   as a high-resolution PNG (2000×1414). The QR code encodes the verify URL.
4. **Verify** — `verify.php?id=…`: anyone scanning the QR code lands on a page
   confirming the certificate holder, event, and date. Fake IDs are rejected.

Certificate IDs are `HMAC-SHA256(email, secret_key)` — they cannot be forged
without the secret key in `config.php`, and the raw attendee list is never
exposed to the browser.

## Project layout

```
conference-certificates/
├── config.php              ← EDIT: conference details + secret key
├── helpers.php             ← CSV reading, ID signing, URL building
├── data/
│   ├── attendees.csv       ← REPLACE with your attendee list
│   └── .htaccess           ← blocks direct web access (fallback)
└── public/                 ← web root (upload contents to public_html)
    ├── index.php
    ├── verify.php
    ├── api/lookup.php
    ├── assets/ (css, js, vendored QR library)
    └── .htaccess
```

## Deploying to Hostinger

1. **Prepare your attendee CSV** with a header row:
   `email,first_name,last_name` — one attendee per line.
2. **Edit `config.php`**:
   - Set `conference_name`, `conference_date`, `conference_city`, `organizer`.
   - Set `convener_name` and `convener_title` for the signature block.
   - Set `secret_key` to a long random string (e.g. 64 characters). Do this
     **before** sharing certificates — changing it later invalidates all
     previously generated IDs.
3. **Replace the placeholder images**:
   - `public/assets/img/logo.png` — the host logo, shown at the top of the
     page and the certificate (PNG with transparency, roughly square).
   - `public/assets/img/signature.png` — the convener's scanned signature on
     a transparent background (~700×260px). To leave a blank space for a
     wet-ink signature instead, set `signature_path` to `''` in `config.php`.
4. **Upload via hPanel → File Manager** (or FTP):
   - Upload the **contents of `public/`** into `public_html/`.
   - Upload `config.php`, `helpers.php`, and the `data/` folder into your
     account home directory (one level **above** `public_html`). This keeps
     the attendee list and secret key completely outside the web root.
5. **Check the PHP version**: hPanel → Advanced → PHP Configuration →
   PHP 8.0 or newer (the code is compatible with 7.4+ too).
6. Visit your domain and test with an email from the CSV.

### If you must put everything inside `public_html`

It still works — the included `.htaccess` files block direct access to the
`data/` folder and CSV files. Placing `config.php` and `data/` outside the
web root as described above is simply the safer option.

### Optional

- Set `base_url` in `config.php` to your full domain (e.g.
  `https://certs.example.com`). If left empty it is auto-detected, which works
  in virtually all Hostinger setups.
- Enable the free SSL in hPanel so QR links are `https://`.

## Running locally

```bash
php -S localhost:8000 -t public
# open http://localhost:8000
```

## Sample data

`data/attendees.csv` ships with 5 fake attendees for testing, e.g.
`amara.okafor@example.com`. **Replace it with your real list before launch.**

## Notes & limits

- The lookup reveals whether an email is in the attendee list. That is
  intentional for this use case; do not put sensitive data in the CSV beyond
  names.
- Verification works by scanning the CSV, which is fine for thousands of
  attendees. If you ever exceed ~50k rows, consider a database instead.
