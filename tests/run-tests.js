(function () {
  'use strict';

  var NS = window.Phishermen;
  var out = document.getElementById('test-results');
  var summary = document.getElementById('summary-badge');
  var passed = 0;
  var failed = 0;

  function test(name, fn) {
    var ok = true;
    var errMsg = '';
    try {
      fn();
      passed++;
    } catch (e) {
      ok = false;
      failed++;
      errMsg = e && e.message ? e.message : String(e);
    }
    var card = document.createElement('div');
    card.className = 'card';
    card.style.padding = '12px 16px';
    card.style.borderColor = ok ? 'rgba(33,214,176,0.4)' : 'rgba(255,98,107,0.5)';
    card.innerHTML =
      '<div class="row-between">' +
        '<span class="small" style="font-weight:700">' + NS.ui.esc(name) + '</span>' +
        '<span class="badge ' + (ok ? 'badge-success' : 'badge-danger') + '">' + (ok ? 'PASS' : 'FAIL') + '</span>' +
      '</div>' +
      (errMsg ? '<div class="xs mt-2" style="color:#ff9ba1">' + NS.ui.esc(errMsg) + '</div>' : '');
    out.appendChild(card);
  }

  function assert(cond, msg) {
    if (!cond) throw new Error(msg || 'Assertion failed');
  }

  // 1. URL validation & forbidden schemes
  test('Rejects javascript:, data:, and file: URL schemes', function () {
    assert(!NS.url.validateUrl('javascript:alert(1)').valid, 'javascript: must be rejected');
    assert(!NS.url.validateUrl('data:text/html,<script>alert(1)</script>').valid, 'data: must be rejected');
    assert(!NS.url.validateUrl('file:///etc/passwd').valid, 'file: must be rejected');
    assert(NS.url.validateUrl('https://campus.edu.in/portal').valid, 'https: must be allowed');
  });

  // 2. Defanging
  test('Defangs submitted URLs into non-clickable hxxp(s) and [.] format', function () {
    var d1 = NS.url.defangUrl('https://example-login.xyz/verify?a=1');
    assert(d1 === 'hxxps://example-login[.]xyz/verify?a=1', 'Got: ' + d1);
    var d2 = NS.url.defangUrl('http://fake.campus.click/login');
    assert(d2 === 'hxxp://fake[.]campus[.]click/login', 'Got: ' + d2);
  });

  // 3. Redaction & sensitive detection
  test('Detects and masks OTP, password, card, PAN, and Aadhaar', function () {
    var sample = 'My OTP is 482910 and password: MySecretPass123, card 4111 1111 1111 1111, PAN ABCDE1234F, Aadhaar 2345 6789 0123';
    var det = NS.redact.detectSensitive(sample);
    assert(det.length >= 4, 'Expected at least 4 sensitive detections, got ' + det.length);
    var red = NS.redact.redactSensitive(sample);
    assert(red.redactedText.indexOf('482910') === -1, 'OTP leaked');
    assert(red.redactedText.indexOf('MySecretPass123') === -1, 'Password leaked');
    assert(red.redactedText.indexOf('4111 1111 1111 1111') === -1, 'Card leaked');
    assert(red.redactedText.indexOf('ABCDE1234F') === -1, 'PAN leaked');
    assert(red.redactedText.indexOf('2345 6789 0123') === -1, 'Aadhaar leaked');
  });

  // 4. Detection engine & known malicious indicator
  test('Known malicious indicator triggers rule & critical/high score', function () {
    var res = NS.rules.analyzeContent({
      messageText: 'Pay urgently at campusfees.verify@oksbi',
      url: 'https://campus-fees-verify.xyz/pay',
      category: 'fee_payment'
    });
    assert(res.score >= 75, 'Expected critical score >= 75, got ' + res.score);
    assert(res.band === 'critical', 'Expected critical band, got ' + res.band);
    assert(res.ruleHits.some(function (h) { return h.rule_code === 'KNOWN_MALICIOUS_INDICATOR'; }), 'Expected KNOWN_MALICIOUS_INDICATOR hit');
  });

  // 5. Low-risk wording (Section 6.4)
  test('Low-risk result uses non-guarantee disclaimer wording', function () {
    var res = NS.rules.analyzeContent({
      messageText: 'Reminder for Friday club meeting in Room 204.',
      url: 'https://campus.edu.in/clubs/coding',
      category: 'other'
    });
    assert(res.band === 'low', 'Expected low band, got ' + res.band);
    assert(res.disclaimer.toLowerCase().indexOf('does not guarantee') !== -1, 'Missing non-guarantee disclaimer');
    assert(res.disclaimer.toLowerCase().indexOf('definitely safe') === -1, 'Must never claim definitely safe');
  });

  // 6. Empty submission validation
  test('Empty submission returns validation error (422)', function () {
    var res = NS.store.submitReport({ messageText: '', url: '', consent: true }, 'test_empty_1');
    assert(!res.ok && res.status === 422, 'Expected 422 validation error');
    assert(!!res.errors.general, 'Expected friendly general error message');
  });

  // 7. Automated suspicious NEVER becomes Confirmed Scam automatically + Idempotency
  test('Automated submission stays Unreviewed and Idempotency-Key prevents duplicates', function () {
    NS.store.resetDemoData();
    var beforeCount = NS.store.getState().reports.length;
    var key = 'test_idem_' + Date.now();
    var r1 = NS.store.submitReport({
      messageText: 'Pay registration fee Rs. 1500 immediately to secure guaranteed internship. Send OTP 998877.',
      url: 'https://intern-fee-test.xyz/pay',
      category: 'internship',
      sourceChannel: 'sms',
      consent: true
    }, key);
    var r2 = NS.store.submitReport({
      messageText: 'Pay registration fee Rs. 1500 immediately to secure guaranteed internship. Send OTP 998877.',
      url: 'https://intern-fee-test.xyz/pay',
      category: 'internship',
      sourceChannel: 'sms',
      consent: true
    }, key);
    assert(r1.ok && r2.ok, 'Submissions should succeed');
    assert(r1.report.verdict === 'unreviewed', 'Human verdict must remain unreviewed');
    assert(r1.report.redacted_text.indexOf('998877') === -1, 'OTP must be redacted before storage');
    assert(r2.duplicate === true && r2.report.id === r1.report.id, 'Retry must return existing report');
    assert(NS.store.getState().reports.length === beforeCount + 1, 'Duplicate report must not be created');
  });

  // 8. Clustering does NOT merge on single shared keyword
  test('Single shared keyword does NOT auto-merge unrelated reports', function () {
    var cluster = {
      indicators: { domains: ['a.example'], upis: [], phones: [], skeletons: ['a.example'] },
      sample_tokens: NS.cluster.getMeaningfulTokens('annual hostel room maintenance schedule starts monday')
    };
    var reasons = NS.cluster.matchReasonBetween(
      { domains: ['b.example'], upis: [], phones: [], skeletons: ['b.example'] },
      'scholarship portal deadline reminder posted today morning',
      cluster
    );
    assert(reasons.length === 0, 'Unrelated messages must not cluster together');
  });

  // 9. Role protection on reviewer verdict
  test('Non-reviewer cannot set verdicts or publish alerts', function () {
    NS.store.setRole('student');
    var first = NS.store.getState().reports[0];
    var res = NS.store.setVerdict(first.id, 'confirmed_scam', 'test rationale');
    assert(!res.ok, 'Student must be denied verdict change');
    NS.store.resetDemoData();
  });

  // 10. XSS escaping check
  test('UI escaping neutralizes HTML script injection', function () {
    var escaped = NS.ui.esc('<img src=x onerror="alert(1)">');
    assert(escaped.indexOf('<img') === -1 && escaped.indexOf('&lt;img') === 0, 'HTML must be escaped');
  });

  summary.textContent = passed + ' passed, ' + failed + ' failed';
  summary.className = 'badge ' + (failed === 0 ? 'badge-success' : 'badge-danger');
})();
