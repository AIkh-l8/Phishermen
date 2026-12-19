/* ==========================================================================
   Phishermen — Sensitive Data Detection & Authoritative Redaction
   Pure module (no DOM). Matches Section 5.2, 6.1, 11.1, 11.3, 14.3.
   ========================================================================== */
(function (root) {
  'use strict';

  var NS = root.Phishermen = root.Phishermen || {};

  var PATTERNS = [
    {
      type: 'otp',
      label: 'OTP / verification code',
      regex: /\b(otp|one[- ]time[- ]?pass(?:word|code)?|verification code|auth code)\s*(?:is|:|=|-)?\s*(\d{4,8})\b/gi,
      mask: function (full, prefix) { return prefix + ' [REDACTED-OTP]'; }
    },
    {
      type: 'password',
      label: 'Password or PIN',
      regex: /\b(password|passwd|pwd|mpin|upi\s*pin|atm\s*pin|pin)\s*(?:is|:|=|-)\s*([^\s,;]{3,40})/gi,
      mask: function (full, prefix) { return prefix + ': [REDACTED-SECRET]'; }
    },
    {
      type: 'cvv',
      label: 'Card CVV',
      regex: /\b(cvv|cvc|security code)\s*(?:is|:|=|-)?\s*(\d{3,4})\b/gi,
      mask: function (full, prefix) { return prefix + ' [REDACTED-CVV]'; }
    },
    {
      type: 'card',
      label: 'Payment card number',
      regex: /\b(?:\d{4}[ -]?){3}\d{3,4}\b/g,
      validate: function (match) {
        var digits = match.replace(/\D/g, '');
        return digits.length >= 13 && digits.length <= 19;
      },
      mask: function () { return '[REDACTED-CARD]'; }
    },
    {
      type: 'pan',
      label: 'PAN number',
      regex: /\b[A-Z]{5}\d{4}[A-Z]\b/g,
      mask: function () { return '[REDACTED-PAN]'; }
    },
    {
      type: 'aadhaar',
      label: 'Aadhaar number',
      regex: /\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b/g,
      mask: function () { return '[REDACTED-AADHAAR]'; }
    },
    {
      type: 'bank_account',
      label: 'Bank account number',
      regex: /\b(a\/c|acct|account(?:\s*no|\s*number)?)\s*(?:is|:|=|-|#)?\s*(\d{9,18})\b/gi,
      mask: function (full, prefix) { return prefix + ' [REDACTED-ACCOUNT]'; }
    }
  ];

  function detectSensitive(text) {
    var src = typeof text === 'string' ? text : '';
    if (!src) return [];
    var found = [];
    PATTERNS.forEach(function (p) {
      var re = new RegExp(p.regex.source, p.regex.flags);
      var m;
      var count = 0;
      while ((m = re.exec(src)) !== null) {
        if (p.validate && !p.validate(m[0])) continue;
        count++;
        if (m.index === re.lastIndex) re.lastIndex++;
      }
      if (count > 0) {
        found.push({ type: p.type, label: p.label, count: count });
      }
    });
    return found;
  }

  function redactSensitive(text) {
    var out = typeof text === 'string' ? text : '';
    var removed = [];

    PATTERNS.forEach(function (p) {
      var count = 0;
      out = out.replace(new RegExp(p.regex.source, p.regex.flags), function () {
        var args = Array.prototype.slice.call(arguments);
        var match = args[0];
        if (p.validate && !p.validate(match)) return match;
        count++;
        return p.mask.apply(null, args);
      });
      if (count > 0) {
        removed.push({ type: p.type, label: p.label, count: count });
      }
    });

    return {
      redactedText: out,
      removed: removed,
      wasRedacted: removed.length > 0
    };
  }

  function maskForPublicDisplay(text) {
    var res = redactSensitive(text);
    // Also mask personal phone/email in public-safe preview if needed
    var publicSafe = res.redactedText
      .replace(/\b([a-zA-Z0-9._%+-]{2})[a-zA-Z0-9._%+-]*@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/g, '$1***@$2');
    return publicSafe;
  }

  NS.redact = {
    detectSensitive: detectSensitive,
    redactSensitive: redactSensitive,
    maskForPublicDisplay: maskForPublicDisplay
  };
})(window);
