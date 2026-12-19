/* ==========================================================================
   Phishermen — URL Normalization, Validation, Defanging & Indicator Hashing
   Pure module (no DOM). Matches Section 5.1, 5.3, 6.1, 7.2, 14.3.
   ========================================================================== */
(function (root) {
  'use strict';

  var NS = root.Phishermen = root.Phishermen || {};

  var FORBIDDEN_SCHEMES = ['javascript:', 'data:', 'file:', 'vbscript:', 'blob:', 'about:', 'chrome:'];

  var OFFICIAL_ALLOWLIST = [
    'cybercrime.gov.in',
    'nic.in',
    'gov.in',
    'ac.in',
    'edu.in',
    'edu',
    'ugc.gov.in',
    'aicte-india.org',
    'scholarships.gov.in',
    'campus.edu.in'
  ];

  var SHORTENERS = [
    'bit.ly', 'tinyurl.com', 't.co', 'cutt.ly', 'rb.gy',
    'is.gd', 'shorturl.at', 'ow.ly', 'tiny.cc', 'goo.gl', 'buff.ly', 'rebrand.ly'
  ];

  var RISKY_TLDS = [
    '.xyz', '.top', '.click', '.tk', '.ml', '.ga', '.cf', '.gq',
    '.zip', '.mov', '.shop', '.buzz', '.work', '.loan', '.rest',
    '.online', '.site', '.support', '.verify', '.vip', '.cfd', '.sbs'
  ];

  var CONFIRMED_MALICIOUS_DOMAINS = [
    'campus-fees-verify.xyz',
    'exam-result-portal.click',
    'stipend-claim-now.top',
    'internship-onboarding-fee.site',
    'placement-fasttrack.online',
    'kyc-campus-refund.xyz'
  ];

  var CONFIRMED_MALICIOUS_UPI = [
    'campusfees.verify@oksbi',
    'internreg2026@ybl',
    'stipend.refund@paytm',
    'examcell.urgent@ibl'
  ];

  var CONFIRMED_MALICIOUS_PHONES = [
    '+919800011223',
    '+919876500111',
    '+919111222334'
  ];

  var HOMOGLYPH_MAP = {
    '0': 'o', '1': 'l', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's',
    '\u0430': 'a', '\u0435': 'e', '\u043e': 'o', '\u0440': 'p', '\u0441': 'c',
    '\u0445': 'x', '\u0443': 'y', '\u0456': 'i', '\u03bf': 'o', '\u03b1': 'a'
  };

  function normalizeText(input) {
    if (typeof input !== 'string') return '';
    // Unicode NFKC normalization, preserve line breaks, strip dangerous control chars
    return input
      .normalize('NFKC')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .trim();
  }

  function hashString(str) {
    // Deterministic 64-bit-like hex hash (two FNV-1a lanes) — synchronous & pure JS
    var h1 = 0x811c9dc5;
    var h2 = 0x01000193;
    var s = normalizeText(String(str)).toLowerCase();
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 ^= (c + i) & 0xff;
      h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }
    return ('00000000' + h1.toString(16)).slice(-8) + ('00000000' + h2.toString(16)).slice(-8);
  }

  function validateUrl(rawUrl) {
    var trimmed = normalizeText(rawUrl);
    if (!trimmed) return { valid: true, empty: true, normalized: '', error: null };
    if (trimmed.length > 2048) {
      return { valid: false, empty: false, normalized: '', error: 'URL must be 2,048 characters or fewer.' };
    }
    var lower = trimmed.toLowerCase();
    for (var i = 0; i < FORBIDDEN_SCHEMES.length; i++) {
      if (lower.indexOf(FORBIDDEN_SCHEMES[i]) === 0) {
        return {
          valid: false,
          empty: false,
          normalized: '',
          error: 'Unsupported URL scheme (' + FORBIDDEN_SCHEMES[i] + '). Only HTTP and HTTPS links are allowed.'
        };
      }
    }
    // Check for any other non-http scheme like ftp:, mailto:, tel:
    var schemeMatch = lower.match(/^([a-z][a-z0-9+.-]*):/);
    if (schemeMatch && schemeMatch[1] !== 'http' && schemeMatch[1] !== 'https') {
      return {
        valid: false,
        empty: false,
        normalized: '',
        error: 'Unsupported URL scheme (' + schemeMatch[1] + ':). Only HTTP and HTTPS links are allowed.'
      };
    }

    var candidate = schemeMatch ? trimmed : 'https://' + trimmed;
    try {
      var parsed = new URL(candidate);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return { valid: false, empty: false, normalized: '', error: 'Only HTTP and HTTPS URLs are accepted.' };
      }
      if (!parsed.hostname || (parsed.hostname.indexOf('.') === -1 && !isIpAddress(parsed.hostname))) {
        return { valid: false, empty: false, normalized: '', error: 'Enter a valid web address including a domain (e.g., example.com).' };
      }
      return {
        valid: true,
        empty: false,
        normalized: parsed.href,
        protocol: parsed.protocol,
        hostname: parsed.hostname.toLowerCase(),
        hasAtSymbol: trimmed.indexOf('@') !== -1,
        pathname: parsed.pathname || '/',
        error: null
      };
    } catch (e) {
      return { valid: false, empty: false, normalized: '', error: 'Could not parse that URL. Check for spaces or typos.' };
    }
  }

  function isIpAddress(host) {
    return /^(\d{1,3}\.){3}\d{1,3}$/.test(host) || /^\[[0-9a-fA-F:]+\]$/.test(host);
  }

  function defangUrl(rawUrl) {
    var s = normalizeText(String(rawUrl || ''));
    if (!s) return '';
    // Replace scheme
    s = s.replace(/^https:\/\//i, 'hxxps://').replace(/^http:\/\//i, 'hxxp://');
    // If no scheme, handle bare domain
    if (!/^hxxps?:\/\//i.test(s)) {
      s = s.replace(/\./g, '[.]');
      return s;
    }
    var protoEnd = s.indexOf('://') + 3;
    var rest = s.slice(protoEnd);
    var slashIdx = rest.search(/[/?#]/);
    var host = slashIdx === -1 ? rest : rest.slice(0, slashIdx);
    var tail = slashIdx === -1 ? '' : rest.slice(slashIdx);
    return s.slice(0, protoEnd) + host.replace(/\./g, '[.]') + tail;
  }

  function defangDomain(domain) {
    return String(domain || '').toLowerCase().replace(/\./g, '[.]');
  }

  function domainSkeleton(domain) {
    var d = String(domain || '').toLowerCase().replace(/^www\./, '');
    var out = '';
    for (var i = 0; i < d.length; i++) {
      var ch = d[i];
      out += HOMOGLYPH_MAP[ch] || ch;
    }
    return out.replace(/-/g, '');
  }

  function isAllowlistedDomain(hostname) {
    var h = String(hostname || '').toLowerCase().replace(/^www\./, '');
    for (var i = 0; i < OFFICIAL_ALLOWLIST.length; i++) {
      var a = OFFICIAL_ALLOWLIST[i];
      if (h === a || h.endsWith('.' + a)) return true;
    }
    return false;
  }

  function isShortener(hostname) {
    var h = String(hostname || '').toLowerCase().replace(/^www\./, '');
    return SHORTENERS.indexOf(h) !== -1;
  }

  function hasRiskyTld(hostname) {
    var h = String(hostname || '').toLowerCase();
    for (var i = 0; i < RISKY_TLDS.length; i++) {
      if (h.endsWith(RISKY_TLDS[i])) return RISKY_TLDS[i];
    }
    return null;
  }

  function isKnownMaliciousDomain(hostname) {
    var h = String(hostname || '').toLowerCase().replace(/^www\./, '');
    return CONFIRMED_MALICIOUS_DOMAINS.indexOf(h) !== -1;
  }

  function isKnownMaliciousUpi(upi) {
    return CONFIRMED_MALICIOUS_UPI.indexOf(String(upi || '').toLowerCase().trim()) !== -1;
  }

  function isKnownMaliciousPhone(phone) {
    var norm = normalizePhone(phone);
    return CONFIRMED_MALICIOUS_PHONES.indexOf(norm) !== -1;
  }

  function normalizePhone(raw) {
    var digits = String(raw || '').replace(/\D/g, '');
    if (digits.length === 10) return '+91' + digits;
    if (digits.length === 12 && digits.indexOf('91') === 0) return '+' + digits;
    if (digits.length >= 10) return '+' + digits;
    return digits;
  }

  function extractIndicators(text, explicitUrl) {
    var normalized = normalizeText(text || '');
    var urls = [];
    var domains = [];
    var upis = [];
    var phones = [];
    var emails = [];

    function pushUnique(arr, val) {
      if (val && arr.indexOf(val) === -1) arr.push(val);
    }

    // Explicit URL field
    if (explicitUrl) {
      var v = validateUrl(explicitUrl);
      if (v.valid && !v.empty) {
        pushUnique(urls, v.normalized);
        pushUnique(domains, v.hostname);
      }
    }

    // Extract URLs from text
    var urlRegex = /(?:https?:\/\/|www\.)[^\s<>"')\]}]+/gi;
    var matches = normalized.match(urlRegex) || [];
    matches.forEach(function (m) {
      var cleaned = m.replace(/[.,;:!?)]+$/, '');
      var v2 = validateUrl(cleaned);
      if (v2.valid && !v2.empty) {
        pushUnique(urls, v2.normalized);
        pushUnique(domains, v2.hostname);
      }
    });

    // Extract UPI payment handles (strict known provider suffixes or payment handle patterns)
    var upiRegex = /\b[a-zA-Z0-9._-]{2,64}@(oksbi|okaxis|okicici|okhdfcbank|ybl|ibl|axl|paytm|upi|apl|fbl|kotak|sbi|icici|hdfc|barodampay|axisb|jupiteraxis|sliceaxis|postbank|airtel|freecharge)\b/gi;
    var upiMatches = normalized.match(upiRegex) || [];
    upiMatches.forEach(function (u) {
      pushUnique(upis, u.toLowerCase());
    });

    // Extract email addresses (excluding UPI handles already captured)
    var emailRegex = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;
    var emailMatches = normalized.match(emailRegex) || [];
    emailMatches.forEach(function (e) {
      pushUnique(emails, e.toLowerCase());
    });

    // Extract phone numbers (+91 / 10-digit Indian mobile style & international)
    var phoneRegex = /(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g;
    var phoneMatches = normalized.match(phoneRegex) || [];
    phoneMatches.forEach(function (p) {
      var np = normalizePhone(p);
      if (np.length >= 11) pushUnique(phones, np);
    });

    return {
      urls: urls,
      domains: domains,
      upis: upis,
      phones: phones,
      emails: emails,
      domainHashes: domains.map(hashString),
      urlHashes: urls.map(hashString),
      skeletons: domains.map(domainSkeleton)
    };
  }

  function levenshtein(a, b) {
    a = String(a || '');
    b = String(b || '');
    var m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    var dp = [];
    for (var i = 0; i <= m; i++) {
      dp[i] = [i];
    }
    for (var j = 0; j <= n; j++) dp[0][j] = j;
    for (var i2 = 1; i2 <= m; i2++) {
      for (var j2 = 1; j2 <= n; j2++) {
        var cost = a[i2 - 1] === b[j2 - 1] ? 0 : 1;
        dp[i2][j2] = Math.min(dp[i2 - 1][j2] + 1, dp[i2][j2 - 1] + 1, dp[i2 - 1][j2 - 1] + cost);
      }
    }
    return dp[m][n];
  }

  function detectLookalike(hostname) {
    var h = String(hostname || '').toLowerCase().replace(/^www\./, '');
    if (isAllowlistedDomain(h)) return null;
    var skel = domainSkeleton(h);
    var base = h.split('.')[0];
    var skelBase = domainSkeleton(base);

    var brandTargets = [
      'google', 'microsoft', 'linkedin', 'internshala', 'unstop',
      'naukri', 'scholarships', 'digilocker', 'paytm', 'phonepe',
      'razorpay', 'campus', 'university', 'examination', 'aicte',
      'icici', 'hdfcbank', 'sbi', 'onlinesbi'
    ];

    for (var i = 0; i < brandTargets.length; i++) {
      var target = brandTargets[i];
      if (base !== target && (skelBase === target || (skelBase.length >= 5 && levenshtein(skelBase, target) <= 1))) {
        return { matched: target, reason: 'looks similar to "' + target + '"' };
      }
      if (base.indexOf(target) !== -1 && /(verify|login|secure|portal|fee|claim|refund|result|auth|update|pay|urgent|bonus)/.test(h)) {
        return { matched: target, reason: 'combines "' + target + '" with urgent account/payment keywords' };
      }
    }

    // Check punycode / IDN
    if (h.indexOf('xn--') !== -1) {
      return { matched: 'punycode', reason: 'uses internationalized punycode characters that can imitate familiar domains' };
    }
    // Check excessive hyphens / subdomains
    var parts = h.split('.');
    if (parts.length >= 4) {
      return { matched: 'subdomain', reason: 'uses unusually deep subdomains to obscure the real destination domain' };
    }
    if ((skel.match(/-/g) || []).length >= 2 || (h.match(/-/g) || []).length >= 3) {
      return { matched: 'hyphens', reason: 'uses excessive hyphens typical of throwaway lookalike domains' };
    }
    return null;
  }

  NS.url = {
    normalizeText: normalizeText,
    hashString: hashString,
    validateUrl: validateUrl,
    defangUrl: defangUrl,
    defangDomain: defangDomain,
    domainSkeleton: domainSkeleton,
    isAllowlistedDomain: isAllowlistedDomain,
    isShortener: isShortener,
    hasRiskyTld: hasRiskyTld,
    isKnownMaliciousDomain: isKnownMaliciousDomain,
    isKnownMaliciousUpi: isKnownMaliciousUpi,
    isKnownMaliciousPhone: isKnownMaliciousPhone,
    isIpAddress: isIpAddress,
    normalizePhone: normalizePhone,
    extractIndicators: extractIndicators,
    detectLookalike: detectLookalike,
    OFFICIAL_ALLOWLIST: OFFICIAL_ALLOWLIST
  };
})(window);
