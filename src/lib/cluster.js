/* ==========================================================================
   Phishermen — Deterministic Clustering & Duplicate Detection
   Pure module (no DOM). Matches Section 7.1–7.5, 14.3, 16.2.
   A single shared keyword NEVER merges reports automatically.
   ========================================================================== */
(function (root) {
  'use strict';

  var NS = root.Phishermen = root.Phishermen || {};

  var STOP_WORDS = {
    the: 1, and: 1, for: 1, with: 1, you: 1, your: 1, this: 1, that: 1,
    from: 1, are: 1, was: 1, were: 1, will: 1, have: 1, has: 1, had: 1,
    not: 1, but: 1, all: 1, any: 1, can: 1, our: 1, out: 1, get: 1, now: 1,
    here: 1, please: 1, dear: 1, student: 1, students: 1, message: 1,
    link: 1, click: 1, https: 1, http: 1, www: 1, com: 1
  };

  function getMeaningfulTokens(text) {
    var norm = NS.url.normalizeText(text || '').toLowerCase()
      .replace(/https?:\/\/\S+/g, ' ')
      .replace(/\[redacted-[a-z]+\]/gi, ' ')
      .replace(/[^a-z0-9\s]/g, ' ');
    var raw = norm.split(/\s+/);
    var seen = {};
    var tokens = [];
    raw.forEach(function (t) {
      if (t.length >= 3 && !STOP_WORDS[t] && !seen[t]) {
        seen[t] = 1;
        tokens.push(t);
      }
    });
    return tokens.sort();
  }

  function computeTextFingerprint(text) {
    var tokens = getMeaningfulTokens(text);
    if (tokens.length < 5) return null;
    return {
      tokens: tokens,
      hash: NS.url.hashString(tokens.slice(0, 12).join('|'))
    };
  }

  function tokenJaccard(a, b) {
    if (!a || !b || !a.length || !b.length) return 0;
    var setA = {};
    a.forEach(function (t) { setA[t] = 1; });
    var intersect = 0;
    b.forEach(function (t) { if (setA[t]) intersect++; });
    var union = a.length + b.length - intersect;
    return union === 0 ? 0 : intersect / union;
  }

  function computePrimaryKey(indicators, text) {
    // Priority: exact domain hash > UPI handle > phone > normalized text fingerprint
    if (indicators.domains && indicators.domains.length) {
      var dom = indicators.domains.slice().sort()[0];
      return {
        cluster_key: 'dom_' + NS.url.hashString(dom),
        key_type: 'domain_hash',
        signal_label: 'Domain: ' + NS.url.defangDomain(dom)
      };
    }
    if (indicators.upis && indicators.upis.length) {
      var upi = indicators.upis.slice().sort()[0];
      return {
        cluster_key: 'upi_' + NS.url.hashString(upi),
        key_type: 'upi_handle',
        signal_label: 'UPI handle: ' + upi
      };
    }
    if (indicators.phones && indicators.phones.length) {
      var ph = indicators.phones.slice().sort()[0];
      return {
        cluster_key: 'ph_' + NS.url.hashString(ph),
        key_type: 'phone_number',
        signal_label: 'Phone: ' + ph
      };
    }
    var fp = computeTextFingerprint(text);
    if (fp) {
      return {
        cluster_key: 'txt_' + fp.hash,
        key_type: 'text_fingerprint',
        signal_label: 'Normalized text fingerprint (' + fp.tokens.length + ' unique terms)'
      };
    }
    return {
      cluster_key: 'solo_' + NS.url.hashString(text + '_' + Math.random()),
      key_type: 'standalone',
      signal_label: 'Standalone report (no shared strong indicator yet)'
    };
  }

  function matchReasonBetween(reportIndicators, reportText, cluster) {
    var reasons = [];
    var ci = cluster.indicators || { domains: [], upis: [], phones: [], skeletons: [] };

    // 1. Domain exact hash match
    (reportIndicators.domains || []).forEach(function (d) {
      if ((ci.domains || []).indexOf(d) !== -1) {
        reasons.push('Same normalized domain: ' + NS.url.defangDomain(d));
      } else {
        // 2. Lookalike skeleton match (non-allowlisted only, >= 6 chars)
        var skel = NS.url.domainSkeleton(d);
        if (!NS.url.isAllowlistedDomain(d) && skel.length >= 6 && (ci.skeletons || []).indexOf(skel) !== -1) {
          reasons.push('Matching domain lookalike skeleton: ' + NS.url.defangDomain(d));
        }
      }
    });

    // 3. UPI handle match
    (reportIndicators.upis || []).forEach(function (u) {
      if ((ci.upis || []).indexOf(u) !== -1) {
        reasons.push('Same UPI payment handle: ' + u);
      }
    });

    // 4. Phone number match
    (reportIndicators.phones || []).forEach(function (p) {
      if ((ci.phones || []).indexOf(p) !== -1) {
        reasons.push('Same normalized phone number: ' + p);
      }
    });

    // 5. Text fingerprint similarity (requires >= 6 meaningful tokens & Jaccard >= 0.65)
    if (!reasons.length && cluster.sample_tokens && cluster.sample_tokens.length >= 6) {
      var rt = getMeaningfulTokens(reportText);
      if (rt.length >= 6) {
        var sim = tokenJaccard(rt, cluster.sample_tokens);
        if (sim >= 0.65) {
          reasons.push('High normalized text similarity (' + Math.round(sim * 100) + '%)');
        }
      }
    }

    return reasons;
  }

  function findBestCluster(clusters, report) {
    var best = null;
    var bestReasons = [];
    (clusters || []).forEach(function (c) {
      var reasons = matchReasonBetween(report.indicators || {}, report.redacted_text || '', c);
      if (reasons.length > bestReasons.length) {
        best = c;
        bestReasons = reasons;
      }
    });
    return best ? { cluster: best, reasons: bestReasons } : null;
  }

  function mergeUnique(arrA, arrB) {
    var out = (arrA || []).slice();
    (arrB || []).forEach(function (item) {
      if (out.indexOf(item) === -1) out.push(item);
    });
    return out;
  }

  function mergeIndicatorSets(a, b) {
    a = a || {};
    b = b || {};
    return {
      domains: mergeUnique(a.domains, b.domains),
      urls: mergeUnique(a.urls, b.urls),
      upis: mergeUnique(a.upis, b.upis),
      phones: mergeUnique(a.phones, b.phones),
      skeletons: mergeUnique(a.skeletons, b.skeletons)
    };
  }

  NS.cluster = {
    getMeaningfulTokens: getMeaningfulTokens,
    computeTextFingerprint: computeTextFingerprint,
    tokenJaccard: tokenJaccard,
    computePrimaryKey: computePrimaryKey,
    matchReasonBetween: matchReasonBetween,
    findBestCluster: findBestCluster,
    mergeIndicatorSets: mergeIndicatorSets
  };
})(window);
