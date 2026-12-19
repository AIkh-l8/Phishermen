/* ==========================================================================
   Phishermen — My Reports Screen
   Matches Section 4.4, 7.4, 13.6.
   ========================================================================== */
(function (root) {
  'use strict';

  var NS = root.Phishermen = root.Phishermen || {};

  var filterState = {
    query: '',
    status: 'all',
    category: 'all',
    dateRange: 'all'
  };

  function openReportDetail(report, app) {
    var esc = NS.ui.esc;
    var indicatorHtml = '';
    var list = [];
    if (report.submitted_url_defanged) list.push(report.submitted_url_defanged);
    ((report.indicators && report.indicators.upis) || []).forEach(function (u) { list.push('UPI: ' + u); });
    if (list.length) {
      indicatorHtml = '<div class="list-stack mt-2">' + list.map(NS.ui.defangedUrlChip).join('') + '</div>';
    }

    var timelineHtml = (report.timeline || []).map(function (t) {
      return (
        '<div class="timeline-item">' +
          '<div class="timeline-title">' + esc(t.label) + '</div>' +
          '<div class="timeline-time">' + esc(NS.ui.formatDate(t.at, true)) + '</div>' +
          '<div class="timeline-note">' + esc(t.note) + '</div>' +
        '</div>'
      );
    }).join('');

    var body =
      '<div class="form-stack">' +
        '<div class="row-between">' +
          '<span class="tracking-code">' + esc(report.tracking_code) + '</span>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-copy="' + esc(report.tracking_code) + '">' + NS.icon('copy', 14) + '<span>Copy</span></button>' +
        '</div>' +
        '<div class="row-gap">' +
          NS.ui.statusBadge(report.status) +
          NS.ui.riskBadge(report.risk_band, report.band_label + ' (' + report.risk_score + ')') +
          NS.ui.verdictBadge(report.verdict) +
        '</div>' +
        '<div class="xs muted">' + esc(NS.store.categoryLabel(report.category)) + ' · Source: ' + esc(NS.store.channelLabel(report.source_channel)) + ' · ' + esc(NS.ui.formatDate(report.created_at, true)) + '</div>' +
        (report.reviewer_note
          ? '<div class="notice notice-info">' + NS.icon('shieldCheck', 17) + '<div><strong>Reviewer update:</strong> ' + esc(report.reviewer_note) + '</div></div>'
          : '') +
        '<div>' +
          '<h3 class="small" style="font-weight:700; margin-bottom:6px">Stored Redacted Text</h3>' +
          '<div class="card-raised small pre-wrap">' + (report.redacted_text ? esc(report.redacted_text) : '<span class="muted">URL-only submission.</span>') + '</div>' +
          indicatorHtml +
        '</div>' +
        '<div>' +
          '<h3 class="small" style="font-weight:700; margin-bottom:10px">Status Timeline</h3>' +
          '<div class="timeline">' + timelineHtml + '</div>' +
        '</div>' +
        '<div class="row-gap">' +
          '<button type="button" class="btn btn-primary btn-sm" id="modal-open-analysis">' + NS.icon('shield', 15) + '<span>Open Analysis View</span></button>' +
        '</div>' +
      '</div>';

    NS.ui.openModal({
      title: report.title,
      bodyHtml: body,
      onMount: function (dialog, close) {
        NS.ui.bindCopyButtons(dialog);
        dialog.querySelector('#modal-open-analysis').addEventListener('click', function () {
          close();
          app.navigate('result', { reportId: report.id });
        });
      }
    });
  }

  function renderReports(container, app, params) {
    var state = NS.store.getState();
    var user = NS.store.getCurrentUser();
    var esc = NS.ui.esc;

    var baseReports = user
      ? (user.role === 'reviewer' ? state.reports : state.reports.filter(function (r) { return r.user_id === user.id || r.user_id === null; }))
      : state.reports.filter(function (r) { return r.user_id === null; });

    function filterList() {
      var q = filterState.query.trim().toLowerCase();
      var now = Date.now();
      return baseReports.filter(function (r) {
        if (filterState.status !== 'all' && r.status !== filterState.status) return false;
        if (filterState.category !== 'all' && r.category !== filterState.category) return false;
        if (filterState.dateRange !== 'all') {
          var ageDays = (now - new Date(r.created_at).getTime()) / 86400000;
          if (filterState.dateRange === '1d' && ageDays > 1) return false;
          if (filterState.dateRange === '7d' && ageDays > 7) return false;
          if (filterState.dateRange === '30d' && ageDays > 30) return false;
        }
        if (q) {
          var hay = (r.tracking_code + ' ' + r.title + ' ' + r.redacted_text).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      }).sort(function (a, b) {
        return new Date(b.created_at) - new Date(a.created_at);
      });
    }

    var catOptions = '<option value="all">All categories</option>' + NS.store.CATEGORIES.map(function (c) {
      return '<option value="' + esc(c.id) + '"' + (filterState.category === c.id ? ' selected' : '') + '>' + esc(c.label) + '</option>';
    }).join('');

    container.innerHTML =
      '<div class="page-inner">' +
        '<div class="row-between">' +
          '<div>' +
            '<h1 style="font-size: var(--text-xl); font-weight: 800">My Reports</h1>' +
            '<p class="small secondary mt-2">' + (user ? 'Track your submitted reports, statuses, and reviewer updates.' : 'Viewing guest submissions on this device. Look up any tracking code below or sign in via Settings.') + '</p>' +
          '</div>' +
          '<button type="button" class="btn btn-primary btn-sm" data-nav="home">+ New Check</button>' +
        '</div>' +

        '<section class="card">' +
          '<div class="filter-bar">' +
            '<input id="flt-query" type="search" class="input" placeholder="Search title or tracking code (PM-...)" value="' + esc(filterState.query) + '" aria-label="Search reports or tracking code">' +
            '<select id="flt-status" class="select" aria-label="Filter by status">' +
              '<option value="all"' + (filterState.status === 'all' ? ' selected' : '') + '>All statuses</option>' +
              '<option value="submitted"' + (filterState.status === 'submitted' ? ' selected' : '') + '>Submitted</option>' +
              '<option value="auto_analyzed"' + (filterState.status === 'auto_analyzed' ? ' selected' : '') + '>Auto-analyzed</option>' +
              '<option value="under_review"' + (filterState.status === 'under_review' ? ' selected' : '') + '>Under Review</option>' +
              '<option value="resolved"' + (filterState.status === 'resolved' ? ' selected' : '') + '>Resolved</option>' +
            '</select>' +
            '<select id="flt-category" class="select" aria-label="Filter by category">' + catOptions + '</select>' +
            '<select id="flt-date" class="select" aria-label="Filter by date">' +
              '<option value="all"' + (filterState.dateRange === 'all' ? ' selected' : '') + '>Any date</option>' +
              '<option value="1d"' + (filterState.dateRange === '1d' ? ' selected' : '') + '>Last 24 hours</option>' +
              '<option value="7d"' + (filterState.dateRange === '7d' ? ' selected' : '') + '>Last 7 days</option>' +
              '<option value="30d"' + (filterState.dateRange === '30d' ? ' selected' : '') + '>Last 30 days</option>' +
            '</select>' +
          '</div>' +
        '</section>' +

        '<div id="reports-list" class="list-stack"></div>' +
      '</div>';

    var listEl = container.querySelector('#reports-list');

    function drawList() {
      var items = filterList();
      // Also allow exact tracking code lookup across all reports
      var exactLookup = filterState.query.trim().toUpperCase();
      if (!items.length && /^PM-/.test(exactLookup)) {
        var found = NS.store.findReportByTrackingCode(exactLookup);
        if (found) items = [found];
      }

      if (!items.length) {
        listEl.innerHTML =
          '<div class="card empty-state">' +
            NS.icon('fileText', 36) +
            '<h2 class="card-title">No matching reports</h2>' +
            '<p class="small">Try clearing filters or submit a suspicious message from Home.</p>' +
          '</div>';
        return;
      }

      listEl.innerHTML = items.map(function (r) {
        var isSaved = NS.store.isReportSaved(r.id);
        return (
          '<button type="button" class="list-card" data-rpt-id="' + esc(r.id) + '">' +
            '<div class="list-card-meta">' +
              '<div class="row-gap">' +
                '<span class="tracking-code">' + esc(r.tracking_code) + '</span>' +
                (isSaved ? '<span class="badge badge-accent">' + NS.icon('bookmark', 12) + '<span>Saved</span></span>' : '') +
              '</div>' +
              '<span>' + esc(NS.ui.formatDate(r.created_at, false)) + '</span>' +
            '</div>' +
            '<div class="list-card-title">' + esc(r.title) + '</div>' +
            '<div class="row-gap">' +
              NS.ui.statusBadge(r.status) +
              NS.ui.riskBadge(r.risk_band, r.band_label + ' (' + r.risk_score + ')') +
              NS.ui.verdictBadge(r.verdict) +
            '</div>' +
            '<div class="xs muted">' + esc(NS.store.categoryLabel(r.category)) + ' · Source: ' + esc(NS.store.channelLabel(r.source_channel)) + '</div>' +
          '</button>'
        );
      }).join('');

      listEl.querySelectorAll('[data-rpt-id]').forEach(function (card) {
        card.addEventListener('click', function () {
          var r = state.reports.find(function (x) { return x.id === card.getAttribute('data-rpt-id'); });
          if (r) openReportDetail(r, app);
        });
      });
    }

    drawList();

    container.querySelector('#flt-query').addEventListener('input', function (e) { filterState.query = e.target.value; drawList(); });
    container.querySelector('#flt-status').addEventListener('change', function (e) { filterState.status = e.target.value; drawList(); });
    container.querySelector('#flt-category').addEventListener('change', function (e) { filterState.category = e.target.value; drawList(); });
    container.querySelector('#flt-date').addEventListener('change', function (e) { filterState.dateRange = e.target.value; drawList(); });
    container.querySelector('[data-nav]').addEventListener('click', function () { app.navigate('home'); });

    // If navigated with specific reportId, open detail modal directly
    if (params && params.reportId) {
      var target = state.reports.find(function (x) { return x.id === params.reportId; });
      if (target) openReportDetail(target, app);
    }
  }

  NS.pages = NS.pages || {};
  NS.pages.reports = renderReports;
})(window);
