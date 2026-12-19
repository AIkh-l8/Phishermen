/* ==========================================================================
   Phishermen — Analysis Result Screen
   Matches Section 4.3, 5.3, 6.2, 6.4, 11.4, 13.5.
   ========================================================================== */
(function (root) {
  'use strict';

  var NS = root.Phishermen = root.Phishermen || {};

  function renderResult(container, app, params) {
    var state = NS.store.getState();
    var esc = NS.ui.esc;
    var report = state.reports.find(function (r) { return r.id === (params && params.reportId); }) || state.reports[0];

    if (!report) {
      container.innerHTML =
        '<div class="page-inner"><div class="card empty-state">' +
          NS.icon('info', 36) +
          '<h1 class="card-title">No analysis result yet</h1>' +
          '<p class="small">Paste a suspicious message or URL on the Home screen to check it.</p>' +
          '<button type="button" class="btn btn-primary" data-nav="home">Go to Check a Message</button>' +
        '</div></div>';
      container.querySelector('[data-nav]').addEventListener('click', function () { app.navigate('home'); });
      return;
    }

    var saved = NS.store.isReportSaved(report.id);
    var cluster = state.clusters.find(function (c) { return c.id === report.cluster_id; });

    // Urgent recovery panel (Section 4.3, 11.4, 13.5, 16.1)
    var urgentPanel = '';
    if (report.loss_flag) {
      urgentPanel =
        '<section class="card card-danger" role="alert">' +
          '<div class="card-header">' +
            '<div class="row-gap">' + NS.icon('lifeBuoy', 22) + '<h2 class="card-title" style="color:#ffd2d5">Urgent Recovery Steps</h2></div>' +
            '<span class="badge badge-critical">' + NS.icon('alertOctagon', 12) + ' Priority Help</span>' +
          '</div>' +
          '<p class="small" style="color:#ffe4e6; margin-bottom: var(--space-3)">You are not at fault — scammers deliberately create urgency. Take these calm steps right away. Note that reporting does not guarantee financial recovery, so acting promptly helps.</p>' +
          '<ol class="step-list">' +
            '<li class="step-item"><span class="step-num">1</span><div class="small"><strong>If you paid money:</strong> Immediately contact your bank/UPI app to freeze the account or raise a dispute, and call the national cybercrime helpline <strong>1930</strong> or visit <strong>cybercrime.gov.in</strong>.</div></li>' +
            '<li class="step-item"><span class="step-num">2</span><div class="small"><strong>If you shared a password or OTP:</strong> Change passwords immediately (starting with email and banking), revoke active sessions, and turn on 2-step verification.</div></li>' +
            '<li class="step-item"><span class="step-num">3</span><div class="small"><strong>Keep evidence safely:</strong> Save screenshots and transaction IDs, and do not pay any "recovery agent" asking for fees.</div></li>' +
          '</ol>' +
          '<div class="row-gap mt-3">' +
            '<button type="button" class="btn btn-danger btn-sm" data-nav="help">' + NS.icon('phone', 15) + '<span>View Full Help &amp; Contacts</span></button>' +
          '</div>' +
        '</section>';
    }

    // Rule hits ("Why it was flagged")
    var rulesHtml = '';
    if (report.rule_hits && report.rule_hits.length) {
      rulesHtml = '<div class="rule-list">' + report.rule_hits.map(function (hit) {
        return (
          '<div class="rule-item">' +
            '<div class="rule-item-top">' +
              '<span class="rule-item-title">' + esc(hit.title) + '</span>' +
              '<div class="row-gap">' +
                NS.ui.riskBadge(hit.severity === 'medium' ? 'caution' : hit.severity, hit.severity.toUpperCase()) +
                '<span class="xs mono muted">+' + esc(hit.score_contribution) + ' pts</span>' +
              '</div>' +
            '</div>' +
            '<p class="rule-item-explain">' + esc(hit.explanation) + '</p>' +
            '<span class="rule-item-code">Rule: ' + esc(hit.rule_code) + '</span>' +
          '</div>'
        );
      }).join('') + '</div>';
    } else {
      rulesHtml =
        '<div class="notice notice-success">' +
          NS.icon('shieldCheck', 18) +
          '<div>No deterministic phishing rules triggered. <strong>Reminder:</strong> Low risk does not prove a message is genuine — always verify unexpected requests via an official site or contact.</div>' +
        '</div>';
    }

    // Defanged indicators (NEVER clickable!)
    var indicatorChips = [];
    if (report.submitted_url_defanged) indicatorChips.push(report.submitted_url_defanged);
    ((report.indicators && report.indicators.urls) || []).forEach(function (u) {
      var d = NS.url.defangUrl(u);
      if (indicatorChips.indexOf(d) === -1) indicatorChips.push(d);
    });
    ((report.indicators && report.indicators.upis) || []).forEach(function (u) {
      indicatorChips.push('UPI: ' + u);
    });
    ((report.indicators && report.indicators.phones) || []).forEach(function (p) {
      indicatorChips.push('Phone: ' + p);
    });

    var indicatorsHtml = indicatorChips.length
      ? '<div class="list-stack">' + indicatorChips.map(NS.ui.defangedUrlChip).join('') + '</div>'
      : '<p class="small muted">No URLs, payment handles, or phone numbers extracted.</p>';

    var redactedBanner = '';
    if (report.redacted_items && report.redacted_items.length) {
      redactedBanner =
        '<div class="notice notice-warning" style="margin-bottom: var(--space-3)">' +
          NS.icon('eyeOff', 17) +
          '<div>Sensitive data was automatically masked before saving: <strong>' +
            esc(report.redacted_items.map(function (i) { return i.label; }).join(', ')) +
          '</strong>.</div>' +
        '</div>';
    }

    var clusterNote = '';
    if (cluster && cluster.report_count > 1) {
      clusterNote =
        '<div class="notice notice-info">' +
          NS.icon('layers', 17) +
          '<div>This report matches <strong>' + esc(cluster.report_count) + ' related report(s)</strong> grouped for reviewer triage (cluster <span class="mono">' + esc(cluster.id) + '</span>). Private report contents remain confidential.</div>' +
        '</div>';
    }

    var disclaimerClass = report.risk_band === 'low' ? 'notice-success' : 'notice-warning';

    container.innerHTML =
      '<div class="page-inner">' +
        '<div class="row-between">' +
          '<button type="button" class="btn-link" data-nav="home">' + NS.icon('arrowLeft', 16) + '<span>Back to Checker</span></button>' +
          '<div class="row-gap">' +
            '<span class="tracking-code">' + esc(report.tracking_code) + '</span>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-copy="' + esc(report.tracking_code) + '">' + NS.icon('copy', 14) + '<span>Copy code</span></button>' +
          '</div>' +
        '</div>' +

        urgentPanel +

        '<section class="card card-' + (report.risk_band === 'critical' ? 'danger' : (report.risk_band === 'low' ? 'success' : 'accent')) + '">' +
          '<div class="result-hero-grid">' +
            NS.ui.riskRingSvg(report.risk_score, report.risk_band) +
            '<div class="form-stack" style="gap: var(--space-3)">' +
              '<div class="row-gap">' +
                NS.ui.riskBadge(report.risk_band, report.band_label) +
                NS.ui.statusBadge(report.status) +
              '</div>' +
              '<h1 style="font-size: var(--text-xl); font-weight: 800">' + esc(report.plain_label) + '</h1>' +
              '<p class="small secondary">' + esc(NS.rules.getRiskBand(report.risk_score).description) + '</p>' +
              '<div class="row-gap">' +
                '<button type="button" class="btn btn-primary btn-sm" data-nav="reports" data-report-id="' + esc(report.id) + '">' + NS.icon('fileText', 15) + '<span>View Full Report</span></button>' +
                '<button type="button" class="btn btn-secondary btn-sm" id="btn-save-report">' +
                  NS.icon('bookmark', 15) + '<span>' + (saved ? 'Saved' : 'Save Report') + '</span>' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<hr class="divider" style="margin: var(--space-4) 0">' +

          '<div class="verdict-split">' +
            '<div class="verdict-box">' +
              '<span class="verdict-box-label">Automated Assessment</span>' +
              '<div class="row-gap">' + NS.ui.riskBadge(report.risk_band, report.band_label) + '<span class="xs mono muted">' + esc(report.risk_score) + '/100</span></div>' +
              '<span class="xs muted">Generated instantly by deterministic rules</span>' +
            '</div>' +
            '<div class="verdict-box">' +
              '<span class="verdict-box-label">Human Reviewer Verdict</span>' +
              '<div class="row-gap">' + NS.ui.verdictBadge(report.verdict) + '</div>' +
              '<span class="xs muted">' + (report.verdict === 'unreviewed' ? 'Pending manual review — never auto-confirmed' : esc(report.reviewer_note || 'Reviewed by campus team')) + '</span>' +
            '</div>' +
          '</div>' +
        '</section>' +

        '<div class="notice ' + disclaimerClass + '">' +
          NS.icon('info', 18) +
          '<div><strong>Important uncertainty notice:</strong> ' + esc(report.disclaimer) + '</div>' +
        '</div>' +

        clusterNote +

        '<section class="card">' +
          '<div class="card-header">' +
            '<div><h2 class="card-title">Why it was flagged</h2><p class="card-subtitle">' + esc((report.rule_hits || []).length) + ' triggered rule(s)</p></div>' +
          '</div>' +
          rulesHtml +
        '</section>' +

        '<section class="card">' +
          '<div class="card-header">' +
            '<div><h2 class="card-title">Recommended Actions</h2><p class="card-subtitle">Practical safe next steps</p></div>' +
          '</div>' +
          '<ul class="action-list">' +
            (report.recommended_actions || []).map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') +
          '</ul>' +
        '</section>' +

        '<section class="card">' +
          '<div class="card-header">' +
            '<div><h2 class="card-title">Extracted Indicators (Safe View)</h2><p class="card-subtitle">URLs are defanged and never clickable</p></div>' +
          '</div>' +
          indicatorsHtml +
        '</section>' +

        '<section class="card">' +
          '<div class="card-header">' +
            '<div><h2 class="card-title">Stored Redacted Message</h2><p class="card-subtitle">' + esc(NS.store.categoryLabel(report.category)) + ' · Source metadata: ' + esc(NS.store.channelLabel(report.source_channel)) + '</p></div>' +
          '</div>' +
          redactedBanner +
          '<div class="card-raised small pre-wrap">' + (report.redacted_text ? esc(report.redacted_text) : '<span class="muted">No message text provided (URL-only check).</span>') + '</div>' +
        '</section>' +
      '</div>';

    NS.ui.bindCopyButtons(container);

    var saveBtn = container.querySelector('#btn-save-report');
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        var isNowSaved = NS.store.toggleSaveReport(report.id);
        saveBtn.innerHTML = NS.icon('bookmark', 15) + '<span>' + (isNowSaved ? 'Saved' : 'Save Report') + '</span>';
        NS.ui.toast(isNowSaved ? 'Report bookmarked in My Reports' : 'Removed from saved reports');
      });
    }

    container.querySelectorAll('[data-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = btn.getAttribute('data-nav');
        var rid = btn.getAttribute('data-report-id');
        app.navigate(target, rid ? { reportId: rid } : undefined);
      });
    });
  }

  NS.pages = NS.pages || {};
  NS.pages.result = renderResult;
})(window);
