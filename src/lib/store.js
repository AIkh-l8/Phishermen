/* ==========================================================================
   Phishermen — Client Store, Entity Model & Audit Log
   Matches Section 12.1–12.2 entities, Section 5.4 submission sequence,
   idempotency deduplication, isolated contact emails, and append-only audit.
   NOTE: Persisted in localStorage for local interactive demonstration.
   ========================================================================== */
(function (root) {
  'use strict';

  var NS = root.Phishermen = root.Phishermen || {};
  var STORAGE_KEY = 'phishermen_state_v1';

  var CATEGORIES = [
    { id: 'internship', label: 'Fake Internship' },
    { id: 'placement_drive', label: 'Fake Placement Drive' },
    { id: 'scholarship', label: 'Scholarship / Stipend Fraud' },
    { id: 'fee_payment', label: 'Fee-Payment Reminder' },
    { id: 'exam_portal', label: 'Fake Exam / Result Portal' },
    { id: 'impersonation', label: 'Faculty / Staff Impersonation' },
    { id: 'qr_poster', label: 'QR-Poster Scam' },
    { id: 'refund_scam', label: 'Refund / Recovery Scam' },
    { id: 'loan_scam', label: 'Loan / Instant-Credit Scam' },
    { id: 'task_scam', label: 'Task / Like-and-Earn Scam' },
    { id: 'other', label: 'Other / Not Sure' }
  ];

  var CHANNELS = [
    { id: 'email', label: 'Email' },
    { id: 'sms', label: 'SMS' },
    { id: 'messaging_app', label: 'Messaging app' },
    { id: 'social_platform', label: 'Social platform' },
    { id: 'poster_qr', label: 'QR poster' },
    { id: 'other', label: 'Other' }
  ];

  function categoryLabel(id) {
    var found = CATEGORIES.find(function (c) { return c.id === id; });
    return found ? found.label : 'Other';
  }

  function channelLabel(id) {
    var found = CHANNELS.find(function (c) { return c.id === id; });
    return found ? found.label : 'Other';
  }

  function uuid() {
    if (root.crypto && root.crypto.randomUUID) return root.crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0;
      var v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  function makeTrackingCode() {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    function seg(n) {
      var s = '';
      for (var i = 0; i < n; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
      return s;
    }
    return 'PM-' + seg(4) + '-' + seg(4);
  }

  function makeHandle(seed) {
    return 'rep_' + NS.url.hashString(seed || uuid()).slice(0, 6);
  }

  function isoDaysAgo(days, hoursOffset) {
    var d = new Date(Date.now() - days * 86400000 - (hoursOffset || 0) * 3600000);
    return d.toISOString();
  }

  function buildSeedState() {
    var studentUserId = 'usr-student-001';
    var reviewerUserId = 'usr-reviewer-001';
    var reviewer2UserId = 'usr-reviewer-002';

    var report1Id = 'rpt-1001';
    var report2Id = 'rpt-1002';
    var report3Id = 'rpt-1003';
    var report4Id = 'rpt-1004';
    var report5Id = 'rpt-1005';

    var cluster1Id = 'clu-5001';
    var cluster2Id = 'clu-5002';
    var cluster3Id = 'clu-5003';
    var cluster4Id = 'clu-5004';

    var raw1 = 'URGENT FINAL NOTICE: Your semester tuition fee is pending. Pay Rs. 4,500 within 2 hours to avoid exam hall ticket suspension at https://campus-fees-verify.xyz/pay or UPI campusfees.verify@oksbi. Share OTP to confirm.';
    var raw2 = 'Congratulations! Selected for guaranteed remote software internship with Rs. 35,000/month stipend. No interview required. Pay refundable onboarding fee Rs. 999 to internreg2026@ybl before tonight at https://internship-onboarding-fee.site/apply';
    var raw3 = 'Exam cell notification: Re-evaluation results updated. Download marksheet now at https://exam-result-portal.click/login and enter your campus password to verify roll number.';
    var raw4 = 'Hi team, reminder that the annual technical symposium registration closes Friday. Details are available on https://campus.edu.in/events/symposium2026 — bring your student ID card.';
    var raw5 = 'Dear student, your AICTE scholarship stipend refund is held. Install AnyDesk for remote verification and pay processing fee Rs. 500 via stipend.refund@paytm urgently. Contact +919800011223.';

    var a1 = NS.rules.analyzeContent({ messageText: raw1, url: 'https://campus-fees-verify.xyz/pay', category: 'fee_payment' });
    var a2 = NS.rules.analyzeContent({ messageText: raw2, url: 'https://internship-onboarding-fee.site/apply', category: 'internship' });
    var a3 = NS.rules.analyzeContent({ messageText: raw3, url: 'https://exam-result-portal.click/login', category: 'exam_portal' });
    var a4 = NS.rules.analyzeContent({ messageText: raw4, url: 'https://campus.edu.in/events/symposium2026', category: 'other' });
    var a5 = NS.rules.analyzeContent({ messageText: raw5, url: '', category: 'scholarship', lossFlag: false });

    return {
      isDemoDataset: true,
      session: {
        signedIn: true,
        userId: studentUserId,
        activeRole: 'student' // 'guest' | 'student' | 'reviewer'
      },
      users: [
        {
          id: studentUserId,
          display_name: 'Aarav Menon',
          email: 'aarav.m@campus.edu.in',
          email_verified: true,
          email_connected: true,
          email_connected_at: isoDaysAgo(14),
          role: 'student',
          handle: 'rep_7c41a2',
          active_state: 'active',
          created_at: isoDaysAgo(21)
        },
        {
          id: reviewerUserId,
          display_name: 'Dr. Kavita Rao',
          email: 'security-review@campus.edu.in',
          email_verified: true,
          email_connected: true,
          email_connected_at: isoDaysAgo(60),
          role: 'reviewer',
          handle: 'rev_krao',
          active_state: 'active',
          created_at: isoDaysAgo(90)
        },
        {
          id: reviewer2UserId,
          display_name: 'Suresh Iyer',
          email: 'it-sec@campus.edu.in',
          email_verified: true,
          email_connected: true,
          email_connected_at: isoDaysAgo(60),
          role: 'reviewer',
          handle: 'rev_siyer',
          active_state: 'active',
          created_at: isoDaysAgo(90)
        }
      ],
      email_preferences: {
        'usr-student-001': {
          report_status_updates: true,
          critical_alerts: true,
          alert_corrections: true,
          quiet_hours: true
        }
      },
      // Strictly isolated contact email table (never exposed in public alerts or default reviewer queue)
      contact_emails: {},
      idempotency_keys: {},
      saved_report_ids: [report1Id],
      reports: [
        {
          id: report1Id,
          user_id: studentUserId,
          reporter_handle: 'rep_7c41a2',
          title: 'Urgent semester fee suspension notice',
          redacted_text: a1.redaction.redactedText,
          submitted_url_defanged: NS.url.defangUrl('https://campus-fees-verify.xyz/pay'),
          category: 'fee_payment',
          source_channel: 'sms',
          received_at: isoDaysAgo(1, 2),
          loss_flag: false,
          status: 'resolved',
          tracking_code: 'PM-8K4M-2R7Q',
          cluster_id: cluster1Id,
          risk_score: a1.score,
          risk_band: a1.band,
          band_label: a1.bandLabel,
          plain_label: a1.plainLabel,
          disclaimer: a1.disclaimer,
          rule_hits: a1.ruleHits,
          indicators: a1.indicators,
          recommended_actions: a1.recommendedActions,
          verdict: 'confirmed_scam',
          verdict_rationale: 'Multiple student reports share the exact fake domain and UPI handle; Accounts Office confirmed no such deadline exists.',
          reviewer_note: 'Confirmed scam. Official tuition payments only occur on campus.edu.in. A verified campus alert has been published.',
          timeline: [
            { status: 'submitted', label: 'Submitted', at: isoDaysAgo(1, 2), note: 'Report accepted with sensitive-data redaction.' },
            { status: 'auto_analyzed', label: 'Auto-analyzed', at: isoDaysAgo(1, 2), note: 'Automated rule engine scored ' + a1.score + '/100 (' + a1.bandLabel + ').' },
            { status: 'under_review', label: 'Under Review', at: isoDaysAgo(0, 18), note: 'Grouped into cluster ' + cluster1Id + ' and opened by campus reviewer.' },
            { status: 'resolved', label: 'Resolved', at: isoDaysAgo(0, 12), note: 'Reviewer verdict: Confirmed Scam. Public campus alert published.' }
          ],
          created_at: isoDaysAgo(1, 2)
        },
        {
          id: report2Id,
          user_id: studentUserId,
          reporter_handle: 'rep_7c41a2',
          title: 'Paid onboarding fee internship offer',
          redacted_text: a2.redaction.redactedText,
          submitted_url_defanged: NS.url.defangUrl('https://internship-onboarding-fee.site/apply'),
          category: 'internship',
          source_channel: 'messaging_app',
          received_at: isoDaysAgo(2, 5),
          loss_flag: false,
          status: 'under_review',
          tracking_code: 'PM-5D9X-7H3N',
          cluster_id: cluster2Id,
          risk_score: a2.score,
          risk_band: a2.band,
          band_label: a2.bandLabel,
          plain_label: a2.plainLabel,
          disclaimer: a2.disclaimer,
          rule_hits: a2.ruleHits,
          indicators: a2.indicators,
          recommended_actions: a2.recommendedActions,
          verdict: 'suspicious',
          verdict_rationale: 'Awaiting second confirmation from placement office before publishing campus-wide warning.',
          reviewer_note: 'Triaged by security team. Do not transfer any onboarding fee while verification is underway.',
          timeline: [
            { status: 'submitted', label: 'Submitted', at: isoDaysAgo(2, 5), note: 'Report accepted and assigned tracking code.' },
            { status: 'auto_analyzed', label: 'Auto-analyzed', at: isoDaysAgo(2, 5), note: 'Automated rule engine scored ' + a2.score + '/100 (' + a2.bandLabel + ').' },
            { status: 'under_review', label: 'Under Review', at: isoDaysAgo(1, 14), note: 'Reviewer marked Suspicious pending placement office check.' }
          ],
          created_at: isoDaysAgo(2, 5)
        },
        {
          id: report3Id,
          user_id: 'usr-other-201',
          reporter_handle: 'rep_3b9e11',
          title: 'Fake exam marksheet login page',
          redacted_text: a3.redaction.redactedText,
          submitted_url_defanged: NS.url.defangUrl('https://exam-result-portal.click/login'),
          category: 'exam_portal',
          source_channel: 'email',
          received_at: isoDaysAgo(3, 1),
          loss_flag: false,
          status: 'resolved',
          tracking_code: 'PM-4W2P-9C6J',
          cluster_id: cluster3Id,
          risk_score: a3.score,
          risk_band: a3.band,
          band_label: a3.bandLabel,
          plain_label: a3.plainLabel,
          disclaimer: a3.disclaimer,
          rule_hits: a3.ruleHits,
          indicators: a3.indicators,
          recommended_actions: a3.recommendedActions,
          verdict: 'confirmed_scam',
          verdict_rationale: 'Confirmed lookalike domain impersonating Exam Cell portal to steal campus passwords.',
          reviewer_note: 'Verified credential-harvesting site. Alert published.',
          timeline: [
            { status: 'submitted', label: 'Submitted', at: isoDaysAgo(3, 1), note: 'Report received.' },
            { status: 'auto_analyzed', label: 'Auto-analyzed', at: isoDaysAgo(3, 1), note: 'Automated score ' + a3.score + '/100.' },
            { status: 'under_review', label: 'Under Review', at: isoDaysAgo(2, 20), note: 'Opened by reviewer.' },
            { status: 'resolved', label: 'Resolved', at: isoDaysAgo(2, 10), note: 'Confirmed Scam — alert published.' }
          ],
          created_at: isoDaysAgo(3, 1)
        },
        {
          id: report4Id,
          user_id: studentUserId,
          reporter_handle: 'rep_7c41a2',
          title: 'Technical symposium registration reminder',
          redacted_text: a4.redaction.redactedText,
          submitted_url_defanged: NS.url.defangUrl('https://campus.edu.in/events/symposium2026'),
          category: 'other',
          source_channel: 'email',
          received_at: isoDaysAgo(5, 3),
          loss_flag: false,
          status: 'resolved',
          tracking_code: 'PM-2T6B-8F1V',
          cluster_id: cluster4Id,
          risk_score: a4.score,
          risk_band: a4.band,
          band_label: a4.bandLabel,
          plain_label: a4.plainLabel,
          disclaimer: a4.disclaimer,
          rule_hits: a4.ruleHits,
          indicators: a4.indicators,
          recommended_actions: a4.recommendedActions,
          verdict: 'safe',
          verdict_rationale: 'Verified official campus.edu.in event page.',
          reviewer_note: 'Matched official event calendar. Always type known portal URLs directly.',
          timeline: [
            { status: 'submitted', label: 'Submitted', at: isoDaysAgo(5, 3), note: 'Report accepted.' },
            { status: 'auto_analyzed', label: 'Auto-analyzed', at: isoDaysAgo(5, 3), note: 'No strong warning indicators found (' + a4.score + '/100).' },
            { status: 'resolved', label: 'Resolved', at: isoDaysAgo(4, 18), note: 'Reviewer verified official campus link.' }
          ],
          created_at: isoDaysAgo(5, 3)
        },
        {
          id: report5Id,
          user_id: 'usr-other-305',
          reporter_handle: 'rep_9d2f44',
          title: 'Stipend refund AnyDesk request',
          redacted_text: a5.redaction.redactedText,
          submitted_url_defanged: '',
          category: 'scholarship',
          source_channel: 'messaging_app',
          received_at: isoDaysAgo(0, 6),
          loss_flag: false,
          status: 'auto_analyzed',
          tracking_code: 'PM-7L3C-6Q9R',
          cluster_id: 'clu-5005',
          risk_score: a5.score,
          risk_band: a5.band,
          band_label: a5.bandLabel,
          plain_label: a5.plainLabel,
          disclaimer: a5.disclaimer,
          rule_hits: a5.ruleHits,
          indicators: a5.indicators,
          recommended_actions: a5.recommendedActions,
          verdict: 'unreviewed',
          verdict_rationale: '',
          reviewer_note: '',
          timeline: [
            { status: 'submitted', label: 'Submitted', at: isoDaysAgo(0, 6), note: 'Report accepted.' },
            { status: 'auto_analyzed', label: 'Auto-analyzed', at: isoDaysAgo(0, 6), note: 'Automated rule engine scored ' + a5.score + '/100 (' + a5.bandLabel + ').' }
          ],
          created_at: isoDaysAgo(0, 6)
        }
      ],
      clusters: [
        {
          id: cluster1Id,
          cluster_key: 'dom_' + NS.url.hashString('campus-fees-verify.xyz'),
          key_type: 'domain_hash',
          signal_label: 'Domain: campus-fees-verify[.]xyz + UPI campusfees.verify@oksbi',
          category: 'fee_payment',
          report_ids: [report1Id],
          report_count: 6,
          unique_reporters: 5,
          first_seen: isoDaysAgo(3),
          last_seen: isoDaysAgo(0, 12),
          max_risk_score: a1.score,
          verdict: 'confirmed_scam',
          is_public: true,
          indicators: {
            domains: ['campus-fees-verify.xyz'],
            urls: ['https://campus-fees-verify.xyz/pay'],
            upis: ['campusfees.verify@oksbi'],
            phones: [],
            skeletons: ['campusfeesverify.xyz']
          },
          sample_tokens: NS.cluster.getMeaningfulTokens(raw1)
        },
        {
          id: cluster2Id,
          cluster_key: 'dom_' + NS.url.hashString('internship-onboarding-fee.site'),
          key_type: 'domain_hash',
          signal_label: 'Domain: internship-onboarding-fee[.]site + UPI internreg2026@ybl',
          category: 'internship',
          report_ids: [report2Id],
          report_count: 3,
          unique_reporters: 3,
          first_seen: isoDaysAgo(4),
          last_seen: isoDaysAgo(1, 14),
          max_risk_score: a2.score,
          verdict: 'suspicious',
          is_public: false,
          indicators: {
            domains: ['internship-onboarding-fee.site'],
            urls: ['https://internship-onboarding-fee.site/apply'],
            upis: ['internreg2026@ybl'],
            phones: [],
            skeletons: ['internshiponboardingfee.site']
          },
          sample_tokens: NS.cluster.getMeaningfulTokens(raw2)
        },
        {
          id: cluster3Id,
          cluster_key: 'dom_' + NS.url.hashString('exam-result-portal.click'),
          key_type: 'domain_hash',
          signal_label: 'Domain: exam-result-portal[.]click',
          category: 'exam_portal',
          report_ids: [report3Id],
          report_count: 4,
          unique_reporters: 4,
          first_seen: isoDaysAgo(5),
          last_seen: isoDaysAgo(2, 10),
          max_risk_score: a3.score,
          verdict: 'confirmed_scam',
          is_public: true,
          indicators: {
            domains: ['exam-result-portal.click'],
            urls: ['https://exam-result-portal.click/login'],
            upis: [],
            phones: [],
            skeletons: ['examresultportal.click']
          },
          sample_tokens: NS.cluster.getMeaningfulTokens(raw3)
        },
        {
          id: cluster4Id,
          cluster_key: 'dom_' + NS.url.hashString('campus.edu.in'),
          key_type: 'domain_hash',
          signal_label: 'Domain: campus[.]edu[.]in (official allowlist)',
          category: 'other',
          report_ids: [report4Id],
          report_count: 1,
          unique_reporters: 1,
          first_seen: isoDaysAgo(5, 3),
          last_seen: isoDaysAgo(5, 3),
          max_risk_score: a4.score,
          verdict: 'safe',
          is_public: false,
          indicators: {
            domains: ['campus.edu.in'],
            urls: ['https://campus.edu.in/events/symposium2026'],
            upis: [],
            phones: [],
            skeletons: ['campus.edu.in']
          },
          sample_tokens: NS.cluster.getMeaningfulTokens(raw4)
        },
        {
          id: 'clu-5005',
          cluster_key: 'upi_' + NS.url.hashString('stipend.refund@paytm'),
          key_type: 'upi_handle',
          signal_label: 'UPI: stipend.refund@paytm + Phone +919800011223',
          category: 'scholarship',
          report_ids: [report5Id],
          report_count: 2,
          unique_reporters: 2,
          first_seen: isoDaysAgo(1),
          last_seen: isoDaysAgo(0, 6),
          max_risk_score: a5.score,
          verdict: 'unreviewed',
          is_public: false,
          indicators: {
            domains: [],
            urls: [],
            upis: ['stipend.refund@paytm'],
            phones: ['+919800011223'],
            skeletons: []
          },
          sample_tokens: NS.cluster.getMeaningfulTokens(raw5)
        }
      ],
      alerts: [
        {
          id: 'alr-9001',
          cluster_id: cluster1Id,
          headline: 'Fake SMS threatening exam hall-ticket suspension over pending tuition fee',
          summary: 'Several students received urgent SMS messages asking for an immediate Rs. 4,500 transfer to a personal UPI handle or lookalike payment site. The Accounts Office confirmed no such SMS deadline was issued.',
          severity: 'critical',
          category: 'fee_payment',
          defanged_indicators: ['hxxps://campus-fees-verify[.]xyz/pay', 'campusfees.verify@oksbi'],
          recommended_actions: [
            'Do not pay fees through SMS links or personal UPI handles.',
            'Always verify fee balances by typing the official campus portal URL yourself.',
            'If you already transferred funds, call your bank and 1930 immediately.'
          ],
          published_by: 'Dr. Kavita Rao',
          approved_by: 'Suresh Iyer (Second Reviewer)',
          published_at: isoDaysAgo(0, 12),
          correction_state: 'active', // 'active' | 'corrected' | 'withdrawn'
          correction_history: []
        },
        {
          id: 'alr-9002',
          cluster_id: cluster3Id,
          headline: 'Lookalike exam-result portal attempting to collect campus passwords',
          summary: 'Emails claiming updated re-evaluation results link to a lookalike ".click" domain requesting student login credentials. Genuine result notices only link to the official ".edu.in" portal.',
          severity: 'high',
          category: 'exam_portal',
          defanged_indicators: ['hxxps://exam-result-portal[.]click/login'],
          recommended_actions: [
            'Never enter campus credentials on non-official domains.',
            'If you entered your password, change it immediately and notify Campus IT.',
            'Check results strictly via the official examination portal.'
          ],
          published_by: 'Dr. Kavita Rao',
          approved_by: 'Suresh Iyer (Second Reviewer)',
          published_at: isoDaysAgo(2, 10),
          correction_state: 'active',
          correction_history: []
        },
        {
          id: 'alr-9003',
          cluster_id: 'clu-prev-09',
          headline: 'Earlier notice: Unverified QR-code poster near North Cafeteria',
          summary: 'An earlier report flagged a QR-code poster offering free printing credits. Reviewers initially escalated it while checking ownership with the student printing club.',
          severity: 'caution',
          category: 'qr_poster',
          defanged_indicators: [],
          recommended_actions: [
            'Verify QR posters display official club contact details before scanning.'
          ],
          published_by: 'Dr. Kavita Rao',
          approved_by: 'Suresh Iyer (Second Reviewer)',
          published_at: isoDaysAgo(7, 4),
          correction_state: 'corrected',
          correction_history: [
            {
              type: 'corrected',
              at: isoDaysAgo(6, 2),
              by: 'Dr. Kavita Rao',
              note: 'Update: The student printing club confirmed the poster was legitimate, though it omitted an official domain label. Kept visible transparently as a correction — always verify QR sources before entering payment details.'
            }
          ]
        }
      ],
      notifications: [
        {
          id: 'ntf-1',
          read: false,
          type: 'alert',
          title: 'Critical alert published: Fake fee suspension SMS',
          body: 'Campus reviewers verified 6 related reports targeting semester tuition fees.',
          at: isoDaysAgo(0, 12),
          target_route: 'alerts'
        },
        {
          id: 'ntf-2',
          read: false,
          type: 'report',
          title: 'Update on PM-8K4M-2R7Q',
          body: 'Status changed to Resolved — reviewer verdict recorded as Confirmed Scam.',
          at: isoDaysAgo(0, 12),
          target_route: 'reports'
        }
      ],
      audit_log: [
        {
          id: 'aud-1',
          actor: 'Dr. Kavita Rao (rev_krao)',
          action: 'VERDICT_UPDATED',
          target: 'PM-8K4M-2R7Q / clu-5001',
          rationale: 'Verified fake domain and UPI handle across 6 student reports with Accounts Office confirmation.',
          details: 'unreviewed -> confirmed_scam',
          timestamp: isoDaysAgo(0, 12)
        },
        {
          id: 'aud-2',
          actor: 'Suresh Iyer (rev_siyer)',
          action: 'ALERT_PUBLISHED',
          target: 'alr-9001',
          rationale: 'Second-reviewer approval granted for critical campus-wide fee-scam alert.',
          details: 'cluster clu-5001 published to Alerts board',
          timestamp: isoDaysAgo(0, 12)
        },
        {
          id: 'aud-3',
          actor: 'Dr. Kavita Rao (rev_krao)',
          action: 'ALERT_CORRECTED',
          target: 'alr-9003',
          rationale: 'Student printing club verified ownership; retained transparently with correction notice.',
          details: 'active -> corrected',
          timestamp: isoDaysAgo(6, 2)
        }
      ]
    };
  }

  function loadState() {
    try {
      var raw = root.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.reports && parsed.clusters && parsed.alerts) {
          return parsed;
        }
      }
    } catch (e) { /* ignore */ }
    var seed = buildSeedState();
    saveState(seed);
    return seed;
  }

  function saveState(state) {
    try {
      root.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) { /* ignore */ }
  }

  var state = loadState();
  var listeners = [];

  function subscribe(fn) {
    listeners.push(fn);
    return function () {
      listeners = listeners.filter(function (l) { return l !== fn; });
    };
  }

  function emit() {
    saveState(state);
    listeners.forEach(function (fn) { try { fn(state); } catch (e) {} });
  }

  function getState() { return state; }

  function getCurrentUser() {
    if (!state.session.signedIn || state.session.activeRole === 'guest') return null;
    if (state.session.activeRole === 'reviewer') {
      return state.users.find(function (u) { return u.role === 'reviewer'; }) || state.users[0];
    }
    return state.users.find(function (u) { return u.id === state.session.userId; }) || state.users[0];
  }

  function setRole(role) {
    if (role === 'guest') {
      state.session.signedIn = false;
      state.session.activeRole = 'guest';
    } else if (role === 'reviewer') {
      state.session.signedIn = true;
      state.session.activeRole = 'reviewer';
    } else {
      state.session.signedIn = true;
      state.session.activeRole = 'student';
    }
    emit();
  }

  function signOut() {
    state.session.signedIn = false;
    state.session.activeRole = 'guest';
    emit();
  }

  function signInEmail(email, displayName) {
    var clean = String(email || '').trim().toLowerCase();
    if (!clean || clean.indexOf('@') === -1) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    var user = state.users.find(function (u) { return u.id === state.session.userId; });
    if (user) {
      user.email = clean;
      user.display_name = (displayName && displayName.trim()) || user.display_name || clean.split('@')[0];
      user.email_verified = true;
      user.email_connected = true;
      user.email_connected_at = new Date().toISOString();
    }
    state.session.signedIn = true;
    state.session.activeRole = 'student';
    emit();
    return { ok: true, user: user };
  }

  function updateEmailConnection(action, newEmail) {
    var user = state.users.find(function (u) { return u.id === state.session.userId; });
    if (!user) return { ok: false, error: 'No active account.' };
    if (action === 'disconnect') {
      user.email_connected = false;
      emit();
      return { ok: true };
    }
    if (action === 'reconnect') {
      user.email_connected = true;
      user.email_verified = true;
      user.email_connected_at = new Date().toISOString();
      emit();
      return { ok: true };
    }
    if (action === 'update') {
      var clean = String(newEmail || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
        return { ok: false, error: 'Enter a valid email address.' };
      }
      user.email = clean;
      user.email_verified = true;
      user.email_connected = true;
      user.email_connected_at = new Date().toISOString();
      emit();
      return { ok: true };
    }
    return { ok: false, error: 'Unknown action.' };
  }

  function updateEmailPreferences(prefs) {
    var uid = state.session.userId;
    state.email_preferences[uid] = Object.assign({}, state.email_preferences[uid] || {}, prefs);
    emit();
  }

  function getEmailPreferences() {
    return state.email_preferences[state.session.userId] || {
      report_status_updates: true,
      critical_alerts: true,
      alert_corrections: true,
      quiet_hours: false
    };
  }

  function appendAudit(action, target, rationale, details) {
    var user = getCurrentUser();
    var actor = user ? (user.display_name + ' (' + user.handle + ')') : 'system';
    state.audit_log.unshift({
      id: 'aud-' + uuid().slice(0, 8),
      actor: actor,
      action: action,
      target: target,
      rationale: rationale || '',
      details: details || '',
      timestamp: new Date().toISOString()
    });
  }

  // Matches Section 5.4 submission sequence with Idempotency-Key deduplication
  function submitReport(payload, idempotencyKey) {
    if (idempotencyKey && state.idempotency_keys[idempotencyKey]) {
      var existingId = state.idempotency_keys[idempotencyKey];
      var existing = state.reports.find(function (r) { return r.id === existingId; });
      if (existing) {
        return { ok: true, report: existing, duplicate: true };
      }
    }

    var text = NS.url.normalizeText(payload.messageText || '');
    var rawUrl = NS.url.normalizeText(payload.url || '');
    var errors = {};

    if (!text && !rawUrl) {
      errors.general = 'Please paste a suspicious message or enter a URL to check.';
    }
    if (text.length > 5000) {
      errors.messageText = 'Message text must be 5,000 characters or fewer.';
    }
    var urlCheck = NS.url.validateUrl(rawUrl);
    if (!urlCheck.valid) {
      errors.url = urlCheck.error;
    }
    if (payload.receivedAt) {
      var recDate = new Date(payload.receivedAt);
      if (isNaN(recDate.getTime())) {
        errors.receivedAt = 'Invalid date/time.';
      } else if (recDate.getTime() > Date.now() + 60000) {
        errors.receivedAt = 'Date/time cannot be in the future.';
      }
    }
    if (payload.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.contactEmail.trim())) {
      errors.contactEmail = 'Enter a valid follow-up email address or leave blank.';
    }
    if (!payload.consent) {
      errors.consent = 'Please acknowledge the privacy notice before checking.';
    }

    if (Object.keys(errors).length > 0) {
      return { ok: false, status: 422, errors: errors };
    }

    // Run authoritative redaction + rule engine
    var analysis = NS.rules.analyzeContent({
      messageText: text,
      url: rawUrl,
      category: payload.category || 'other',
      lossFlag: !!payload.lossFlag
    });

    var reportId = 'rpt-' + uuid().slice(0, 8);
    var trackingCode = makeTrackingCode();
    var user = getCurrentUser();
    var now = new Date().toISOString();

    var reportTitle = payload.title || buildReportTitle(payload.category || 'other', analysis);

    var report = {
      id: reportId,
      user_id: user ? user.id : null,
      reporter_handle: user ? user.handle : makeHandle(reportId),
      title: reportTitle,
      redacted_text: analysis.redaction.redactedText,
      redacted_items: analysis.redaction.removed,
      submitted_url_defanged: urlCheck.empty ? '' : NS.url.defangUrl(urlCheck.normalized),
      category: payload.category || 'other',
      source_channel: payload.sourceChannel || 'other',
      received_at: payload.receivedAt ? new Date(payload.receivedAt).toISOString() : now,
      loss_flag: !!payload.lossFlag,
      status: 'auto_analyzed',
      tracking_code: trackingCode,
      cluster_id: null,
      risk_score: analysis.score,
      risk_band: analysis.band,
      band_label: analysis.bandLabel,
      plain_label: analysis.plainLabel,
      disclaimer: analysis.disclaimer,
      rule_hits: analysis.ruleHits,
      indicators: analysis.indicators,
      recommended_actions: analysis.recommendedActions,
      verdict: 'unreviewed',
      verdict_rationale: '',
      reviewer_note: '',
      timeline: [
        {
          status: 'submitted',
          label: 'Submitted',
          at: now,
          note: analysis.redaction.wasRedacted
            ? 'Report stored after masking: ' + analysis.redaction.removed.map(function (x) { return x.label; }).join(', ') + '.'
            : 'Report accepted and stored safely.'
        },
        {
          status: 'auto_analyzed',
          label: 'Auto-analyzed',
          at: now,
          note: 'Automated assessment: ' + analysis.score + '/100 (' + analysis.bandLabel + '). Human verdict remains Unreviewed.'
        }
      ],
      created_at: now
    };

    // Isolate contact_email separately (never inside report object or public clusters)
    if (payload.contactEmail && payload.contactEmail.trim()) {
      state.contact_emails[reportId] = payload.contactEmail.trim().toLowerCase();
    }

    // Deterministic clustering
    var match = NS.cluster.findBestCluster(state.clusters, report);
    if (match) {
      var clu = match.cluster;
      clu.report_ids.push(reportId);
      clu.report_count += 1;
      var reporters = {};
      clu.report_ids.forEach(function (rid) {
        var r = rid === reportId ? report : state.reports.find(function (x) { return x.id === rid; });
        if (r) reporters[r.reporter_handle] = 1;
      });
      clu.unique_reporters = Math.max(clu.unique_reporters, Object.keys(reporters).length);
      clu.last_seen = now;
      clu.max_risk_score = Math.max(clu.max_risk_score, report.risk_score);
      clu.indicators = NS.cluster.mergeIndicatorSets(clu.indicators, report.indicators);
      report.cluster_id = clu.id;
      report.cluster_match_reasons = match.reasons;
    } else {
      var pk = NS.cluster.computePrimaryKey(report.indicators, report.redacted_text);
      var newClusterId = 'clu-' + uuid().slice(0, 6);
      state.clusters.unshift({
        id: newClusterId,
        cluster_key: pk.cluster_key,
        key_type: pk.key_type,
        signal_label: pk.signal_label,
        category: report.category,
        report_ids: [reportId],
        report_count: 1,
        unique_reporters: 1,
        first_seen: now,
        last_seen: now,
        max_risk_score: report.risk_score,
        verdict: 'unreviewed',
        is_public: false,
        indicators: {
          domains: report.indicators.domains.slice(),
          urls: report.indicators.urls.slice(),
          upis: report.indicators.upis.slice(),
          phones: report.indicators.phones.slice(),
          skeletons: report.indicators.skeletons.slice()
        },
        sample_tokens: NS.cluster.getMeaningfulTokens(report.redacted_text)
      });
      report.cluster_id = newClusterId;
      report.cluster_match_reasons = [];
    }

    state.reports.unshift(report);
    if (idempotencyKey) {
      state.idempotency_keys[idempotencyKey] = reportId;
    }
    emit();
    return { ok: true, status: 201, report: report, duplicate: false };
  }

  function buildReportTitle(category, analysis) {
    if (analysis.ruleHits.length > 0) {
      return categoryLabel(category) + ' — ' + analysis.ruleHits[0].title;
    }
    return categoryLabel(category) + ' check';
  }

  function toggleSaveReport(reportId) {
    var idx = state.saved_report_ids.indexOf(reportId);
    if (idx === -1) state.saved_report_ids.push(reportId);
    else state.saved_report_ids.splice(idx, 1);
    emit();
    return idx === -1;
  }

  function isReportSaved(reportId) {
    return state.saved_report_ids.indexOf(reportId) !== -1;
  }

  function findReportByTrackingCode(code) {
    var clean = String(code || '').trim().toUpperCase();
    return state.reports.find(function (r) { return r.tracking_code === clean; }) || null;
  }

  // Reviewer actions (strictly role-checked!)
  function requireReviewer() {
    if (state.session.activeRole !== 'reviewer') {
      return { ok: false, error: 'Reviewer role is required for this action.' };
    }
    return { ok: true };
  }

  function setVerdict(reportId, verdict, rationale, reviewerNote) {
    var auth = requireReviewer();
    if (!auth.ok) return auth;
    if (!rationale || !rationale.trim()) {
      return { ok: false, error: 'A written rationale is required for every verdict change.' };
    }
    var rpt = state.reports.find(function (r) { return r.id === reportId; });
    if (!rpt) return { ok: false, error: 'Report not found.' };

    var prev = rpt.verdict;
    rpt.verdict = verdict;
    rpt.verdict_rationale = rationale.trim();
    rpt.reviewer_note = (reviewerNote || '').trim() || rationale.trim();
    rpt.status = verdict === 'unreviewed' ? 'under_review' : 'resolved';
    var now = new Date().toISOString();
    rpt.timeline.push({
      status: rpt.status,
      label: verdict === 'unreviewed' ? 'Under Review' : 'Resolved',
      at: now,
      note: 'Reviewer verdict set to ' + verdictLabel(verdict) + '. ' + rpt.reviewer_note
    });

    // Update parent cluster summary verdict conservatively
    var clu = state.clusters.find(function (c) { return c.id === rpt.cluster_id; });
    if (clu) {
      clu.verdict = verdict;
    }

    appendAudit('VERDICT_UPDATED', rpt.tracking_code + (clu ? ' / ' + clu.id : ''), rationale.trim(), prev + ' -> ' + verdict);

    state.notifications.unshift({
      id: 'ntf-' + uuid().slice(0, 8),
      read: false,
      type: 'report',
      title: 'Update on ' + rpt.tracking_code,
      body: 'Reviewer verdict: ' + verdictLabel(verdict) + '.',
      at: now,
      target_route: 'reports'
    });

    emit();
    return { ok: true, report: rpt };
  }

  function mergeClusters(sourceId, targetId, rationale) {
    var auth = requireReviewer();
    if (!auth.ok) return auth;
    if (sourceId === targetId) return { ok: false, error: 'Choose two different clusters to merge.' };
    if (!rationale || !rationale.trim()) return { ok: false, error: 'Provide a written rationale for merging clusters.' };

    var src = state.clusters.find(function (c) { return c.id === sourceId; });
    var tgt = state.clusters.find(function (c) { return c.id === targetId; });
    if (!src || !tgt) return { ok: false, error: 'Cluster not found.' };

    src.report_ids.forEach(function (rid) {
      if (tgt.report_ids.indexOf(rid) === -1) tgt.report_ids.push(rid);
      var r = state.reports.find(function (x) { return x.id === rid; });
      if (r) r.cluster_id = tgt.id;
    });
    tgt.report_count += src.report_count;
    tgt.unique_reporters += src.unique_reporters;
    tgt.max_risk_score = Math.max(tgt.max_risk_score, src.max_risk_score);
    tgt.indicators = NS.cluster.mergeIndicatorSets(tgt.indicators, src.indicators);
    tgt.last_seen = new Date().toISOString();

    state.clusters = state.clusters.filter(function (c) { return c.id !== sourceId; });
    appendAudit('CLUSTER_MERGED', sourceId + ' -> ' + targetId, rationale.trim(), 'Moved ' + src.report_ids.length + ' report(s) into ' + targetId);
    emit();
    return { ok: true, cluster: tgt };
  }

  function splitReportFromCluster(reportId, rationale) {
    var auth = requireReviewer();
    if (!auth.ok) return auth;
    if (!rationale || !rationale.trim()) return { ok: false, error: 'Provide a written rationale for splitting this report out.' };

    var rpt = state.reports.find(function (r) { return r.id === reportId; });
    if (!rpt) return { ok: false, error: 'Report not found.' };
    var oldClu = state.clusters.find(function (c) { return c.id === rpt.cluster_id; });
    if (!oldClu || oldClu.report_ids.length <= 1) {
      return { ok: false, error: 'This cluster contains only one report and cannot be split further.' };
    }

    oldClu.report_ids = oldClu.report_ids.filter(function (id) { return id !== reportId; });
    oldClu.report_count = Math.max(oldClu.report_ids.length, oldClu.report_count - 1);

    var newId = 'clu-' + uuid().slice(0, 6);
    var now = new Date().toISOString();
    var pk = NS.cluster.computePrimaryKey(rpt.indicators || {}, rpt.redacted_text || '');
    state.clusters.unshift({
      id: newId,
      cluster_key: pk.cluster_key,
      key_type: 'manual_split',
      signal_label: 'Split from ' + oldClu.id + ' — ' + pk.signal_label,
      category: rpt.category,
      report_ids: [rpt.id],
      report_count: 1,
      unique_reporters: 1,
      first_seen: rpt.created_at,
      last_seen: now,
      max_risk_score: rpt.risk_score,
      verdict: rpt.verdict,
      is_public: false,
      indicators: rpt.indicators || { domains: [], urls: [], upis: [], phones: [], skeletons: [] },
      sample_tokens: NS.cluster.getMeaningfulTokens(rpt.redacted_text)
    });
    rpt.cluster_id = newId;

    appendAudit('CLUSTER_SPLIT', oldClu.id + ' -> ' + newId, rationale.trim(), 'Separated report ' + rpt.tracking_code + ' into new cluster.');
    emit();
    return { ok: true, newClusterId: newId };
  }

  function publishAlert(payload) {
    var auth = requireReviewer();
    if (!auth.ok) return auth;

    var clu = state.clusters.find(function (c) { return c.id === payload.clusterId; });
    if (!clu) return { ok: false, error: 'Cluster not found.' };
    if (clu.verdict !== 'confirmed_scam') {
      return { ok: false, error: 'Only clusters with a reviewer verdict of Confirmed Scam can be published as public alerts.' };
    }
    if (!payload.headline || !payload.summary || !payload.rationale) {
      return { ok: false, error: 'Headline, summary, and publication rationale are required.' };
    }
    var needsSecond = payload.severity === 'critical' || !!payload.namesInstitution;
    if (needsSecond && !payload.secondApproverConfirmed) {
      return { ok: false, error: 'Critical or institution-naming alerts require second-reviewer approval before publication.' };
    }

    var user = getCurrentUser();
    var now = new Date().toISOString();
    var defangedList = [];
    (clu.indicators.urls || []).forEach(function (u) { defangedList.push(NS.url.defangUrl(u)); });
    if (!defangedList.length) {
      (clu.indicators.domains || []).forEach(function (d) { defangedList.push(NS.url.defangDomain(d)); });
    }
    (clu.indicators.upis || []).forEach(function (u) { defangedList.push(u); });

    var alert = {
      id: 'alr-' + uuid().slice(0, 6),
      cluster_id: clu.id,
      headline: payload.headline.trim(),
      summary: payload.summary.trim(),
      severity: payload.severity || 'high',
      category: clu.category,
      defanged_indicators: defangedList,
      recommended_actions: (payload.recommendedActions || []).filter(Boolean).length
        ? payload.recommendedActions.filter(Boolean)
        : ['Do not click links or transfer money.', 'Verify independently via official campus channels.'],
      published_by: user ? user.display_name : 'Reviewer',
      approved_by: needsSecond ? 'Suresh Iyer (Second Reviewer)' : (user ? user.display_name : 'Reviewer'),
      published_at: now,
      correction_state: 'active',
      correction_history: []
    };

    clu.is_public = true;
    state.alerts.unshift(alert);
    state.notifications.unshift({
      id: 'ntf-' + uuid().slice(0, 8),
      read: false,
      type: 'alert',
      title: 'Verified alert: ' + alert.headline,
      body: alert.summary.slice(0, 110),
      at: now,
      target_route: 'alerts'
    });
    appendAudit('ALERT_PUBLISHED', alert.id + ' (' + clu.id + ')', payload.rationale.trim(), 'severity=' + alert.severity + (needsSecond ? ', 2nd-reviewer=true' : ''));
    emit();
    return { ok: true, alert: alert };
  }

  function correctOrWithdrawAlert(alertId, mode, note) {
    var auth = requireReviewer();
    if (!auth.ok) return auth;
    if (!note || !note.trim()) return { ok: false, error: 'A correction or withdrawal explanation is required.' };
    var alert = state.alerts.find(function (a) { return a.id === alertId; });
    if (!alert) return { ok: false, error: 'Alert not found.' };
    var user = getCurrentUser();
    var now = new Date().toISOString();
    alert.correction_state = mode === 'withdrawn' ? 'withdrawn' : 'corrected';
    alert.correction_history.push({
      type: alert.correction_state,
      at: now,
      by: user ? user.display_name : 'Reviewer',
      note: note.trim()
    });
    appendAudit(mode === 'withdrawn' ? 'ALERT_WITHDRAWN' : 'ALERT_CORRECTED', alert.id, note.trim(), 'state=' + alert.correction_state);
    state.notifications.unshift({
      id: 'ntf-' + uuid().slice(0, 8),
      read: false,
      type: 'alert',
      title: (mode === 'withdrawn' ? 'Alert withdrawn: ' : 'Alert corrected: ') + alert.headline,
      body: note.trim(),
      at: now,
      target_route: 'alerts'
    });
    emit();
    return { ok: true, alert: alert };
  }

  function markNotificationsRead() {
    state.notifications.forEach(function (n) { n.read = true; });
    emit();
  }

  function resetDemoData() {
    state = buildSeedState();
    emit();
  }

  function verdictLabel(v) {
    switch (v) {
      case 'confirmed_scam': return 'Confirmed Scam';
      case 'suspicious': return 'Suspicious';
      case 'safe': return 'Safe';
      default: return 'Unreviewed';
    }
  }

  function statusLabel(s) {
    switch (s) {
      case 'submitted': return 'Submitted';
      case 'auto_analyzed': return 'Auto-analyzed';
      case 'under_review': return 'Under Review';
      case 'resolved': return 'Resolved';
      default: return 'Submitted';
    }
  }

  NS.store = {
    CATEGORIES: CATEGORIES,
    CHANNELS: CHANNELS,
    categoryLabel: categoryLabel,
    channelLabel: channelLabel,
    verdictLabel: verdictLabel,
    statusLabel: statusLabel,
    getState: getState,
    subscribe: subscribe,
    getCurrentUser: getCurrentUser,
    setRole: setRole,
    signOut: signOut,
    signInEmail: signInEmail,
    updateEmailConnection: updateEmailConnection,
    getEmailPreferences: getEmailPreferences,
    updateEmailPreferences: updateEmailPreferences,
    submitReport: submitReport,
    toggleSaveReport: toggleSaveReport,
    isReportSaved: isReportSaved,
    findReportByTrackingCode: findReportByTrackingCode,
    setVerdict: setVerdict,
    mergeClusters: mergeClusters,
    splitReportFromCluster: splitReportFromCluster,
    publishAlert: publishAlert,
    correctOrWithdrawAlert: correctOrWithdrawAlert,
    markNotificationsRead: markNotificationsRead,
    resetDemoData: resetDemoData
  };
})(window);
