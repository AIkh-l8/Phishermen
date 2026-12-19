/* ==========================================================================
   Phishermen — Settings Screen
   Matches Section 4.7, 10.1–10.5, 13.7, 16.3.
   STRICT RULE: Email is the ONLY external account connection.
   NO social apps, messaging bots, extensions, or other integrations!
   ========================================================================== */
(function (root) {
  'use strict';

  var NS = root.Phishermen = root.Phishermen || {};

  function openManageEmailModal(user, rerender) {
    var esc = NS.ui.esc;
    var body =
      '<div class="form-stack">' +
        '<div class="notice notice-info">' +
          NS.icon('lock', 18) +
          '<div><strong>Strict privacy boundary:</strong> Connecting your email does <em>not</em> authorize inbox scanning, reading message bodies, monitoring incoming mail, or automatically importing messages.</div>' +
        '</div>' +
        '<div class="field">' +
          '<label for="modal-new-email">Update connected email address</label>' +
          '<input id="modal-new-email" type="email" class="input" value="' + esc(user.email || '') + '" placeholder="you@campus.edu.in">' +
          '<div id="modal-email-err" class="field-error" hidden></div>' +
        '</div>' +
        '<div class="row-gap">' +
          '<button type="button" class="btn btn-primary btn-sm" id="btn-save-email">Save &amp; Verify</button>' +
          (!user.email_connected
            ? '<button type="button" class="btn btn-secondary btn-sm" id="btn-reconnect-email">Reconnect Current</button>'
            : '<button type="button" class="btn btn-danger btn-sm" id="btn-disconnect-email">Disconnect Email</button>') +
        '</div>' +
      '</div>';

    NS.ui.openModal({
      title: 'Manage Email Connection',
      bodyHtml: body,
      onMount: function (dialog, close) {
        var input = dialog.querySelector('#modal-new-email');
        var err = dialog.querySelector('#modal-email-err');

        dialog.querySelector('#btn-save-email').addEventListener('click', function () {
          err.hidden = true;
          var res = NS.store.updateEmailConnection('update', input.value);
          if (!res.ok) {
            err.textContent = res.error;
            err.hidden = false;
            return;
          }
          close();
          NS.ui.toast('Email connection updated and verified');
          rerender();
        });

        var reconnectBtn = dialog.querySelector('#btn-reconnect-email');
        if (reconnectBtn) {
          reconnectBtn.addEventListener('click', function () {
            NS.store.updateEmailConnection('reconnect');
            close();
            NS.ui.toast('Email connection reconnected');
            rerender();
          });
        }

        var disconnectBtn = dialog.querySelector('#btn-disconnect-email');
        if (disconnectBtn) {
          disconnectBtn.addEventListener('click', function () {
            NS.ui.openModal({
              title: 'Disconnect email account?',
              bodyHtml:
                '<p class="small secondary">You will stop receiving optional email report updates and alert notifications. Your existing reports remain accessible on this device.</p>' +
                '<div class="row-gap mt-3">' +
                  '<button type="button" class="btn btn-danger btn-sm" id="confirm-disc">Confirm Disconnect</button>' +
                  '<button type="button" class="btn btn-ghost btn-sm" id="cancel-disc">Cancel</button>' +
                '</div>',
              onMount: function (d2, close2) {
                d2.querySelector('#confirm-disc').addEventListener('click', function () {
                  NS.store.updateEmailConnection('disconnect');
                  close2();
                  NS.ui.toast('Email account disconnected');
                  rerender();
                });
                d2.querySelector('#cancel-disc').addEventListener('click', close2);
              }
            });
          });
        }
      }
    });
  }

  function renderSettings(container, app) {
    var state = NS.store.getState();
    var user = NS.store.getCurrentUser();
    var prefs = NS.store.getEmailPreferences();
    var esc = NS.ui.esc;
    var activeRole = state.session.activeRole;

    function rerender() { renderSettings(container, app); }

    var profileCardHtml = '';
    if (user) {
      var initials = (user.display_name || user.email || 'U').split(/\s+/).map(function (p) { return p[0]; }).join('').slice(0, 2).toUpperCase();
      profileCardHtml =
        '<section class="card">' +
          '<div class="row-between">' +
            '<div class="row-gap" style="gap: var(--space-3)">' +
              '<div class="avatar-circle" style="width:48px; height:48px; font-size:1rem">' + esc(initials) + '</div>' +
              '<div>' +
                '<div style="font-size:1.1rem; font-weight:700">' + esc(user.display_name) + '</div>' +
                '<div class="small muted">' + esc(user.email) + '</div>' +
                '<div class="row-gap mt-2">' +
                  '<span class="badge badge-accent">' + NS.icon('user', 12) + '<span>' + esc(user.role === 'reviewer' ? 'Campus Reviewer' : 'Registered Student') + '</span></span>' +
                  '<span class="xs mono muted">Handle: ' + esc(user.handle) + '</span>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>';
    } else {
      profileCardHtml =
        '<section class="card card-accent">' +
          '<h2 class="card-title">Sign in with Email</h2>' +
          '<p class="small secondary mt-2">Track your reports across visits and receive optional email updates. No third-party app logins required.</p>' +
          '<form id="signin-form" class="form-stack mt-3">' +
            '<div class="form-grid-2">' +
              '<div class="field"><label for="si-name">Display name</label><input id="si-name" class="input" placeholder="Aarav Menon"></div>' +
              '<div class="field"><label for="si-email">Email address</label><input id="si-email" type="email" class="input" placeholder="you@campus.edu.in" required></div>' +
            '</div>' +
            '<button type="submit" class="btn btn-primary btn-sm" style="width:fit-content">' + NS.icon('mail', 16) + '<span>Sign in &amp; Verify Email</span></button>' +
          '</form>' +
        '</section>';
    }

    var emailConnCard = '';
    if (user) {
      emailConnCard =
        '<section class="card">' +
          '<div class="card-header">' +
            '<div>' +
              '<h2 class="card-title">Email Connection</h2>' +
              '<p class="card-subtitle">The only external account connection in Phishermen</p>' +
            '</div>' +
            (user.email_connected
              ? '<span class="badge badge-success">' + NS.icon('checkCircle', 12) + '<span>Connected</span></span>'
              : '<span class="badge badge-warning">' + NS.icon('alertTriangle', 12) + '<span>Disconnected</span></span>') +
          '</div>' +

          '<div class="card-raised row-between" style="margin-bottom: var(--space-3)">' +
            '<div class="row-gap">' +
              NS.icon('mail', 19) +
              '<div>' +
                '<div class="small" style="font-weight:700">' + esc(user.email) + '</div>' +
                '<div class="xs muted">' + (user.email_connected ? 'Verified account for report updates &amp; alerts' : 'Disconnected — reconnect to resume email notifications') + '</div>' +
              '</div>' +
            '</div>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="btn-manage-email">Manage connection</button>' +
          '</div>' +

          '<div class="notice notice-info">' +
            NS.icon('lock', 18) +
            '<div><strong>Email privacy boundary:</strong> Connecting an email address does <strong>not</strong> grant mailbox-reading or inbox-scanning access. Phishermen never monitors incoming mail or imports messages automatically — you submit content manually.</div>' +
          '</div>' +
        '</section>' +

        '<section class="card">' +
          '<div class="card-header">' +
            '<div>' +
              '<h2 class="card-title">Email Notification Preferences</h2>' +
              '<p class="card-subtitle">Optional updates — toggle each independently</p>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<div class="toggle-row">' +
              '<div><div class="small" style="font-weight:600">Report status updates</div><div class="xs muted">When a reviewer updates or resolves a report you submitted</div></div>' +
              '<label class="switch"><input type="checkbox" data-pref="report_status_updates"' + (prefs.report_status_updates ? ' checked' : '') + '><span class="slider"></span></label>' +
            '</div>' +
            '<div class="toggle-row">' +
              '<div><div class="small" style="font-weight:600">Critical campus scam alerts</div><div class="xs muted">When a newly verified critical warning is published</div></div>' +
              '<label class="switch"><input type="checkbox" data-pref="critical_alerts"' + (prefs.critical_alerts ? ' checked' : '') + '><span class="slider"></span></label>' +
            '</div>' +
            '<div class="toggle-row">' +
              '<div><div class="small" style="font-weight:600">Alert corrections &amp; withdrawals</div><div class="xs muted">When a warning you received is updated or withdrawn</div></div>' +
              '<label class="switch"><input type="checkbox" data-pref="alert_corrections"' + (prefs.alert_corrections ? ' checked' : '') + '><span class="slider"></span></label>' +
            '</div>' +
            '<div class="toggle-row">' +
              '<div><div class="small" style="font-weight:600">Quiet hours (10 PM – 7 AM)</div><div class="xs muted">Defer non-critical email notifications overnight</div></div>' +
              '<label class="switch"><input type="checkbox" data-pref="quiet_hours"' + (prefs.quiet_hours ? ' checked' : '') + '><span class="slider"></span></label>' +
            '</div>' +
          '</div>' +
        '</section>';
    }

    container.innerHTML =
      '<div class="page-inner">' +
        '<div>' +
          '<h1 style="font-size: var(--text-xl); font-weight: 800">Settings</h1>' +
          '<p class="small secondary mt-2">Account, email connection, notifications, and privacy controls.</p>' +
        '</div>' +

        profileCardHtml +
        emailConnCard +

        '<section class="card">' +
          '<div class="card-header"><h2 class="card-title">Privacy &amp; Data Use</h2></div>' +
          '<ul class="action-list">' +
            '<li><strong>What we store:</strong> Redacted message text, normalized indicators (URLs/domains/UPI/phones), category, source channel metadata, automated rule hits, and audit trail.</li>' +
            '<li><strong>What we redact:</strong> OTPs, passwords, PINs, CVVs, card numbers, Aadhaar, and PAN values are masked before storage.</li>' +
            '<li><strong>Reporter privacy:</strong> Reviewers see pseudonymous handles by default. Follow-up emails are stored separately and never published.</li>' +
            '<li><strong>What we never access:</strong> No inbox scanning, no messaging-app reading, no browser extensions, no call/SMS screening, and no passive monitoring.</li>' +
          '</ul>' +
        '</section>' +

        '<section class="card">' +
          '<div class="card-header">' +
            '<div>' +
              '<h2 class="card-title">Local Demo Role Preview</h2>' +
              '<p class="card-subtitle">Preview Guest, Student, or role-protected Reviewer workspace in this local build</p>' +
            '</div>' +
          '</div>' +
          '<div class="chip-row">' +
            '<button type="button" class="chip-btn' + (activeRole === 'guest' ? ' active' : '') + '" data-role="guest">Guest</button>' +
            '<button type="button" class="chip-btn' + (activeRole === 'student' ? ' active' : '') + '" data-role="student">Registered Student</button>' +
            '<button type="button" class="chip-btn' + (activeRole === 'reviewer' ? ' active' : '') + '" data-role="reviewer">Campus Reviewer</button>' +
          '</div>' +
          '<div class="row-gap mt-3">' +
            (activeRole === 'reviewer'
              ? '<button type="button" class="btn btn-primary btn-sm" data-nav="reviewer">' + NS.icon('shield', 15) + '<span>Open Reviewer Workspace</span></button>'
              : '') +
            '<button type="button" class="btn btn-ghost btn-sm" id="btn-reset-demo">Reset demo data</button>' +
          '</div>' +
        '</section>' +

        (user
          ? '<section class="card">' +
              '<div class="row-between">' +
                '<div><div class="small" style="font-weight:700">Sign out</div><div class="xs muted">End this session and clear active local session role</div></div>' +
                '<button type="button" class="btn btn-danger btn-sm" id="btn-sign-out">' + NS.icon('logOut', 15) + '<span>Sign out</span></button>' +
              '</div>' +
            '</section>'
          : '') +
      '</div>';

    var signInForm = container.querySelector('#signin-form');
    if (signInForm) {
      signInForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var res = NS.store.signInEmail(
          container.querySelector('#si-email').value,
          container.querySelector('#si-name').value
        );
        if (!res.ok) {
          NS.ui.toast(res.error);
          return;
        }
        NS.ui.toast('Signed in with verified email');
        rerender();
      });
    }

    var manageBtn = container.querySelector('#btn-manage-email');
    if (manageBtn && user) {
      manageBtn.addEventListener('click', function () {
        openManageEmailModal(user, rerender);
      });
    }

    container.querySelectorAll('[data-pref]').forEach(function (input) {
      input.addEventListener('change', function () {
        var patch = {};
        patch[input.getAttribute('data-pref')] = input.checked;
        NS.store.updateEmailPreferences(patch);
        NS.ui.toast('Notification preference updated');
      });
    });

    container.querySelectorAll('[data-role]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var role = btn.getAttribute('data-role');
        NS.store.setRole(role);
        NS.ui.toast('Switched preview role to ' + role);
        app.refreshChrome();
        rerender();
      });
    });

    var signOutBtn = container.querySelector('#btn-sign-out');
    if (signOutBtn) {
      signOutBtn.addEventListener('click', function () {
        NS.store.signOut();
        NS.ui.toast('Signed out');
        app.refreshChrome();
        rerender();
      });
    }

    container.querySelector('#btn-reset-demo').addEventListener('click', function () {
      NS.store.resetDemoData();
      NS.ui.toast('Demo dataset restored');
      app.refreshChrome();
      rerender();
    });

    container.querySelectorAll('[data-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () { app.navigate(btn.getAttribute('data-nav')); });
    });
  }

  NS.pages = NS.pages || {};
  NS.pages.settings = renderSettings;
})(window);
