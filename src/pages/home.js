/* ==========================================================================
   Phishermen — Home / Check a Message Screen
   Matches Section 4.2, 5.1–5.5, 13.4.
   Hero illustration appears ONLY here — NEVER in the top header.
   ========================================================================== */
(function (root) {
  'use strict';

  var NS = root.Phishermen = root.Phishermen || {};

  var SAMPLE_PRESETS = [
    {
      label: 'Fee scam SMS',
      category: 'fee_payment',
      channel: 'sms',
      url: 'https://campus-fees-verify.xyz/pay',
      text: 'URGENT FINAL NOTICE: Your semester tuition fee is pending. Pay Rs. 4,500 within 2 hours to avoid exam hall ticket suspension via UPI campusfees.verify@oksbi. Share OTP 482910 to confirm.'
    },
    {
      label: 'Internship lure',
      category: 'internship',
      channel: 'messaging_app',
      url: 'https://internshala-verify-pay.online/apply',
      text: 'Congratulations! Selected for guaranteed work from home internship (Rs. 25,000/month, no interview). Pay refundable registration fee Rs. 799 today and DM me on Telegram for onboarding.'
    },
    {
      label: 'Official event email',
      category: 'other',
      channel: 'email',
      url: 'https://campus.edu.in/events/annual-fest',
      text: 'Reminder: Annual cultural fest volunteer registrations close this Friday. View the schedule on the official portal and bring your student ID.'
    }
  ];

  // Track draft idempotency key so retries don't create duplicate reports
  var draftIdempotencyKey = 'idem_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);

  function renderHome(container, app) {
    var state = NS.store.getState();
    var user = NS.store.getCurrentUser();
    var esc = NS.ui.esc;

    var recentAlerts = state.alerts.slice(0, 3);
    var myReports = user
      ? state.reports.filter(function (r) { return r.user_id === user.id; }).slice(0, 2)
      : [];

    var categoryOptions = NS.store.CATEGORIES.map(function (c) {
      return '<option value="' + esc(c.id) + '">' + esc(c.label) + '</option>';
    }).join('');

    var channelOptions = NS.store.CHANNELS.map(function (c) {
      return '<option value="' + esc(c.id) + '">' + esc(c.label) + '</option>';
    }).join('');

    var presetChips = SAMPLE_PRESETS.map(function (p, idx) {
      return '<button type="button" class="chip-btn" data-preset="' + idx + '">Try: ' + esc(p.label) + '</button>';
    }).join('');

    var alertsHtml = recentAlerts.map(function (a) {
      return (
        '<button type="button" class="list-card" data-open-alert="' + esc(a.id) + '">' +
          '<div class="list-card-meta">' +
            '<div class="row-gap">' + NS.ui.riskBadge(a.severity) + NS.ui.correctionBadge(a.correction_state) + '</div>' +
            '<span>' + esc(NS.ui.relativeTime(a.published_at)) + '</span>' +
          '</div>' +
          '<div class="list-card-title">' + esc(a.headline) + '</div>' +
          '<div class="xs muted">' + esc(NS.store.categoryLabel(a.category)) + ' · Verified by campus reviewers</div>' +
        '</button>'
      );
    }).join('');

    var recentReportHtml = '';
    if (user && myReports.length) {
      recentReportHtml =
        '<section class="card">' +
          '<div class="card-header">' +
            '<div><h2 class="card-title">Your Recent Reports</h2><p class="card-subtitle">Quick summary of your latest submissions</p></div>' +
            '<button type="button" class="btn-link" data-nav="reports">View all ' + NS.icon('chevronRight', 15) + '</button>' +
          '</div>' +
          '<div class="list-stack">' +
            myReports.map(function (r) {
              return (
                '<button type="button" class="list-card" data-open-report="' + esc(r.id) + '">' +
                  '<div class="list-card-meta">' +
                    '<span class="tracking-code">' + esc(r.tracking_code) + '</span>' +
                    '<div class="row-gap">' + NS.ui.statusBadge(r.status) + NS.ui.riskBadge(r.risk_band) + '</div>' +
                  '</div>' +
                  '<div class="list-card-title">' + esc(r.title) + '</div>' +
                  '<div class="xs muted">' + esc(NS.ui.formatDate(r.created_at, false)) + ' · Verdict: ' + esc(NS.store.verdictLabel(r.verdict)) + '</div>' +
                '</button>'
              );
            }).join('') +
          '</div>' +
        '</section>';
    }

    container.innerHTML =
      '<div class="page-inner">' +
        '<section class="hero-section" aria-label="Phishermen overview">' +
          '<div class="hero-copy">' +
            '<span class="hero-tagline">' + NS.icon('shieldCheck', 14) + ' Catch the phish. Protect the community.</span>' +
            '<h1 class="hero-heading">Check a message</h1>' +
            '<p class="hero-desc">Paste a suspicious message or web link to get an instant plain-language risk breakdown. No inbox scanning or app connections required.</p>' +
          '</div>' +
          '<div class="hero-art">' +
            '<img src="assets/hero-illustration.jpg" alt="Minimalist illustration of a fisherman catching a glowing phishing envelope emerging from a laptop over dark teal waves">' +
          '</div>' +
        '</section>' +

        '<section class="card card-accent" aria-labelledby="check-form-title">' +
          '<div class="card-header">' +
            '<div>' +
              '<h2 id="check-form-title" class="card-title">Message &amp; URL Checker</h2>' +
              '<p class="card-subtitle">Automated check runs locally — sensitive secrets are masked before storage</p>' +
            '</div>' +
          '</div>' +

          '<div class="notice notice-info" style="margin-bottom: var(--space-4)">' +
            NS.icon('eyeOff', 18) +
            '<div><strong>Do not submit secrets.</strong> Never paste OTPs, passwords, PINs, card numbers, Aadhaar, or PAN values. If pasted accidentally, Phishermen detects and masks them automatically before saving.</div>' +
          '</div>' +

          '<div class="field" style="margin-bottom: var(--space-4)">' +
            '<span class="xs muted" style="font-weight:600">Try a realistic example:</span>' +
            '<div class="chip-row">' + presetChips + '</div>' +
          '</div>' +

          '<form id="check-form" class="form-stack" novalidate>' +
            '<div id="form-general-error" class="notice notice-danger" hidden></div>' +

            '<div class="field">' +
              '<label for="message_text">Suspicious message text <span class="field-hint" id="char-count">0 / 5000</span></label>' +
              '<textarea id="message_text" name="message_text" class="textarea" maxlength="5000" placeholder="Paste the SMS, email, or chat message text here..."></textarea>' +
              '<div id="err-messageText" class="field-error" hidden></div>' +
            '</div>' +

            '<div id="sensitive-warning" class="notice notice-warning" hidden>' +
              NS.icon('alertTriangle', 18) +
              '<div style="flex:1">' +
                '<strong>Possible sensitive information detected:</strong> <span id="sensitive-list"></span>.' +
                '<div style="margin-top:8px">' +
                  '<button type="button" id="btn-mask-now" class="btn btn-secondary btn-sm">' + NS.icon('eyeOff', 15) + '<span>Mask sensitive info now</span></button>' +
                '</div>' +
              '</div>' +
            '</div>' +

            '<div class="field">' +
              '<label for="url_input">Suspicious URL <span class="field-hint">Optional · HTTP/HTTPS only · never clicked or fetched</span></label>' +
              '<input id="url_input" name="url" type="text" inputmode="url" autocomplete="off" class="input" maxlength="2048" placeholder="https://example.com/verify">' +
              '<div id="err-url" class="field-error" hidden></div>' +
            '</div>' +

            '<div class="form-grid-2">' +
              '<div class="field">' +
                '<label for="category">Category</label>' +
                '<select id="category" name="category" class="select">' + categoryOptions + '</select>' +
              '</div>' +
              '<div class="field">' +
                '<label for="source_channel">Where did you receive it? <span class="field-hint">Metadata only</span></label>' +
                '<select id="source_channel" name="source_channel" class="select">' + channelOptions + '</select>' +
              '</div>' +
            '</div>' +

            '<div class="form-grid-2">' +
              '<div class="field">' +
                '<label for="received_at">When received <span class="field-hint">Optional</span></label>' +
                '<input id="received_at" name="received_at" type="datetime-local" class="input">' +
                '<div id="err-receivedAt" class="field-error" hidden></div>' +
              '</div>' +
              '<div class="field">' +
                '<label for="contact_email">Follow-up email <span class="field-hint">Optional · isolated, never public</span></label>' +
                '<input id="contact_email" name="contact_email" type="email" class="input" placeholder="you@campus.edu.in">' +
                '<div id="err-contactEmail" class="field-error" hidden></div>' +
              '</div>' +
            '</div>' +

            '<label class="checkbox-row urgent" for="loss_flag">' +
              '<input id="loss_flag" name="loss_flag" type="checkbox">' +
              '<span>' +
                '<span class="checkbox-label-main">I already paid money or shared sensitive details</span>' +
                '<span class="checkbox-label-sub">Immediately surfaces calm, step-by-step recovery guidance and flags priority review.</span>' +
              '</span>' +
            '</label>' +

            '<label class="checkbox-row" for="consent">' +
              '<input id="consent" name="consent" type="checkbox" checked>' +
              '<span>' +
                '<span class="checkbox-label-main">I understand the privacy notice</span>' +
                '<span class="checkbox-label-sub">Submitted text is redacted before storage. Contact emails remain isolated and are never published. Private reports are not automatically made public.</span>' +
              '</span>' +
            '</label>' +
            '<div id="err-consent" class="field-error" hidden></div>' +

            '<button type="submit" id="btn-submit-check" class="btn btn-primary btn-full">' +
              NS.icon('shieldCheck', 19) +
              '<span>Check Message</span>' +
            '</button>' +
          '</form>' +
        '</section>' +

        recentReportHtml +

        '<section class="card">' +
          '<div class="card-header">' +
            '<div>' +
              '<h2 class="card-title">Recent Campus Alerts</h2>' +
              '<p class="card-subtitle">Only reviewer-approved warnings appear here</p>' +
            '</div>' +
            '<button type="button" class="btn-link" data-nav="alerts">View all ' + NS.icon('chevronRight', 15) + '</button>' +
          '</div>' +
          '<div class="list-stack">' + alertsHtml + '</div>' +
        '</section>' +

        '<section class="card card-danger">' +
          '<div class="row-between">' +
            '<div>' +
              '<h2 class="card-title">Already clicked, paid, or shared an OTP?</h2>' +
              '<p class="card-subtitle mt-2">Open calm recovery steps, campus IT contacts, and official reporting routes in one tap.</p>' +
            '</div>' +
            '<button type="button" class="btn btn-danger" data-nav="help">' + NS.icon('lifeBuoy', 17) + '<span>Open Urgent Help</span></button>' +
          '</div>' +
        '</section>' +

        '<div class="sample-banner">' +
          '<span>' + NS.icon('info', 13) + ' Running locally with seeded sample data for demonstration — not live institutional threat metrics.</span>' +
        '</div>' +
      '</div>';

    // Bind form & interactive controls
    var form = container.querySelector('#check-form');
    var msgEl = container.querySelector('#message_text');
    var urlEl = container.querySelector('#url_input');
    var catEl = container.querySelector('#category');
    var chEl = container.querySelector('#source_channel');
    var recEl = container.querySelector('#received_at');
    var contactEl = container.querySelector('#contact_email');
    var lossEl = container.querySelector('#loss_flag');
    var consentEl = container.querySelector('#consent');
    var charCount = container.querySelector('#char-count');
    var sensBox = container.querySelector('#sensitive-warning');
    var sensList = container.querySelector('#sensitive-list');
    var submitBtn = container.querySelector('#btn-submit-check');

    function updateLiveChecks() {
      var val = msgEl.value || '';
      charCount.textContent = val.length + ' / 5000';
      var found = NS.redact.detectSensitive(val);
      if (found.length) {
        sensList.textContent = found.map(function (f) { return f.label + ' (' + f.count + ')'; }).join(', ');
        sensBox.hidden = false;
      } else {
        sensBox.hidden = true;
      }
    }

    msgEl.addEventListener('input', updateLiveChecks);

    container.querySelector('#btn-mask-now').addEventListener('click', function () {
      var res = NS.redact.redactSensitive(msgEl.value);
      msgEl.value = res.redactedText;
      updateLiveChecks();
      NS.ui.toast('Masked ' + res.removed.map(function (r) { return r.label; }).join(', '));
    });

    // Presets
    container.querySelectorAll('[data-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var preset = SAMPLE_PRESETS[Number(btn.getAttribute('data-preset'))];
        if (!preset) return;
        msgEl.value = preset.text;
        urlEl.value = preset.url;
        catEl.value = preset.category;
        chEl.value = preset.channel;
        consentEl.checked = true;
        clearErrors();
        updateLiveChecks();
        NS.ui.toast('Loaded example: ' + preset.label);
      });
    });

    function clearErrors() {
      var gen = container.querySelector('#form-general-error');
      gen.hidden = true;
      gen.textContent = '';
      ['messageText', 'url', 'receivedAt', 'contactEmail', 'consent'].forEach(function (k) {
        var el = container.querySelector('#err-' + k);
        if (el) { el.hidden = true; el.textContent = ''; }
      });
      [msgEl, urlEl, recEl, contactEl].forEach(function (el) { el.classList.remove('invalid'); });
    }

    function showErrors(errors) {
      if (errors.general) {
        var gen = container.querySelector('#form-general-error');
        gen.innerHTML = NS.icon('alertOctagon', 18) + '<span>' + esc(errors.general) + '</span>';
        gen.hidden = false;
      }
      var map = {
        messageText: msgEl,
        url: urlEl,
        receivedAt: recEl,
        contactEmail: contactEl
      };
      Object.keys(errors).forEach(function (k) {
        if (k === 'general') return;
        var errEl = container.querySelector('#err-' + k);
        if (errEl) {
          errEl.textContent = errors[k];
          errEl.hidden = false;
        }
        if (map[k]) map[k].classList.add('invalid');
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearErrors();

      var payload = {
        messageText: msgEl.value,
        url: urlEl.value,
        category: catEl.value,
        sourceChannel: chEl.value,
        receivedAt: recEl.value || '',
        lossFlag: lossEl.checked,
        contactEmail: contactEl.value,
        consent: consentEl.checked
      };

      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Analyzing safely...</span>';

      setTimeout(function () {
        var res = NS.store.submitReport(payload, draftIdempotencyKey);
        submitBtn.disabled = false;
        submitBtn.innerHTML = NS.icon('shieldCheck', 19) + '<span>Check Message</span>';

        if (!res.ok) {
          showErrors(res.errors || { general: 'Could not submit. Please review the form.' });
          return;
        }
        // Rotate idempotency key for next distinct submission
        draftIdempotencyKey = 'idem_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
        NS.ui.toast(res.duplicate ? 'Loaded existing report (retry prevented duplicate)' : 'Report analyzed — tracking code ' + res.report.tracking_code);
        app.navigate('result', { reportId: res.report.id });
      }, 280);
    });

    // Navigation shortcuts
    container.querySelectorAll('[data-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () { app.navigate(btn.getAttribute('data-nav')); });
    });
    container.querySelectorAll('[data-open-alert]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        app.navigate('alerts', { alertId: btn.getAttribute('data-open-alert') });
      });
    });
    container.querySelectorAll('[data-open-report]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        app.navigate('result', { reportId: btn.getAttribute('data-open-report') });
      });
    });
  }

  NS.pages = NS.pages || {};
  NS.pages.home = renderHome;
})(window);
