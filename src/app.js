/* ==========================================================================
   Phishermen — App Shell, Routing & Chrome Controller
   Header: TEXT-ONLY wordmark "Phishermen" (NO logo image in top header).
   Navigation: 5-item mobile bottom nav / slim desktop sidebar.
   ========================================================================== */
(function (root) {
  'use strict';

  var NS = root.Phishermen = root.Phishermen || {};

  var NAV_ITEMS = [
    { id: 'home', label: 'Home', icon: 'home' },
    { id: 'reports', label: 'My Reports', icon: 'fileText' },
    { id: 'alerts', label: 'Alerts', icon: 'bell' },
    { id: 'help', label: 'Help', icon: 'lifeBuoy' },
    { id: 'settings', label: 'Settings', icon: 'settings' }
  ];

  var currentRoute = 'home';
  var currentParams = {};

  function openNotificationsModal() {
    var state = NS.store.getState();
    var esc = NS.ui.esc;
    var items = state.notifications.length
      ? state.notifications.map(function (n) {
          return (
            '<button type="button" class="list-card" data-ntf-route="' + esc(n.target_route || 'alerts') + '">' +
              '<div class="list-card-meta"><span class="badge ' + (n.type === 'alert' ? 'badge-critical' : 'badge-info') + '">' + esc(n.type === 'alert' ? 'Alert' : 'Report') + '</span><span>' + esc(NS.ui.relativeTime(n.at)) + '</span></div>' +
              '<div class="small" style="font-weight:700">' + esc(n.title) + '</div>' +
              '<div class="xs secondary">' + esc(n.body) + '</div>' +
            '</button>'
          );
        }).join('')
      : '<p class="small muted">No notifications yet.</p>';

    NS.store.markNotificationsRead();
    refreshChrome();

    NS.ui.openModal({
      title: 'In-App Notifications',
      bodyHtml: '<div class="list-stack">' + items + '</div>',
      onMount: function (dialog, close) {
        dialog.querySelectorAll('[data-ntf-route]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            close();
            navigate(btn.getAttribute('data-ntf-route'));
          });
        });
      }
    });
  }

  function refreshChrome() {
    var state = NS.store.getState();
    var user = NS.store.getCurrentUser();
    var unread = state.notifications.some(function (n) { return !n.read; });

    // Top header actions
    var actions = document.getElementById('header-actions');
    if (actions) {
      var initials = user
        ? (user.display_name || user.email || 'U').split(/\s+/).map(function (p) { return p[0]; }).join('').slice(0, 2).toUpperCase()
        : 'G';
      var roleLabel = user ? (user.role === 'reviewer' ? 'Reviewer' : (user.display_name.split(' ')[0])) : 'Guest';

      actions.innerHTML =
        (currentRoute !== 'help'
          ? '<button type="button" class="urgent-pill" id="hdr-help" aria-label="Open urgent help">' + NS.icon('lifeBuoy', 14) + '<span>Help</span></button>'
          : '') +
        '<button type="button" class="icon-btn" id="hdr-notifs" aria-label="Notifications">' +
          NS.icon('bell', 18) +
          (unread ? '<span class="notif-dot" aria-label="Unread notifications"></span>' : '') +
        '</button>' +
        '<button type="button" class="avatar-btn" id="hdr-profile" aria-label="Account and settings">' +
          '<span class="avatar-circle">' + NS.ui.esc(initials) + '</span>' +
          '<span class="avatar-label">' + NS.ui.esc(roleLabel) + '</span>' +
        '</button>';

      var hdrHelp = document.getElementById('hdr-help');
      if (hdrHelp) hdrHelp.addEventListener('click', function () { navigate('help'); });
      document.getElementById('hdr-notifs').addEventListener('click', openNotificationsModal);
      document.getElementById('hdr-profile').addEventListener('click', function () { navigate('settings'); });
    }

    // Mobile 5-item bottom navigation
    var bnav = document.getElementById('bottom-nav');
    if (bnav) {
      bnav.innerHTML = NAV_ITEMS.map(function (item) {
        var active = currentRoute === item.id || (currentRoute === 'result' && item.id === 'home');
        return (
          '<button type="button" class="nav-item' + (active ? ' active' : '') + '" data-nav="' + item.id + '"' + (active ? ' aria-current="page"' : '') + '>' +
            '<span class="nav-icon-wrap">' + NS.icon(item.icon, 20) + '</span>' +
            '<span>' + item.label + '</span>' +
          '</button>'
        );
      }).join('');
      bnav.querySelectorAll('[data-nav]').forEach(function (btn) {
        btn.addEventListener('click', function () { navigate(btn.getAttribute('data-nav')); });
      });
    }

    // Desktop slim sidebar (same 5 destinations + optional Reviewer shortcut)
    var sidebar = document.getElementById('desktop-sidebar');
    if (sidebar) {
      var reviewerActive = currentRoute === 'reviewer';
      sidebar.innerHTML =
        '<div class="sidebar-label">Student App</div>' +
        NAV_ITEMS.map(function (item) {
          var active = currentRoute === item.id || (currentRoute === 'result' && item.id === 'home');
          return (
            '<button type="button" class="sidebar-item' + (active ? ' active' : '') + '" data-nav="' + item.id + '"' + (active ? ' aria-current="page"' : '') + '>' +
              NS.icon(item.icon, 19) +
              '<span>' + item.label + '</span>' +
            '</button>'
          );
        }).join('') +
        '<div class="sidebar-label" style="margin-top: var(--space-4)">Governance</div>' +
        '<button type="button" class="sidebar-item' + (reviewerActive ? ' active' : '') + '" data-nav="reviewer">' +
          NS.icon('shield', 19) +
          '<span>Reviewer Queue</span>' +
        '</button>' +
        '<div class="sidebar-spacer"></div>' +
        '<div class="sidebar-footer-card">' +
          '<div style="display:inline-flex; align-items:center; gap:5px; font-weight:700; color:var(--accent); margin-bottom:4px">' + NS.icon('lock', 13) + '<span>Email-Only Policy</span></div>' +
          '<div>No inbox scanning, bots, browser extensions, or third-party app integrations.</div>' +
        '</div>';

      sidebar.querySelectorAll('[data-nav]').forEach(function (btn) {
        btn.addEventListener('click', function () { navigate(btn.getAttribute('data-nav')); });
      });
    }
  }

  function navigate(route, params) {
    if (!NS.pages[route]) route = 'home';
    currentRoute = route;
    currentParams = params || {};
    var main = document.getElementById('main-content');
    if (!main) return;

    main.classList.toggle('wide', route === 'reviewer');
    refreshChrome();

    var appApi = { navigate: navigate, refreshChrome: refreshChrome };
    NS.pages[route](main, appApi, currentParams);

    try {
      if (location.hash !== '#' + route) history.replaceState(null, '', '#' + route);
    } catch (e) {}

    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function init() {
    var brand = document.getElementById('brand-wordmark');
    if (brand) brand.addEventListener('click', function () { navigate('home'); });

    var initial = (location.hash || '').replace(/^#/, '');
    navigate(NS.pages[initial] ? initial : 'home');
  }

  NS.app = { init: init, navigate: navigate, refreshChrome: refreshChrome };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
