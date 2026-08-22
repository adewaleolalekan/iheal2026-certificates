/* Conference Certificates — form handling + certificate rendering */
(function () {
    'use strict';

    var CFG = window.CERT_CONFIG || {};
    var W = 2000, H = 1414; // certificate canvas (landscape, ~A4 ratio)

    var form = document.getElementById('lookup-form');
    var emailInput = document.getElementById('email');
    var lookupBtn = document.getElementById('lookup-btn');
    var status = document.getElementById('form-status');
    var certSection = document.getElementById('cert-section');
    var certGreeting = document.getElementById('cert-greeting');
    var canvas = document.getElementById('certificate');
    var downloadBtn = document.getElementById('download-btn');
    var certIdEl = document.getElementById('cert-id');
    var startOver = document.getElementById('start-over');

    function setStatus(msg, ok) {
        status.textContent = msg || '';
        status.classList.toggle('form-status--ok', !!ok);
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        var email = emailInput.value.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setStatus('Please enter a valid email address.');
            emailInput.focus();
            return;
        }

        lookupBtn.disabled = true;
        lookupBtn.textContent = 'Looking you up\u2026';
        setStatus('');

        var body = new FormData();
        body.append('email', email);

        fetch('api/lookup.php', { method: 'POST', body: body })
            .then(function (res) {
                return res.text().then(function (text) {
                    var data = null;
                    try { data = JSON.parse(text); } catch (e) { /* not JSON */ }
                    return { status: res.status, data: data, raw: text };
                });
            })
            .then(function (result) {
                if (!result.data) {
                    var snippet = (result.raw || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
                    setStatus('Unexpected server response (HTTP ' + result.status + ')' + (snippet ? ': ' + snippet : '.') + ' Please try again.');
                    return;
                }
                if (result.status === 404 || !result.data.found) {
                    setStatus('We couldn\u2019t find a registration for this email. Check for typos, or try the address you used to register.');
                    return;
                }
                setStatus('Found you \u2014 your certificate is below.', true);
                showCertificate(result.data);
            })
            .catch(function (err) {
                setStatus('Network error (' + (err && err.message ? err.message : 'request failed') + '). Check your connection and try again.');
            })
            .finally(function () {
                lookupBtn.disabled = false;
                lookupBtn.textContent = 'Get my certificate';
            });
    });

    startOver.addEventListener('click', function () {
        certSection.hidden = true;
        setStatus('');
        emailInput.value = '';
        emailInput.focus();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    /* ------------------------------------------------------------------ */
    /* Certificate rendering                                               */
    /* ------------------------------------------------------------------ */

    function loadFonts() {
        var wanted = [
            '600 96px "Cormorant Garamond"',
            'italic 700 140px "Cormorant Garamond"',
            '500 60px "Cormorant Garamond"',
            'italic 500 54px "Cormorant Garamond"',
            '600 36px "Manrope"',
            '700 40px "Manrope"'
        ];
        if (!document.fonts || !document.fonts.load) return Promise.resolve();
        return Promise.all(wanted.map(function (f) { return document.fonts.load(f).catch(function () {}); }));
    }

    // Draw text with manual letter-spacing (canvas letterSpacing is not universal).
    function drawSpacedText(ctx, text, cx, y, spacing) {
        var widths = [], total = 0, i;
        for (i = 0; i < text.length; i++) {
            var w = ctx.measureText(text[i]).width;
            widths.push(w);
            total += w;
        }
        total += spacing * (text.length - 1);
        var x = cx - total / 2;
        var prevAlign = ctx.textAlign;
        ctx.textAlign = 'left';
        for (i = 0; i < text.length; i++) {
            ctx.fillText(text[i], x, y);
            x += widths[i] + spacing;
        }
        ctx.textAlign = prevAlign;
    }

    // Fit `text` within maxWidth by shrinking from startSize down to minSize.
    function fitFont(ctx, text, family, maxWidth, startSize, minSize, style, spacing) {
        var size = startSize;
        style = style || '600';
        spacing = spacing || 0;
        do {
            ctx.font = style + ' ' + size + 'px ' + family;
            var w = ctx.measureText(text).width + spacing * (text.length - 1);
            if (w <= maxWidth) return size;
            size -= 4;
        } while (size > minSize);
        return size;
    }

    function loadImage(src) {
        return new Promise(function (resolve) {
            if (!src) { resolve(null); return; }
            var img = new Image();
            img.onload = function () { resolve(img); };
            img.onerror = function () { resolve(null); };
            img.src = src;
        });
    }

    function makeQrImage(text, callback) {
        var qr = qrcode(0, 'M');
        qr.addData(text);
        qr.make();
        var img = new Image();
        img.onload = function () { callback(img); };
        img.src = qr.createDataURL(16, 0); // 16px per module, no quiet zone (we add our own)
    }

    function drawCorner(ctx, x, y, dx, dy, size, color) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + dx * size, y);
        ctx.lineTo(x, y);
        ctx.lineTo(x, y + dy * size);
        ctx.stroke();
        // small diamond at the corner
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x, y - 12); ctx.lineTo(x + 12, y); ctx.lineTo(x, y + 12); ctx.lineTo(x - 12, y);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function renderCertificate(fullName, certId, verifyUrl, logoImg, sigImg) {
        var ctx = canvas.getContext('2d');
        canvas.width = W;
        canvas.height = H;

        var ink = '#16233d';
        var inkSoft = '#4a556f';
        var brass = '#a97c2f';
        var ivory = '#fbf7ec';

        // Paper background with soft vignette
        ctx.fillStyle = ivory;
        ctx.fillRect(0, 0, W, H);
        var vg = ctx.createRadialGradient(W / 2, H / 2, H / 3, W / 2, H / 2, W * 0.75);
        vg.addColorStop(0, 'rgba(0,0,0,0)');
        vg.addColorStop(1, 'rgba(120,95,45,0.10)');
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, W, H);

        // Borders: outer brass rule, inner ink hairline
        ctx.strokeStyle = brass; ctx.lineWidth = 10;
        ctx.strokeRect(46, 46, W - 92, H - 92);
        ctx.strokeStyle = ink; ctx.lineWidth = 2;
        ctx.strokeRect(72, 72, W - 144, H - 144);

        // Corner ornaments
        drawCorner(ctx, 46, 46, 1, 1, 90, brass);
        drawCorner(ctx, W - 46, 46, -1, 1, 90, brass);
        drawCorner(ctx, 46, H - 46, 1, -1, 90, brass);
        drawCorner(ctx, W - 46, H - 46, -1, -1, 90, brass);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';

        // Host logo at the top; shifts the layout down when present
        var oy = 0;
        if (logoImg) {
            var logoH = 150;
            var logoW = logoH * (logoImg.width / logoImg.height);
            ctx.drawImage(logoImg, W / 2 - logoW / 2, 100, logoW, logoH);
            oy = 105;
        }

        // Organizer overline
        ctx.fillStyle = inkSoft;
        ctx.font = '700 34px Manrope, sans-serif';
        drawSpacedText(ctx, (CFG.organizer || '').toUpperCase(), W / 2, 190 + oy, 10);

        // Title
        ctx.fillStyle = ink;
        var titleText = (CFG.certificate_title || 'CERTIFICATE').toUpperCase();
        fitFont(ctx, titleText, '"Cormorant Garamond", Georgia, serif', W - 340, 108, 54, '700', 12);
        drawSpacedText(ctx, titleText, W / 2, 320 + oy, 12);

        // Ornament divider: line - diamond - line
        var divY = 380 + oy;
        ctx.strokeStyle = brass; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(W / 2 - 260, divY); ctx.lineTo(W / 2 - 24, divY);
        ctx.moveTo(W / 2 + 24, divY); ctx.lineTo(W / 2 + 260, divY);
        ctx.stroke();
        ctx.fillStyle = brass;
        ctx.beginPath();
        ctx.moveTo(W / 2, divY - 14); ctx.lineTo(W / 2 + 14, divY); ctx.lineTo(W / 2, divY + 14); ctx.lineTo(W / 2 - 14, divY);
        ctx.closePath(); ctx.fill();

        // "This is proudly presented to"
        ctx.fillStyle = inkSoft;
        ctx.font = 'italic 500 52px "Cormorant Garamond", Georgia, serif';
        ctx.fillText('This is proudly presented to', W / 2, 500 + oy);

        // Recipient name — italic calligraphic style, distinct from the serif body
        ctx.fillStyle = ink;
        var nameSize = fitFont(ctx, fullName, '"Cormorant Garamond", Georgia, serif', W - 480, 150, 56, 'italic 700');
        ctx.fillText(fullName, W / 2, 660 + oy);
        var nameWidth = ctx.measureText(fullName).width;
        ctx.strokeStyle = brass; ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(W / 2 - nameWidth / 2, 690 + oy + Math.max(0, (150 - nameSize) * 0.2));
        ctx.lineTo(W / 2 + nameWidth / 2, 690 + oy + Math.max(0, (150 - nameSize) * 0.2));
        ctx.stroke();

        // Participation text (two lines)
        ctx.fillStyle = inkSoft;
        ctx.font = '500 46px "Cormorant Garamond", Georgia, serif';
        ctx.fillText('in recognition of participation in', W / 2, 790 + oy);
        ctx.fillStyle = ink;
        ctx.font = '600 58px "Cormorant Garamond", Georgia, serif';
        fitFont(ctx, CFG.conference_name || '', '"Cormorant Garamond", Georgia, serif', W - 380, 58, 34, '600');
        ctx.fillText(CFG.conference_name || '', W / 2, 872 + oy);
        ctx.fillStyle = inkSoft;
        ctx.font = '500 46px "Cormorant Garamond", Georgia, serif';
        ctx.fillText('held on ' + (CFG.conference_date || '') + ' \u00B7 ' + (CFG.conference_city || ''), W / 2, 940 + oy);

        // Footer left: date block
        ctx.textAlign = 'left';
        ctx.fillStyle = ink;
        ctx.font = '600 38px Manrope, sans-serif';
        ctx.fillText(CFG.conference_date || '', 180, 1210);
        ctx.strokeStyle = ink; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(180, 1240); ctx.lineTo(640, 1240); ctx.stroke();
        ctx.fillStyle = inkSoft;
        ctx.font = '600 32px Manrope, sans-serif';
        ctx.fillText('DATE', 180, 1286);

        // Footer middle: convener signature block. With no signature image
        // configured, the space above the line stays blank for wet ink.
        if (sigImg) {
            var sigW = 300;
            var sigH = sigW * (sigImg.height / sigImg.width);
            ctx.drawImage(sigImg, 990 - sigW / 2, 1222 - sigH, sigW, sigH);
        }
        ctx.strokeStyle = ink; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(760, 1240); ctx.lineTo(1220, 1240); ctx.stroke();
        ctx.fillStyle = ink;
        ctx.font = '600 38px Manrope, sans-serif';
        ctx.fillText(CFG.convener_name || '', 760, 1286);
        ctx.fillStyle = inkSoft;
        ctx.font = '600 30px Manrope, sans-serif';
        ctx.fillText((CFG.convener_title || '').toUpperCase(), 760, 1326);

        // Footer right: QR + verify caption + cert ID
        makeQrImage(verifyUrl, function (qrImg) {
            var qrSize = 240;
            var pad = 14;
            var plate = qrSize + pad * 2;
            var qrX = W - 180 - plate;
            var qrY = 940;

            // QR backing plate
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = brass; ctx.lineWidth = 2;
            roundRect(ctx, qrX, qrY, plate, plate, 16);
            ctx.fill(); ctx.stroke();
            ctx.drawImage(qrImg, qrX + pad, qrY + pad, qrSize, qrSize);

            ctx.textAlign = 'center';
            ctx.fillStyle = inkSoft;
            ctx.font = '600 28px Manrope, sans-serif';
            ctx.fillText('SCAN TO VERIFY', qrX + plate / 2, qrY + plate + 42);
            ctx.font = '500 24px Manrope, sans-serif';
            ctx.fillText('ID: ' + certId, qrX + plate / 2, qrY + plate + 80);

            finishDownload(fullName);
        });

        return ctx;
    }

    function roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    var pendingName = '';

    function finishDownload(fullName) {
        canvas.toBlob(function (blob) {
            if (!blob) return;
            var url = URL.createObjectURL(blob);
            downloadBtn.href = url;
            downloadBtn.setAttribute('download',
                'certificate-' + fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.png');
        }, 'image/png');
    }

    function showCertificate(data) {
        var fullName = (data.first_name + ' ' + data.last_name).trim();
        pendingName = fullName;
        certGreeting.textContent = 'Congratulations, ' + data.first_name + '! Save your certificate below.';
        certIdEl.textContent = data.cert_id;
        certSection.hidden = false;

        Promise.all([
            loadFonts(),
            loadImage(CFG.logo_path),
            loadImage(CFG.signature_path)
        ]).then(function (loaded) {
            renderCertificate(fullName, data.cert_id, data.verify_url, loaded[1], loaded[2]);
            certSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    }
})();
