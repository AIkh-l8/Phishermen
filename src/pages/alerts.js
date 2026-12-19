/* ==========================================================================
   Phishermen — Verified Campus Alerts Board
   Matches Section 4.5, 9.1, 13.6. ONLY reviewer-approved alerts appear.
   Corrections and withdrawals are ALWAYS kept visible transparently.
   ========================================================================== */
(function (root) {
  'use strict';

  var NS = root.Phishermen = root.Phishermen || {};

  function openAlertModal(alert) {
    var esc = NS.ui.esc;
    var historyHtml = '';
    if (alert.correction_history && alert.correction_history.length) {
      historyHtml =
        '<div class="notice ' + (alert.correction_state === 'withdrawn' ? 'notice-danger' : 'notice-warning') + '">' +
          NS.icon('info', 18) +
          '<div>' +
            '<strong>' + (alert.correction_state === 'withdrawn' ? 'Withdrawal Notice' : 'Correction Notice') + '</strong>' +
            alert.correction_history.map(function (h) {
              return '<div class="small mt-2">' + esc(h.note) + '<div class="xs muted mt-2">' + esc(h.by) + ' · ' + esc(NS.ui.formatDate(h.at, true)) + '</div></div>';
            }).join('') +
          '</div>' +
        '</div>';
    }

    var indicatorsHtml = (alert.defanged_indicators && alert.defanged_indicators.length)
      ? '<div><h3 class="small" style="font-weight:700; margin-bottom:6px">Reported Indicators (Defanged, Non-clickable)</h3><div class="list-stack">' + alert.defanged_indicators.map(NS.ui.defangedUrlChip).join('') + '</div></div>'
      : '';

    var body =
      '<div class="form-stack">' +
        '<div class="row-gap">' +
          NS.ui.riskBadge(alert.severity) +
          NS.ui.correctionBadge(alert.correction_state) +
          '<span class="badge">' + esc(NS.store.categoryLabel(alert.category)) + '</span>' +
        '</div>' +
        historyHtml +
        '<p class="small secondary" style="line-height:1.55">' + esc(alert.summary) + '</p>' +
        indicatorsHtml +
        '<div>' +
          '<h3 class="small" style="font-weight:700; margin-bottom:6px">Recommended Actions</h3>' +
          '<ul class="action-list">' +
            (alert.recommended_actions || []).map(function (act) { return '<li>' + esc(act) + '</li>'; }).join('') +
          '</ul>' +
        '</div>' +
        '<div class="card-raised xs muted">' +
          '<div><strong>Published:</strong> ' + esc(NS.ui.formatDate(alert.published_at, true)) + '</div>' +
          '<div><strong>Published by:</strong> ' + esc(alert.published_by) + ' · <strong>Approved by:</strong> ' + esc(alert.approved_by) + '</div>' +
          '<div><strong>Cluster reference:</strong> <span class="mono">' + esc(alert.cluster_id) + '</span> (public summary; reporter identities are never exposed)</div>' +
        '</div>' +
      '</div>';

    NS.ui.openModal({
      title: alert.headline,
      bodyHtml: body,
      onMount: function (dialog) { NS.ui.bindCopyButtons(dialog); }
    });
  }

  function renderAlerts(container, app, params) {
    var state = NS.store.getState();
    var esc = NS.ui.esc;
    var selectedCat = 'all';

    var catOptions = '<option value="all">All categories</option>' + NS.store.CATEGORIES.map(function (c) {
      return '<option value="' + esc(c.id) + '">' + esc(c.label) + '</option>';
    }).join('');

    container.innerHTML =
      '<div class="page-inner">' +
        '<div class="row-between">' +
          '<div>' +
            '<h1 style="font-size: var(--text-xl); font-weight: 800">Campus Alerts</h1>' +
            '<p class="small secondary mt-2">Verified warnings approved by campus reviewers. Corrections and withdrawals stay visible transparently.</p>' +
          '</div>' +
          '<select id="alert-cat-filter" class="select" style="width:auto; min-width:170px" aria-label="Filter alerts by category">' + catOptions + '</select>' +
        '</div>' +

        '<div class="notice notice-info">' +
          NS.icon('shieldCheck', 18) +
          '<div>Private student reports are never posted automatically here. Every alert requires human review and documented rationale.</div>' +
        '</div>' +

        '<div id="alerts-feed" class="list-stack"></div>' +
      '</div>';

    var feed = container.querySelector('#alerts-feed');

    function drawAlerts() {
      var list = state.alerts.filter(function (a) {
        return selectedCat === 'all' || a.category === selectedCat;
      });
      if (!list.length) {
        feed.innerHTML = '<div class="card empty-state">' + NS.icon('bell', 34) + '<p class="small">No alerts match that category.</p></div>';
        return;
      }
      feed.innerHTML = list.map(function (a) {
        var extra = '';
        if (a.correction_state === 'corrected') {
          extra = '<div class="notice notice-warning" style="padding:8px 12px; font-size:0.8rem">' + NS.icon('info', 15) + '<span>This alert has a reviewer correction. Open details to read the update.</span></div>';
        } else if (a.correction_state === 'withdrawn') {
          extra = '<div class="notice notice-danger" style="padding:8px 12px; font-size:0.8rem">' + NS.icon('x', 15) + '<span>This alert was withdrawn. Retained transparently for accountability.</span></div>';
        }
        return (
          '<button type="button" class="list-card" data-alr-id="' + esc(a.id) + '">' +
            '<div class="list-card-meta">' +
              '<div class="row-gap">' + NS.ui.riskBadge(a.severity) + NS.ui.correctionBadge(a.correction_state) + '</div>' +
              '<span>' + esc(NS.ui.formatDate(a.published_at, false)) + '</span>' +
            '</div>' +
            '<div class="list-card-title">' + esc(a.headline) + '</div>' +
            '<p class="list-card-summary">' + esc(a.summary) + '</p>' +
            extra +
            '<div class="row-between xs muted">' +
              '<span>' + esc(NS.store.categoryLabel(a.category)) + ' · Approved by ' + esc(a.approved_by) + '</span>' +
              '<span style="color:var(--accent); font-weight:700">Read details →</span>' +
            '</div>' +
          '</button>'
        );
      }).join('');

      feed.querySelectorAll('[data-alr-id]').forEach(function (card) {
        card.addEventListener('click', function () {
          var a = state.alerts.find(function (x) { return x.id === card.getAttribute('data-alr-id'); });
          if (a) openAlertModal(a);
        });
      });
    }

    drawAlerts();
    container.querySelector('#alert-cat-filter').addEventListener('change', function (e) {
      selectedCat = e.target.value;
      drawAlerts();
    });

    if (params && params.alertId) {
      var found = state.alerts.find(function (x) { return x.id === params.alertId; });
      if (found) openAlertModal(found);
    }
  }

  NS.pages = NS.pages || {};
  NS.pages.alerts = renderAlerts;
})(window);
