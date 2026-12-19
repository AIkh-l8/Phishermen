/* ==========================================================================
   Phishermen — Deterministic Rule Engine & Risk Assessment
   Pure module (no DOM). Matches Section 6.1–6.4, 14.3, 16.2.
   IMPORTANT: Automated score & band are STRICTLY separate from human verdict.
   ========================================================================== */
(function (root) {
  'use strict';

  var NS = root.Phishermen = root.Phishermen || {};

  var RULES = [
    {
      code: 'KNOWN_MALICIOUS_INDICATOR',
      severity: 'critical',
      weight: 60,
      title: 'Matches a verified campus scam indicator',
      explain: function (hits) {
        return 'This message contains a normalized indicator (' + hits.join(', ') + ') previously confirmed by campus reviewers in a verified scam alert.';
      },
      test: function (ctx) {
        var matched = [];
        ctx.indicators.domains.forEach(function (d) {
          if (NS.url.isKnownMaliciousDomain(d)) matched.push(NS.url.defangDomain(d));
        });
        ctx.indicators.upis.forEach(function (u) {
          if (NS.url.isKnownMaliciousUpi(u)) matched.push(u);
        });
        ctx.indicators.phones.forEach(function (p) {
          if (NS.url.isKnownMaliciousPhone(p)) matched.push(p);
        });
        return matched.length ? matched : false;
      }
    },
    {
      code: 'CREDENTIAL_OR_SECRET_REQUEST',
      severity: 'critical',
      weight: 42,
      title: 'Requests OTP, password, PIN, or identity secret',
      explain: function () {
        return 'Legitimate campus offices, banks, and recruiters never ask for your OTP, password, UPI PIN, CVV, Aadhaar, or PAN via message links.';
      },
      test: function (ctx) {
        return /\b(send|share|enter|verify|submit|confirm|type|reply)\b.{0,30}\b(otp|one[- ]time|password|passcode|pin|mpin|cvv|card\s*(?:number|details)|aadhaar|pan\s*card|bank\s*login)\b/i.test(ctx.lowerText) ||
               /\b(otp|password|upi\s*pin|cvv)\s*(is|required|immediately|now)\b/i.test(ctx.lowerText);
      }
    },
    {
      code: 'REMOTE_ACCESS_REQUEST',
      severity: 'critical',
      weight: 45,
      title: 'Asks to install remote-access software',
      explain: function () {
        return 'Scammers commonly ask students to install apps like AnyDesk, TeamViewer, or RustDesk to hijack phones or bank accounts.';
      },
      test: function (ctx) {
        return /\b(anydesk|teamviewer|rustdesk|quicksupport|screen\s*share|remote\s*access)\b/i.test(ctx.lowerText);
      }
    },
    {
      code: 'UPFRONT_PAYMENT_REQUEST',
      severity: 'high',
      weight: 34,
      title: 'Requests an upfront payment or registration fee',
      explain: function () {
        return 'Genuine internships, placements, scholarships, and refunds do not require upfront fees, security deposits, or transfers to personal UPI handles.';
      },
      test: function (ctx) {
        var feePattern = /\b(registration\s*fee|security\s*deposit|processing\s*fee|refundable\s*(?:fee|deposit)|onboarding\s*fee|seat\s*booking|pay\s*(?:rs\.?|inr|₹)?\s*\d{2,6}|transfer\s*(?:now|immediately)|training\s*fee|certificate\s*fee|unlock\s*(?:your\s*)?(?:stipend|refund|prize))\b/i;
        var hasCurrency = /(₹|rs\.?|inr)\s*\d{2,6}/i.test(ctx.lowerText) && /\b(pay|send|deposit|fee|charge|transfer|upi)\b/i.test(ctx.lowerText);
        return feePattern.test(ctx.lowerText) || hasCurrency;
      }
    },
    {
      code: 'PAYMENT_HANDLE_PRESENT',
      severity: 'medium',
      weight: 18,
      title: 'Contains a direct UPI payment handle',
      explain: function (handles) {
        return 'Found UPI handle (' + handles.join(', ') + '). Verify that any payment destination matches an official institutional portal, not an individual handle.';
      },
      test: function (ctx) {
        return ctx.indicators.upis.length ? ctx.indicators.upis : false;
      }
    },
    {
      code: 'URGENCY_AND_COERCION',
      severity: 'medium',
      weight: 20,
      title: 'Uses urgent deadlines or threat language',
      explain: function () {
        return 'Artificial countdowns ("within 2 hours", "today only") and threats of account suspension or exam disqualification pressure victims to act without verifying.';
      },
      test: function (ctx) {
        return /\b(urgent|immediately|right\s*now|within\s*\d+\s*(?:min|mins|minutes|hr|hrs|hours)|last\s*chance|final\s*(?:warning|notice|reminder)|expir(?:es|ing)\s*(?:today|soon|tonight)|account\s*(?:will\s*be\s*)?(?:suspended|blocked|deactivated|deleted)|disqualif(?:y|ied)|debarred|blacklisted|act\s*fast|limited\s*slots?)\b/i.test(ctx.lowerText);
      }
    },
    {
      code: 'LOOKALIKE_DOMAIN',
      severity: 'high',
      weight: 34,
      title: 'Suspicious or lookalike web domain',
      explain: function (detail) {
        return 'The domain ' + detail + '. Verify the exact spelling against your institution’s official bookmark.';
      },
      test: function (ctx) {
        for (var i = 0; i < ctx.indicators.domains.length; i++) {
          var d = ctx.indicators.domains[i];
          var hit = NS.url.detectLookalike(d);
          if (hit) return NS.url.defangDomain(d) + ' ' + hit.reason;
        }
        return false;
      }
    },
    {
      code: 'RISKY_URL_TLD',
      severity: 'medium',
      weight: 18,
      title: 'Uses a low-trust or throwaway domain ending',
      explain: function (info) {
        return 'The link ends in ' + info + ', a domain extension frequently abused for short-lived phishing sites.';
      },
      test: function (ctx) {
        for (var i = 0; i < ctx.indicators.domains.length; i++) {
          var tld = NS.url.hasRiskyTld(ctx.indicators.domains[i]);
          if (tld) return tld + ' (' + NS.url.defangDomain(ctx.indicators.domains[i]) + ')';
        }
        return false;
      }
    },
    {
      code: 'URL_SHORTENER',
      severity: 'medium',
      weight: 15,
      title: 'Hides the destination behind a link shortener',
      explain: function (domains) {
        return 'Shortened links (' + domains.join(', ') + ') mask where you will actually land. Do not open unless verified from an official source.';
      },
      test: function (ctx) {
        var found = ctx.indicators.domains.filter(NS.url.isShortener).map(NS.url.defangDomain);
        return found.length ? found : false;
      }
    },
    {
      code: 'RAW_IP_OR_AT_OBFUSCATION',
      severity: 'high',
      weight: 28,
      title: 'Uses raw IP address or @ obfuscation in link',
      explain: function () {
        return 'Legitimate portals use verified domain names rather than raw IP addresses or "@" symbols designed to disguise the true host.';
      },
      test: function (ctx) {
        if (ctx.urlValidation && ctx.urlValidation.hasAtSymbol) return true;
        return ctx.indicators.domains.some(NS.url.isIpAddress);
      }
    },
    {
      code: 'IMPERSONATION_CLAIM',
      severity: 'medium',
      weight: 16,
      title: 'Claims authority or official campus affiliation',
      explain: function () {
        return 'The message references official roles (dean, HOD, placement cell, scholarship office, bank, or HR) — confirm via the official campus directory or email domain.';
      },
      test: function (ctx) {
        var hasAuthority = /\b(dean|hod|principal|vice[- ]?chancellor|faculty|professor|exam\s*cell|placement\s*cell|registrar|accounts?\s*department|ministry|aicte|ugc|hr\s*team|hiring\s*manager|bank\s*officer|official\s*notice)\b/i.test(ctx.lowerText);
        var allAllowlisted = ctx.indicators.domains.length > 0 && ctx.indicators.domains.every(NS.url.isAllowlistedDomain);
        return hasAuthority && !allAllowlisted;
      }
    },
    {
      code: 'TOO_GOOD_TO_BE_TRUE',
      severity: 'medium',
      weight: 18,
      title: 'Promises unrealistic pay or guaranteed rewards',
      explain: function () {
        return 'Guaranteed internships, zero-interview offers, "like & earn" daily income, or instant cash prizes are common lures in student scams.';
      },
      test: function (ctx) {
        return /\b(guaranteed\s*(?:job|internship|placement|loan|selection)|no\s*interview|work\s*from\s*home\s*(?:daily|earn)|like\s*(?:and|&)\s*earn|earn\s*(?:₹|rs\.?|inr)?\s*\d{3,5}\s*(?:per\s*day|daily)|100%\s*(?:free|selected|guaranteed|scholarship)|lucky\s*(?:winner|draw)|congratulations.{0,25}(?:won|selected))\b/i.test(ctx.lowerText);
      }
    },
    {
      code: 'PERSONAL_MESSAGING_REDIRECT',
      severity: 'low',
      weight: 10,
      title: 'Pushes conversation to an external chat handle',
      explain: function () {
        return 'Recruiters and officials rarely conduct fee collection or onboarding exclusively via informal chat handles or personal phone numbers.';
      },
      test: function (ctx) {
        return /\b(dm\s*me|telegram\s*(?:id|handle|link|only)|whatsapp\s*(?:only|number|now)|join\s*(?:our\s*)?(?:group|channel)\s*(?:now|urgently)|reply\s*on\s*whatsapp)\b/i.test(ctx.lowerText);
      }
    }
  ];

  function getRiskBand(score) {
    if (score >= 75) {
      return {
        band: 'critical',
        label: 'Critical Risk',
        plainLabel: 'High-Confidence Scam Pattern',
        description: 'Strong indicators or a known confirmed indicator detected. Stop and seek verification.'
      };
    }
    if (score >= 50) {
      return {
        band: 'high',
        label: 'High Risk',
        plainLabel: 'Suspicious Message',
        description: 'Multiple meaningful warning indicators found. Avoid acting until independently verified.'
      };
    }
    if (score >= 25) {
      return {
        band: 'caution',
        label: 'Caution',
        plainLabel: 'Proceed Carefully',
        description: 'Some unusual characteristics found. Verify using official campus or organization channels.'
      };
    }
    return {
      band: 'low',
      label: 'Low Risk',
      plainLabel: 'No Strong Warning Signs Found',
      description: 'We did not find strong warning signs. This does not guarantee the message is legitimate. Verify using the organization’s official website or contact details.'
    };
  }

  function getRecommendedActions(band, lossFlag, category) {
    var actions = [];
    if (lossFlag) {
      actions.push('Use the Urgent Recovery panel below right away to secure accounts and report any financial loss.');
    }
    if (band === 'critical' || band === 'high') {
      actions.push('Do not click any links, scan QR codes, or transfer money.');
      actions.push('Do not reply with OTPs, passwords, Aadhaar/PAN, or card details.');
      actions.push('Verify directly using an official website or campus directory contact (not the number in the message).');
      actions.push('Submit this report so reviewers can check if other students received the same campaign.');
    } else if (band === 'caution') {
      actions.push('Pause before clicking or paying — independently confirm the sender’s identity.');
      if (category === 'internship' || category === 'placement_drive') {
        actions.push('Check the company’s official careers page or contact your campus placement cell.');
      } else if (category === 'scholarship' || category === 'fee_payment') {
        actions.push('Log into the official institutional portal directly by typing its address.');
      } else {
        actions.push('Compare the domain spelling carefully with the real organization’s website.');
      }
      actions.push('Submit the report if anything still feels off.');
    } else {
      actions.push('Even with no strong warnings, confirm unexpected requests for money or personal data through an official channel.');
      actions.push('Check the sender address carefully and type known portal URLs yourself rather than relying on message links.');
    }
    return actions;
  }

  function analyzeContent(input) {
    var messageText = NS.url.normalizeText(input.messageText || '');
    var urlInput = NS.url.normalizeText(input.url || '');
    var category = input.category || 'other';
    var lossFlag = !!input.lossFlag;

    var urlValidation = NS.url.validateUrl(urlInput);
    var indicators = NS.url.extractIndicators(messageText, urlValidation.valid ? urlValidation.normalized : '');
    var redaction = NS.redact.redactSensitive(messageText);

    var ctx = {
      text: messageText,
      lowerText: messageText.toLowerCase(),
      urlValidation: urlValidation,
      indicators: indicators,
      category: category
    };

    var ruleHits = [];
    var rawScore = 0;

    RULES.forEach(function (rule) {
      var res = rule.test(ctx);
      if (res) {
        var explanation = rule.explain(res);
        ruleHits.push({
          rule_code: rule.code,
          severity: rule.severity,
          title: rule.title,
          score_contribution: rule.weight,
          explanation: explanation
        });
        rawScore += rule.weight;
      }
    });

    // Gentle positive adjustment only when exclusively allowlisted URL and no critical/high rules
    var hasSevere = ruleHits.some(function (h) { return h.severity === 'critical' || h.severity === 'high'; });
    var allAllowlisted = indicators.domains.length > 0 && indicators.domains.every(NS.url.isAllowlistedDomain);
    if (allAllowlisted && !hasSevere && rawScore > 0) {
      rawScore = Math.max(0, rawScore - 10);
    }

    var score = Math.min(100, Math.round(rawScore));
    var bandInfo = getRiskBand(score);

    // Sort rule hits by contribution desc
    ruleHits.sort(function (a, b) { return b.score_contribution - a.score_contribution; });

    return {
      score: score,
      band: bandInfo.band,
      bandLabel: bandInfo.label,
      plainLabel: bandInfo.plainLabel,
      bandDescription: bandInfo.description,
      isLowRisk: bandInfo.band === 'low',
      disclaimer: bandInfo.band === 'low'
        ? 'We did not find strong warning signs. This does not guarantee the message is legitimate. Verify using the organization’s official website or contact details.'
        : 'Automated analysis can be wrong and is NOT a human verdict. Never treat a score alone as confirmed proof of fraud or safety.',
      ruleHits: ruleHits,
      indicators: indicators,
      redaction: redaction,
      allowlistedOnly: allAllowlisted,
      recommendedActions: getRecommendedActions(bandInfo.band, lossFlag, category)
    };
  }

  NS.rules = {
    RULES: RULES,
    getRiskBand: getRiskBand,
    analyzeContent: analyzeContent
  };
})(window);
