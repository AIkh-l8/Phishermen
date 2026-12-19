/* ==========================================================================
   Phishermen — Help & Urgent Recovery Screen
   Matches Section 4.6, 11.4, 13.6. Calm, non-shaming recovery steps.
   Always reachable in <= 2 taps from every main screen.
   ========================================================================== */
(function (root) {
  'use strict';

  var NS = root.Phishermen = root.Phishermen || {};

  function renderHelp(container, app) {
    container.innerHTML =
      '<div class="page-inner">' +
        '<div>' +
          '<h1 style="font-size: var(--text-xl); font-weight: 800">Help &amp; Urgent Recovery</h1>' +
          '<p class="small secondary mt-2">If you clicked a suspicious link, shared personal details, or transferred money — take a breath and follow the calm steps below. Scams are designed to rush you; you are not to blame.</p>' +
        '</div>' +

        '<section class="card card-danger">' +
          '<div class="card-header">' +
            '<div class="row-gap">' + NS.icon('phone', 20) + '<h2 class="card-title" style="color:#ffd2d5">Official Immediate Contacts</h2></div>' +
          '</div>' +
          '<div class="form-grid-2">' +
            '<div class="card-raised">' +
              '<div class="xs muted" style="font-weight:700; text-transform:uppercase; letter-spacing:0.05em">National Cybercrime Helpline (India)</div>' +
              '<div style="font-size: 1.5rem; font-weight: 800; color: var(--accent); margin: 4px 0">1930</div>' +
              '<div class="xs secondary">Call immediately for unauthorized financial/UPI transactions. Official portal: <span class="mono">cybercrime.gov.in</span></div>' +
            '</div>' +
            '<div class="card-raised">' +
              '<div class="xs muted" style="font-weight:700; text-transform:uppercase; letter-spacing:0.05em">Campus IT &amp; Security Desk</div>' +
              '<div style="font-size: 1.05rem; font-weight: 700; color: var(--text-primary); margin: 4px 0">security@campus.edu.in</div>' +
              '<div class="xs secondary">Sample campus contact for password resets, account lockouts, and phishing escalation (Mon–Sat, 9 AM–6 PM).</div>' +
            '</div>' +
          '</div>' +
          '<div class="notice notice-warning mt-3">' +
            NS.icon('info', 17) +
            '<div>Reporting improves the chance of freezing stolen funds, though recovery cannot be guaranteed. Beware of anyone offering paid "guaranteed recovery" services — those are secondary scams.</div>' +
          '</div>' +
        '</section>' +

        '<section class="card">' +
          '<div class="card-header"><h2 class="card-title">I already paid money or shared UPI / card details</h2></div>' +
          '<ol class="step-list">' +
            '<li class="step-item"><span class="step-num">1</span><div class="small"><strong>Contact your bank or UPI app immediately</strong> to block your card, freeze the account, or raise a fraud dispute.</div></li>' +
            '<li class="step-item"><span class="step-num">2</span><div class="small"><strong>Report quickly on 1930 / cybercrime.gov.in</strong> with the transaction UTR/reference number, timestamp, amount, and recipient UPI handle or account.</div></li>' +
            '<li class="step-item"><span class="step-num">3</span><div class="small"><strong>Preserve evidence:</strong> Keep screenshots of chats, SMS notices, payment receipts, and sender numbers before deleting anything.</div></li>' +
            '<li class="step-item"><span class="step-num">4</span><div class="small"><strong>Do not send another "verification" or "refund" payment</strong> to unlock money — scammers frequently ask for a second transfer.</div></li>' +
          '</ol>' +
        '</section>' +

        '<section class="card">' +
          '<div class="card-header"><h2 class="card-title">I entered my password or shared an OTP</h2></div>' +
          '<ol class="step-list">' +
            '<li class="step-item"><span class="step-num">1</span><div class="small"><strong>Change the password right away</strong> on the affected account (and any other account where you reused the same password).</div></li>' +
            '<li class="step-item"><span class="step-num">2</span><div class="small"><strong>Turn on 2-step verification (2FA)</strong> and sign out of all unrecognized sessions/devices in your account security settings.</div></li>' +
            '<li class="step-item"><span class="step-num">3</span><div class="small"><strong>Alert Campus IT Security</strong> if it was your student email, LMS, or exam portal password so they can protect your account from sending spam.</div></li>' +
          '</ol>' +
        '</section>' +

        '<section class="card">' +
          '<div class="card-header"><h2 class="card-title">I clicked a link or installed an app</h2></div>' +
          '<ol class="step-list">' +
            '<li class="step-item"><span class="step-num">1</span><div class="small"><strong>Close the page immediately</strong> and avoid entering any information or granting browser/device permissions.</div></li>' +
            '<li class="step-item"><span class="step-num">2</span><div class="small"><strong>If you installed a remote-access or unknown APK app</strong> (e.g., AnyDesk, TeamViewer, or an emailed file), disconnect from Wi-Fi/mobile data, uninstall it, and run a built-in device security scan.</div></li>' +
            '<li class="step-item"><span class="step-num">3</span><div class="small"><strong>Submit the message or URL to Phishermen</strong> so reviewers can check whether other students received the same link.</div></li>' +
          '</ol>' +
          '<div class="row-gap mt-3">' +
            '<button type="button" class="btn btn-primary btn-sm" data-nav="home">' + NS.icon('shieldCheck', 15) + '<span>Report a Suspicious Message</span></button>' +
          '</div>' +
        '</section>' +

        '<section class="card">' +
          '<div class="card-header"><h2 class="card-title">False-positive appeal &amp; correction</h2></div>' +
          '<p class="small secondary">Automated checks can make mistakes, and public alerts are updated transparently when new evidence emerges. If you believe an official campus message or organization was flagged in error, contact <span class="mono">security@campus.edu.in</span> with the report tracking code so reviewers can verify and publish a correction if needed.</p>' +
        '</section>' +
      '</div>';

    container.querySelector('[data-nav]').addEventListener('click', function () { app.navigate('home'); });
  }

  NS.pages = NS.pages || {};
  NS.pages.help = renderHelp;
})(window);
