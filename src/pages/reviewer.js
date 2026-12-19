/* ==========================================================================
   Phishermen — Reviewer Workspace & Governance (Role-Protected)
   Matches Section 8.1–8.3, 13.11, 16.2.
   Dense operational clarity; NO student Home hero illustration.
   ========================================================================== */
(function (root) {
  'use strict';

  var NS = root.Phishermen = root.Phishermen || {};

  var uiState = {
    tab: 'queue', // 'queue' | 'clusters' | 'alerts' | 'audit'
    selectedReportId: null,
    statusFilter: 'all',
    bandFilter: 'all',
    catFilter: 'all'
  };

  function renderReviewer(container, app) {
    var state = NS.store.getState();
    var esc = NS.ui.esc;

    // Server-side-style role gate check (never exposes queue to non-reviewers)
    if (state.session.activeRole !== 'reviewer') {
      container.innerHTML =
        '<div class="page-inner">' +
          '<section class="card empty-state">' +
            NS.icon('lock', 38) +
            '<h1 class="card-title">Role-Protected Reviewer Workspace</h1>' +
            '<p class="small secondary" style="max-width:460px">This workspace is restricted to authorized campus reviewers. To preview the triage queue, clustering, verdicts, and audit log locally, switch to the Campus Reviewer role below.</p>' +
            '<div class="row-gap">' +
              '<button type="button" class="btn btn-primary btn-sm" id="btn-enter-reviewer">Switch to Reviewer Demo Role</button>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-nav="home">Return Home</button>' +
            '</div>' +
          '</section>' +
        '</div>';
      container.querySelector('#btn-enter-reviewer').addEventListener('click', function () {
        NS.store.setRole('reviewer');
        app.refreshChrome();
        renderReviewer(container, app);
      });
      container.querySelector('[data-nav]').addEventListener('click', function () { app.navigate('home'); });
      return;
    }

    var unreviewedCount = state.reports.filter(function (r) { return r.verdict === 'unreviewed'; }).length;
    var urgentCount = state.reports.filter(function (r) { return r.loss_flag || r.risk_band === 'critical'; }).length;

    function rerender() { renderReviewer(container, app); }

    var tabContent = '';
    if (uiState.tab === 'queue') {
      tabContent = renderQueueTab(state, esc);
    } else if (uiState.tab === 'clusters') {
      tabContent = renderClustersTab(state, esc);
    } else if (uiState.tab === 'alerts') {
      tabContent = renderAlertsMgmtTab(state, esc);
    } else {
      tabContent = renderAuditTab(state, esc);
    }

    container.innerHTML =
      '<div class="page-inner wide">' +
        '<div class="row-between">' +
          '<div>' +
            '<div class="row-gap">' +
              '<h1 style="font-size: var(--text-xl); font-weight: 800">Reviewer Workspace</h1>' +
              '<span class="badge badge-accent">' + NS.icon('shieldCheck', 12) + '<span>Role: Reviewer</span></span>' +
            '</div>' +
            '<p class="xs muted mt-2">Pseudonymous reporter handles shown by default. Every verdict, merge, split, publication, and correction requires a rationale and is logged permanently.</p>' +
          '</div>' +
        '</div>' +

        '<div class="kpi-strip">' +
          '<div class="kpi-card"><div class="kpi-val">' + state.reports.length + '</div><div class="kpi-label">Total Reports (Demo)</div></div>' +
          '<div class="kpi-card"><div class="kpi-val" style="color:var(--warning)">' + unreviewedCount + '</div><div class="kpi-label">Awaiting Verdict</div></div>' +
          '<div class="kpi-card"><div class="kpi-val" style="color:var(--danger)">' + urgentCount + '</div><div class="kpi-label">Critical / Loss Flag</div></div>' +
          '<div class="kpi-card"><div class="kpi-val" style="color:var(--accent)">' + state.clusters.length + '</div><div class="kpi-label">Active Clusters</div></div>' +
        '</div>' +

        '<div class="reviewer-tabs" role="tablist">' +
          '<button type="button" class="chip-btn' + (uiState.tab === 'queue' ? ' active' : '') + '" data-tab="queue">' + NS.icon('clipboardCheck', 14) + ' Queue (' + state.reports.length + ')</button>' +
          '<button type="button" class="chip-btn' + (uiState.tab === 'clusters' ? ' active' : '') + '" data-tab="clusters">' + NS.icon('layers', 14) + ' Clusters (' + state.clusters.length + ')</button>' +
          '<button type="button" class="chip-btn' + (uiState.tab === 'alerts' ? ' active' : '') + '" data-tab="alerts">' + NS.icon('bell', 14) + ' Alerts Mgmt (' + state.alerts.length + ')</button>' +
          '<button type="button" class="chip-btn' + (uiState.tab === 'audit' ? ' active' : '') + '" data-tab="audit">' + NS.icon('history', 14) + ' Audit Log (' + state.audit_log.length + ')</button>' +
        '</div>' +

        tabContent +
      '</div>';

    container.querySelectorAll('[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        uiState.tab = btn.getAttribute('data-tab');
        rerender();
      });
    });

    NS.ui.bindCopyButtons(container);

    if (uiState.tab === 'queue') bindQueueTab(container, state, rerender);
    if (uiState.tab === 'clusters') bindClustersTab(container, state, rerender);
    if (uiState.tab === 'alerts') bindAlertsMgmtTab(container, state, rerender);
  }

  function renderQueueTab(state, esc) {
    var filtered = state.reports.filter(function (r) {
      if (uiState.statusFilter !== 'all' && r.status !== uiState.statusFilter) return false;
      if (uiState.bandFilter !== 'all' && r.risk_band !== uiState.bandFilter) return false;
      if (uiState.catFilter !== 'all' && r.category !== uiState.catFilter) return false;
      return true;
    }).sort(function (a, b) {
      if (a.loss_flag !== b.loss_flag) return a.loss_flag ? -1 : 1;
      return b.risk_score - a.risk_score;
    });

    var selected = filtered.find(function (r) { return r.id === uiState.selectedReportId; }) || filtered[0] || null;
    if (selected) uiState.selectedReportId = selected.id;

    var catOpts = '<option value="all">All categories</option>' + NS.store.CATEGORIES.map(function (c) {
      return '<option value="' + esc(c.id) + '"' + (uiState.catFilter === c.id ? ' selected' : '') + '>' + esc(c.label) + '</option>';
    }).join('');

    var queueCards = filtered.map(function (r) {
      var isSel = selected && selected.id === r.id;
      return (
        '<button type="button" class="list-card" data-sel-rpt="' + esc(r.id) + '" style="' + (isSel ? 'border-color:var(--accent); background:var(--bg-raised)' : '') + '">' +
          '<div class="list-card-meta">' +
            '<span class="tracking-code">' + esc(r.tracking_code) + '</span>' +
            '<span class="xs mono muted">' + esc(r.reporter_handle) + '</span>' +
          '</div>' +
          '<div class="list-card-title" style="font-size:0.92rem">' + esc(r.title) + '</div>' +
          '<div class="row-gap">' +
            NS.ui.riskBadge(r.risk_band, r.risk_score + '/100') +
            NS.ui.verdictBadge(r.verdict) +
            (r.loss_flag ? '<span class="badge badge-critical">Loss Flag</span>' : '') +
          '</div>' +
        '</button>'
      );
    }).join('');

    var detailHtml = '<div class="card empty-state"><p class="small">Select a report from the queue to inspect redacted evidence and set a verdict.</p></div>';
    if (selected) {
      var clu = state.clusters.find(function (c) { return c.id === selected.cluster_id; });
      var hasIsolatedContact = !!(state.contact_emails && state.contact_emails[selected.id]);

      detailHtml =
        '<div class="card form-stack">' +
          '<div class="row-between">' +
            '<div>' +
              '<div class="row-gap"><span class="tracking-code">' + esc(selected.tracking_code) + '</span><span class="xs muted mono">Reporter: ' + esc(selected.reporter_handle) + '</span></div>' +
              '<h2 class="card-title mt-2">' + esc(selected.title) + '</h2>' +
            '</div>' +
            NS.ui.verdictBadge(selected.verdict) +
          '</div>' +

          '<div class="row-gap">' +
            NS.ui.riskBadge(selected.risk_band, 'Auto: ' + selected.band_label + ' (' + selected.risk_score + ')') +
            NS.ui.statusBadge(selected.status) +
            '<span class="badge">' + esc(NS.store.categoryLabel(selected.category)) + '</span>' +
            (hasIsolatedContact ? '<span class="badge badge-info">Isolated follow-up email on file</span>' : '') +
          '</div>' +

          '<div>' +
            '<div class="xs muted" style="font-weight:700; text-transform:uppercase; margin-bottom:6px">Redacted Evidence</div>' +
            '<div class="card-raised small pre-wrap">' + (selected.redacted_text ? esc(selected.redacted_text) : '<span class="muted">URL-only report.</span>') + '</div>' +
            (selected.submitted_url_defanged ? '<div class="mt-2">' + NS.ui.defangedUrlChip(selected.submitted_url_defanged) + '</div>' : '') +
          '</div>' +

          (clu
            ? '<div class="card-raised row-between">' +
                '<div class="small"><strong>Cluster:</strong> <span class="mono">' + esc(clu.id) + '</span> · ' + esc(clu.report_count) + ' report(s), ' + esc(clu.unique_reporters) + ' unique reporter(s)<div class="xs muted">' + esc(clu.signal_label) + '</div></div>' +
                (clu.report_ids.length > 1
                  ? '<button type="button" class="btn btn-ghost btn-sm" id="btn-split-report" data-rpt="' + esc(selected.id) + '">' + NS.icon('scissors', 14) + '<span>Split out</span></button>'
                  : '') +
              '</div>'
            : '') +

          '<div>' +
            '<div class="xs muted" style="font-weight:700; text-transform:uppercase; margin-bottom:6px">Triggered Automated Rules</div>' +
            (selected.rule_hits && selected.rule_hits.length
              ? '<div class="list-stack">' + selected.rule_hits.map(function (h) {
                  return '<div class="rule-item"><div class="rule-item-top"><span class="small" style="font-weight:700">' + esc(h.title) + '</span><span class="xs mono muted">+' + esc(h.score_contribution) + ' · ' + esc(h.rule_code) + '</span></div><div class="xs secondary">' + esc(h.explanation) + '</div></div>';
                }).join('') + '</div>'
              : '<p class="xs muted">No automated rules triggered.</p>') +
          '</div>' +

          '<hr class="divider">' +

          '<form id="verdict-form" class="form-stack">' +
            '<h3 class="small" style="font-weight:700; color:var(--accent)">Set Human Verdict (Required Rationale)</h3>' +
            '<div class="form-grid-2">' +
              '<div class="field">' +
                '<label for="rev-verdict">Verdict</label>' +
                '<select id="rev-verdict" class="select">' +
                  '<option value="unreviewed"' + (selected.verdict === 'unreviewed' ? ' selected' : '') + '>Unreviewed</option>' +
                  '<option value="safe"' + (selected.verdict === 'safe' ? ' selected' : '') + '>Safe</option>' +
                  '<option value="suspicious"' + (selected.verdict === 'suspicious' ? ' selected' : '') + '>Suspicious</option>' +
                  '<option value="confirmed_scam"' + (selected.verdict === 'confirmed_scam' ? ' selected' : '') + '>Confirmed Scam</option>' +
                '</select>' +
              '</div>' +
              '<div class="field">' +
                '<label for="rev-student-note">Student-facing note <span class="field-hint">Optional</span></label>' +
                '<input id="rev-student-note" class="input" placeholder="Shown in My Reports timeline" value="' + esc(selected.reviewer_note || '') + '">' +
              '</div>' +
            '</div>' +
            '<div class="field">' +
              '<label for="rev-rationale">Audit rationale <span class="field-hint">Required · stored permanently</span></label>' +
              '<textarea id="rev-rationale" class="textarea" style="min-height:80px" placeholder="Explain evidence checked and why this verdict was chosen..." required>' + esc(selected.verdict_rationale || '') + '</textarea>' +
            '</div>' +
            '<div id="rev-verdict-err" class="field-error" hidden></div>' +
            '<div class="row-gap">' +
              '<button type="submit" class="btn btn-primary btn-sm">' + NS.icon('check', 15) + '<span>Save Verdict &amp; Log Audit</span></button>' +
            '</div>' +
          '</form>' +
        '</div>';
    }

    return (
      '<section class="card" style="padding: var(--space-3)">' +
        '<div class="form-grid-2" style="grid-template-columns: repeat(auto-fit, minmax(150px, 1fr))">' +
          '<select id="rq-status" class="select"><option value="all">All statuses</option><option value="auto_analyzed"' + (uiState.statusFilter === 'auto_analyzed' ? ' selected' : '') + '>Auto-analyzed</option><option value="under_review"' + (uiState.statusFilter === 'under_review' ? ' selected' : '') + '>Under Review</option><option value="resolved"' + (uiState.statusFilter === 'resolved' ? ' selected' : '') + '>Resolved</option></select>' +
          '<select id="rq-band" class="select"><option value="all">All risk bands</option><option value="critical"' + (uiState.bandFilter === 'critical' ? ' selected' : '') + '>Critical</option><option value="high"' + (uiState.bandFilter === 'high' ? ' selected' : '') + '>High</option><option value="caution"' + (uiState.bandFilter === 'caution' ? ' selected' : '') + '>Caution</option><option value="low"' + (uiState.bandFilter === 'low' ? ' selected' : '') + '>Low</option></select>' +
          '<select id="rq-cat" class="select">' + catOpts + '</select>' +
        '</div>' +
      '</section>' +
      '<div class="reviewer-split">' +
        '<div class="list-stack">' + (queueCards || '<div class="card empty-state"><p class="small">No reports match filters.</p></div>') + '</div>' +
        detailHtml +
      '</div>'
    );
  }

  function bindQueueTab(container, state, rerender) {
    container.querySelector('#rq-status').addEventListener('change', function (e) { uiState.statusFilter = e.target.value; rerender(); });
    container.querySelector('#rq-band').addEventListener('change', function (e) { uiState.bandFilter = e.target.value; rerender(); });
    container.querySelector('#rq-cat').addEventListener('change', function (e) { uiState.catFilter = e.target.value; rerender(); });

    container.querySelectorAll('[data-sel-rpt]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        uiState.selectedReportId = btn.getAttribute('data-sel-rpt');
        rerender();
      });
    });

    var vf = container.querySelector('#verdict-form');
    if (vf) {
      vf.addEventListener('submit', function (e) {
        e.preventDefault();
        var err = container.querySelector('#rev-verdict-err');
        err.hidden = true;
        var res = NS.store.setVerdict(
          uiState.selectedReportId,
          container.querySelector('#rev-verdict').value,
          container.querySelector('#rev-rationale').value,
          container.querySelector('#rev-student-note').value
        );
        if (!res.ok) {
          err.textContent = res.error;
          err.hidden = false;
          return;
        }
        NS.ui.toast('Verdict saved and recorded in append-only audit log');
        rerender();
      });
    }

    var splitBtn = container.querySelector('#btn-split-report');
    if (splitBtn) {
      splitBtn.addEventListener('click', function () {
        var rid = splitBtn.getAttribute('data-rpt');
        NS.ui.openModal({
          title: 'Split report into new cluster',
          bodyHtml:
            '<div class="form-stack">' +
              '<p class="small secondary">Separating this report removes it from the current cluster and records the split in the audit log.</p>' +
              '<div class="field"><label for="split-rat">Rationale (required)</label><textarea id="split-rat" class="textarea" style="min-height:76px" placeholder="Explain why this report is unrelated..."></textarea></div>' +
              '<button type="button" class="btn btn-primary btn-sm" id="confirm-split">Confirm Split</button>' +
            '</div>',
          onMount: function (d, close) {
            d.querySelector('#confirm-split').addEventListener('click', function () {
              var res = NS.store.splitReportFromCluster(rid, d.querySelector('#split-rat').value);
              if (!res.ok) { NS.ui.toast(res.error); return; }
              close();
              NS.ui.toast('Report split into cluster ' + res.newClusterId);
              rerender();
            });
          }
        });
      });
    }
  }

  function renderClustersTab(state, esc) {
    var mergeOpts = state.clusters.map(function (c) {
      return '<option value="' + esc(c.id) + '">' + esc(c.id) + ' — ' + esc(NS.store.categoryLabel(c.category)) + ' (' + c.report_count + ')</option>';
    }).join('');

    var cards = state.clusters.map(function (c) {
      return (
        '<div class="card form-stack" style="gap: var(--space-3)">' +
          '<div class="row-between">' +
            '<div class="row-gap">' +
              '<span class="tracking-code">' + esc(c.id) + '</span>' +
              NS.ui.verdictBadge(c.verdict) +
              (c.is_public ? '<span class="badge badge-success">Published Alert</span>' : '<span class="badge">Private</span>') +
            '</div>' +
            '<span class="xs muted">' + esc(c.report_count) + ' report(s) · ' + esc(c.unique_reporters) + ' unique reporter(s)</span>' +
          '</div>' +
          '<div class="small" style="font-weight:700">' + esc(c.signal_label) + '</div>' +
          '<div class="xs muted">First seen: ' + esc(NS.ui.formatDate(c.first_seen, false)) + ' · Last seen: ' + esc(NS.ui.formatDate(c.last_seen, false)) + ' · Max auto score: ' + esc(c.max_risk_score) + '/100</div>' +
          '<div class="row-gap">' +
            (c.verdict === 'confirmed_scam'
              ? '<button type="button" class="btn btn-primary btn-sm" data-publish-cluster="' + esc(c.id) + '">' + NS.icon('bell', 14) + '<span>Publish Verified Alert</span></button>'
              : '<span class="xs muted">Set verdict to Confirmed Scam in Queue before publishing a public alert.</span>') +
          '</div>' +
        '</div>'
      );
    }).join('');

    return (
      '<section class="card">' +
        '<h2 class="card-title" style="margin-bottom: var(--space-3)">Merge Related Clusters</h2>' +
        '<form id="merge-form" class="form-stack">' +
          '<div class="form-grid-2">' +
            '<div class="field"><label for="mg-src">Source cluster (will merge from)</label><select id="mg-src" class="select">' + mergeOpts + '</select></div>' +
            '<div class="field"><label for="mg-tgt">Target cluster (will keep)</label><select id="mg-tgt" class="select">' + mergeOpts + '</select></div>' +
          '</div>' +
          '<div class="field"><label for="mg-rat">Merge rationale (required)</label><input id="mg-rat" class="input" placeholder="e.g., Shares same campaign UPI handle and wording"></div>' +
          '<button type="submit" class="btn btn-secondary btn-sm" style="width:fit-content">' + NS.icon('gitMerge', 15) + '<span>Merge Clusters</span></button>' +
        '</form>' +
      '</section>' +
      '<div class="list-stack">' + cards + '</div>'
    );
  }

  function bindClustersTab(container, state, rerender) {
    container.querySelector('#merge-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var res = NS.store.mergeClusters(
        container.querySelector('#mg-src').value,
        container.querySelector('#mg-tgt').value,
        container.querySelector('#mg-rat').value
      );
      if (!res.ok) { NS.ui.toast(res.error); return; }
      NS.ui.toast('Clusters merged and audited');
      rerender();
    });

    container.querySelectorAll('[data-publish-cluster]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cid = btn.getAttribute('data-publish-cluster');
        var clu = state.clusters.find(function (c) { return c.id === cid; });
        if (!clu) return;
        NS.ui.openModal({
          title: 'Publish Verified Campus Alert',
          bodyHtml:
            '<form id="pub-form" class="form-stack">' +
              '<div class="field"><label for="pub-head">Headline</label><input id="pub-head" class="input" required placeholder="Clear, neutral warning title"></div>' +
              '<div class="field"><label for="pub-sum">Concise summary (no reporter PII)</label><textarea id="pub-sum" class="textarea" style="min-height:84px" required placeholder="Describe indicators and behavior neutrally..."></textarea></div>' +
              '<div class="form-grid-2">' +
                '<div class="field"><label for="pub-sev">Severity</label><select id="pub-sev" class="select"><option value="high">High</option><option value="critical">Critical</option><option value="caution">Caution</option></select></div>' +
                '<div class="field"><label for="pub-act">Primary recommended action</label><input id="pub-act" class="input" placeholder="Verify via official portal only"></div>' +
              '</div>' +
              '<label class="checkbox-row"><input id="pub-names" type="checkbox"><span><span class="checkbox-label-main">Names an institution or organization</span><span class="checkbox-label-sub">Requires second-reviewer approval.</span></span></label>' +
              '<label class="checkbox-row"><input id="pub-2nd" type="checkbox"><span><span class="checkbox-label-main">Second-reviewer approval recorded (Suresh Iyer)</span><span class="checkbox-label-sub">Required for critical or institution-naming alerts.</span></span></label>' +
              '<div class="field"><label for="pub-rat">Publication rationale (required)</label><input id="pub-rat" class="input" required placeholder="Why this alert is safe and necessary to publish"></div>' +
              '<button type="submit" class="btn btn-primary btn-sm">Publish to Alerts Board</button>' +
            '</form>',
          onMount: function (d, close) {
            d.querySelector('#pub-form').addEventListener('submit', function (e) {
              e.preventDefault();
              var res = NS.store.publishAlert({
                clusterId: cid,
                headline: d.querySelector('#pub-head').value,
                summary: d.querySelector('#pub-sum').value,
                severity: d.querySelector('#pub-sev').value,
                namesInstitution: d.querySelector('#pub-names').checked,
                secondApproverConfirmed: d.querySelector('#pub-2nd').checked,
                rationale: d.querySelector('#pub-rat').value,
                recommendedActions: [d.querySelector('#pub-act').value.trim(), 'Never share OTPs, passwords, or transfer fees to unverified handles.']
              });
              if (!res.ok) { NS.ui.toast(res.error); return; }
              close();
              NS.ui.toast('Alert published to campus Alerts board!');
              rerender();
            });
          }
        });
      });
    });
  }

  function renderAlertsMgmtTab(state, esc) {
    return '<div class="list-stack">' + state.alerts.map(function (a) {
      return (
        '<div class="card form-stack" style="gap: var(--space-3)">' +
          '<div class="row-between">' +
            '<div class="row-gap">' + NS.ui.riskBadge(a.severity) + NS.ui.correctionBadge(a.correction_state) + '</div>' +
            '<span class="xs muted">' + esc(NS.ui.formatDate(a.published_at, true)) + '</span>' +
          '</div>' +
          '<div class="card-title" style="font-size:1rem">' + esc(a.headline) + '</div>' +
          '<p class="small secondary">' + esc(a.summary) + '</p>' +
          '<div class="row-gap">' +
            '<button type="button" class="btn btn-secondary btn-sm" data-alert-action="corrected" data-alert-id="' + esc(a.id) + '">Post Correction</button>' +
            '<button type="button" class="btn btn-danger btn-sm" data-alert-action="withdrawn" data-alert-id="' + esc(a.id) + '">Withdraw Alert</button>' +
          '</div>' +
        '</div>'
      );
    }).join('') + '</div>';
  }

  function bindAlertsMgmtTab(container, state, rerender) {
    container.querySelectorAll('[data-alert-action]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-alert-id');
        var mode = btn.getAttribute('data-alert-action');
        NS.ui.openModal({
          title: mode === 'withdrawn' ? 'Withdraw Published Alert' : 'Publish Alert Correction',
          bodyHtml:
            '<div class="form-stack">' +
              '<p class="small secondary">Previously published alerts are never silently deleted — this explanation will appear clearly alongside the original alert.</p>' +
              '<div class="field"><label for="corr-note">Explanation (required)</label><textarea id="corr-note" class="textarea" style="min-height:80px" placeholder="Explain what changed or why the warning was withdrawn..."></textarea></div>' +
              '<button type="button" class="btn btn-primary btn-sm" id="confirm-corr">Save &amp; Log Audit</button>' +
            '</div>',
          onMount: function (d, close) {
            d.querySelector('#confirm-corr').addEventListener('click', function () {
              var res = NS.store.correctOrWithdrawAlert(id, mode, d.querySelector('#corr-note').value);
              if (!res.ok) { NS.ui.toast(res.error); return; }
              close();
              NS.ui.toast('Alert updated transparently');
              rerender();
            });
          }
        });
      });
    });
  }

  function renderAuditTab(state, esc) {
    var rows = state.audit_log.map(function (entry) {
      return (
        '<tr>' +
          '<td class="xs mono muted" style="white-space:nowrap">' + esc(NS.ui.formatDate(entry.timestamp, true)) + '</td>' +
          '<td><span class="badge badge-accent">' + esc(entry.action) + '</span></td>' +
          '<td class="small">' + esc(entry.actor) + '</td>' +
          '<td class="xs mono">' + esc(entry.target) + '</td>' +
          '<td class="small secondary">' + esc(entry.rationale) + (entry.details ? '<div class="xs muted mt-2">' + esc(entry.details) + '</div>' : '') + '</td>' +
        '</tr>'
      );
    }).join('');

    return (
      '<section class="card" style="padding:0; overflow:hidden">' +
        '<div class="table-wrap" style="border:none">' +
          '<table class="data-table">' +
            '<thead><tr><th>Time</th><th>Action</th><th>Actor</th><th>Target</th><th>Rationale &amp; Details</th></tr></thead>' +
            '<tbody>' + rows + '</tbody>' +
          '</table>' +
        '</div>' +
      '</section>'
    );
  }

  NS.pages = NS.pages || {};
  NS.pages.reviewer = renderReviewer;
})(window);
