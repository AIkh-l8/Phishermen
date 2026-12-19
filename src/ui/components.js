/* ==========================================================================
   Phishermen — Shared UI Components & Safe Rendering Helpers
   Strict HTML escaping on ALL untrusted/submitted output (Section 5.3).
   ========================================================================== */
(function (root) {
  'use strict';

  var NS = root.Phishermen = root.Phishermen || {};

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(iso, includeTime) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    try {
      var opts = { day: 'numeric', month: 'short', year: 'numeric' };
      if (includeTime) {
        opts.hour = '2-digit';
        opts.minute = '2-digit';
      }
      return d.toLocaleString('en-IN', opts);
    } catch (e) {
      return d.toISOString().slice(0, 10);
    }
  }

  function relativeTime(iso) {
    if (!iso) return '';
    var diff = Math.max(0, Date.now() - new Date(iso).getTime());
    var mins = Math.floor(diff / 60000);
    if (mins < 2) return 'Just now';
    if (mins < 60) return mins + 'm ago';
    var hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + 'h ago';
    var days = Math.floor(hrs / 24);
    if (days === 1) return 'Yesterday';
    if (days < 14) return days + 'd ago';
    return formatDate(iso, false);
  }

  function riskBadge(band, label) {
    var iconMap = {
      low: 'shieldCheck',
      caution: 'alertTriangle',
      high: 'shieldAlert',
      critical: 'alertOctagon'
    };
    var textMap = {
      low: 'Low Risk',
      caution: 'Caution',
      high: 'High Risk',
      critical: 'Critical Risk'
    };
    var b = iconMap[band] ? band : 'low';
    return '<span class="badge badge-' + b + '">' + NS.icon(iconMap[b], 13) + '<span>' + esc(label || textMap[b]) + '</span></span>';
  }

  function statusBadge(status) {
    var iconMap = {
      submitted: 'clock',
      auto_analyzed: 'clipboardCheck',
      under_review: 'search',
      resolved: 'checkCircle'
    };
    var s = iconMap[status] ? status : 'submitted';
    return '<span class="badge badge-' + s + '">' + NS.icon(iconMap[s], 13) + '<span>' + esc(NS.store.statusLabel(s)) + '</span></span>';
  }

  function verdictBadge(verdict) {
    var iconMap = {
      unreviewed: 'clock',
      safe: 'shieldCheck',
      suspicious: 'alertTriangle',
      confirmed_scam: 'alertOctagon'
    };
    var v = iconMap[verdict] ? verdict : 'unreviewed';
    return '<span class="badge badge-' + v + '">' + NS.icon(iconMap[v], 13) + '<span>' + esc(NS.store.verdictLabel(v)) + '</span></span>';
  }

  function correctionBadge(state) {
    if (state === 'withdrawn') {
      return '<span class="badge badge-withdrawn">' + NS.icon('x', 13) + '<span>Withdrawn</span></span>';
    }
    if (state === 'corrected') {
      return '<span class="badge badge-corrected">' + NS.icon('info', 13) + '<span>Corrected</span></span>';
    }
    return '';
  }

  function riskRingSvg(score, band) {
    var clamped = Math.max(0, Math.min(100, Number(score) || 0));
    var r = 62;
    var circ = 2 * Math.PI * r;
    var offset = circ - (clamped / 100) * circ;
    var colorMap = {
      low: '#21D6B0',
      caution: '#F2C45B',
      high: '#FF8F5C',
      critical: '#FF626B'
    };
    var strokeColor = colorMap[band] || '#00E6E0';
    var gradId = 'ringGrad_' + band + '_' + clamped;

    return (
      '<div class="risk-ring-wrap" role="img" aria-label="Automated risk score ' + clamped + ' out of 100">' +
        '<svg class="risk-ring-svg" viewBox="0 0 152 152" aria-hidden="true">' +
          '<defs>' +
            '<linearGradient id="' + gradId + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
              '<stop offset="0%" stop-color="' + strokeColor + '"/>' +
              '<stop offset="100%" stop-color="' + (band === 'low' ? '#00E6E0' : strokeColor) + '"/>' +
            '</linearGradient>' +
          '</defs>' +
          '<circle class="risk-ring-track" cx="76" cy="76" r="' + r + '"/>' +
          '<circle class="risk-ring-fill" cx="76" cy="76" r="' + r + '" stroke="url(#' + gradId + ')" stroke-dasharray="' + circ.toFixed(2) + '" stroke-dashoffset="' + offset.toFixed(2) + '"/>' +
        '</svg>' +
        '<div class="risk-ring-center">' +
          '<span class="risk-ring-score" style="color:' + strokeColor + '">' + clamped + '</span>' +
          '<span class="risk-ring-max">out of 100</span>' +
        '</div>' +
      '</div>'
    );
  }

  function defangedUrlChip(defangedText) {
    var safe = esc(defangedText);
    return (
      '<div class="defanged-chip">' +
        '<div><span class="defanged-tag">' + NS.icon('linkOff', 11) + ' defanged</span><span class="mono">' + safe + '</span></div>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-copy="' + safe + '" aria-label="Copy defanged indicator">' +
          NS.icon('copy', 14) + '<span>Copy</span>' +
        '</button>' +
      '</div>'
    );
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () {
        toast('Copied safely to clipboard');
      }).catch(function () {
        fallbackCopy(text);
      });
    }
    fallbackCopy(text);
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      toast('Copied safely to clipboard');
    } catch (e) {
      toast('Select and copy manually');
    }
    document.body.removeChild(ta);
  }

  function toast(message) {
    var container = document.getElementById('toast-container');
    if (!container) return;
    // Keep only the latest toast so stacked banners never obscure content
    container.innerHTML = '';
    var el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.innerHTML = NS.icon('checkCircle', 16) + '<span>' + esc(message) + '</span>';
    container.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 2400);
  }

  function openModal(options) {
    var overlay = document.getElementById('modal-root');
    if (!overlay) return;
    overlay.innerHTML =
      '<div class="modal-overlay" data-modal-backdrop="1">' +
        '<div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
          '<div class="modal-header">' +
            '<h2 id="modal-title" class="card-title">' + esc(options.title || '') + '</h2>' +
            '<button type="button" class="icon-btn" data-modal-close="1" aria-label="Close dialog">' + NS.icon('x', 18) + '</button>' +
          '</div>' +
          '<div class="modal-body">' + (options.bodyHtml || '') + '</div>' +
        '</div>' +
      '</div>';

    var close = function () {
      overlay.innerHTML = '';
      if (options.onClose) options.onClose();
    };

    overlay.querySelector('[data-modal-close]').addEventListener('click', close);
    overlay.querySelector('[data-modal-backdrop]').addEventListener('click', function (e) {
      if (e.target.getAttribute('data-modal-backdrop') === '1') close();
    });

    if (options.onMount) options.onMount(overlay.querySelector('.modal-dialog'), close);
  }

  function closeModal() {
    var overlay = document.getElementById('modal-root');
    if (overlay) overlay.innerHTML = '';
  }

  function bindCopyButtons(container) {
    container.querySelectorAll('[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        copyToClipboard(btn.getAttribute('data-copy') || '');
      });
    });
  }

  NS.ui = {
    esc: esc,
    formatDate: formatDate,
    relativeTime: relativeTime,
    riskBadge: riskBadge,
    statusBadge: statusBadge,
    verdictBadge: verdictBadge,
    correctionBadge: correctionBadge,
    riskRingSvg: riskRingSvg,
    defangedUrlChip: defangedUrlChip,
    copyToClipboard: copyToClipboard,
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
    bindCopyButtons: bindCopyButtons
  };
})(window);
