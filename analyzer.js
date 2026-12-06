(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ScamAnalyzer = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var BRANDS = {
    paypal: ['paypal.com'], amazon: ['amazon.com', 'amazon.in'], google: ['google.com', 'gmail.com'],
    microsoft: ['microsoft.com', 'live.com', 'outlook.com'], apple: ['apple.com', 'icloud.com'],
    netflix: ['netflix.com'], facebook: ['facebook.com'], instagram: ['instagram.com'],
    whatsapp: ['whatsapp.com'], sbi: ['sbi.co.in', 'onlinesbi.sbi'], hdfc: ['hdfcbank.com'],
    icici: ['icicibank.com'], paytm: ['paytm.com'], phonepe: ['phonepe.com'], flipkart: ['flipkart.com'],
    irctc: ['irctc.co.in'], fedex: ['fedex.com'], dhl: ['dhl.com'], 'india post': ['indiapost.gov.in'],
    linkedin: ['linkedin.com'], github: ['github.com']
  };
  var SHORTENERS = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'cutt.ly', 'rb.gy', 'ow.ly', 'shorturl.at', 'tiny.cc'];
  var RISKY_TLDS = ['zip', 'xyz', 'top', 'click', 'link', 'work', 'support', 'rest', 'gq', 'tk', 'ml', 'cf', 'ga', 'icu', 'buzz', 'cyou', 'monster', 'country', 'loan'];

  var TEXT_RULES = [
    { id: 'urgency', weight: 14, title: 'Pressure to act right now',
      re: /\b(urgent(ly)?|immediately|within \d+ ?(hours?|hrs?|minutes?|mins?)|last chance|expires? (today|soon)|act now|final (notice|warning)|account (will be )?(suspended|blocked|closed|locked)|limited time|hurry)\b/i,
      why: 'Scammers rush you so you do not stop to check. Real organisations rarely demand action within minutes.' },
    { id: 'credentials', weight: 22, title: 'Asks for passwords, PINs, OTPs or card details',
      re: /\b(otp|one[- ]time (password|code)|cvv|pin\b|password|card number|net ?banking|login details|verify your (account|identity|details)|confirm your (account|password|identity)|aadhaar|pan (card|number)|kyc)\b/i,
      why: 'Banks and genuine services never ask you to share an OTP, PIN, CVV or password by message, call or link.' },
    { id: 'money', weight: 20, title: 'Asks for money in a hard-to-reverse way',
      re: /\b(gift ?cards?|itunes card|google play card|bitcoin|crypto(currency)?|usdt|wire transfer|western union|processing fee|registration fee|security deposit|advance (fee|payment)|pay (a )?(small )?fee|upi (id|pin)|send money|refundable deposit)\b/i,
      why: 'Gift cards, crypto, wire and upfront fees are favoured by scammers because payments are almost impossible to reverse.' },
    { id: 'prize', weight: 20, title: 'Too-good-to-be-true prize or offer',
      re: /\b(you (have )?(won|been selected)|congratulations|lottery|lucky (draw|winner)|free (iphone|gift|recharge|laptop)|claim (your )?(prize|reward|gift|cashback)|cashback offer|guaranteed (income|returns?)|double your money|earn \$?₹?\d+[,\d]* (per|a) (day|week)|work from home.{0,30}(earn|income))\b/i,
      why: 'Unexpected prizes and guaranteed returns are classic bait. If you never entered, you did not win.' },
    { id: 'impersonation', weight: 12, title: 'Claims to be a bank, government or well-known company',
      re: /\b(bank|rbi|income tax|customs|police|cbi|trai|courier|fedex|dhl|india post|amazon|paypal|microsoft support|apple support|customer care|helpdesk|tech support)\b/i,
      why: 'Impersonation builds false trust. Check by contacting the organisation through its official app, website or number you find yourself.' },
    { id: 'threat', weight: 16, title: 'Threats of arrest, fines or legal action',
      re: /\b(arrest|legal action|warrant|case (has been )?(filed|registered)|fine of|penalty|digital arrest|money laundering|parcel (contains|seized)|narcotics|your sim (will be|has been) (blocked|deactivated))\b/i,
      why: 'Genuine agencies do not threaten arrest over phone or chat and do not ask for payment to close a case.' },
    { id: 'secrecy', weight: 12, title: 'Asks you to keep it secret or stay on the line',
      re: /\b(do not (tell|share|inform)|don't (tell|share|inform)|keep (this )?(confidential|secret)|stay on (the )?(line|call)|do not disconnect|remote access|anydesk|teamviewer|quicksupport|install (this )?app)\b/i,
      why: 'Isolation stops friends and family from spotting the scam. Remote-access apps let scammers drain your accounts.' },
    { id: 'jobfee', weight: 14, title: 'Job or loan offer that needs payment first',
      re: /\b(job offer|selected for (the )?(job|internship|position)|hiring.{0,20}(no experience|immediately)|loan (approved|offer)|pre-?approved loan|offer letter.{0,40}(fee|deposit))\b/i,
      why: 'Real employers and lenders do not charge you to get hired or to release a loan.' },
    { id: 'generic', weight: 6, title: 'Generic greeting',
      re: /\b(dear (customer|user|sir\/madam|sir|madam|valued|account holder|member)|hello (customer|user))\b/i,
      why: 'Mass-sent scams do not know your name. Your real bank or service usually does.' },
    { id: 'clicklink', weight: 8, title: 'Pushes you to click a link or download a file',
      re: /\b(click (here|the link|below)|tap (here|the link)|open the (attachment|link)|download (the )?(attached|file|app|apk)|\.apk\b|scan (the )?qr)\b/i,
      why: 'The link or file is where the damage happens. Type the official address yourself instead.' }
  ];

  function extractUrls(text) {
    var out = [];
    var re = /\b((?:https?:\/\/|www\.)[^\s<>"')\]]+|\d{1,3}(?:\.\d{1,3}){3}(?:\/[^\s<>"')\]]*)?|(?:[a-z0-9-]+\.)+(?:com|net|org|in|co|io|info|biz|xyz|top|click|link|work|support|zip|icu|buzz|tk|ml|ga|cf|gq|me|ly|gl|is|cc)(?:\/[^\s<>"')\]]*)?)/gi;
    var m;
    while ((m = re.exec(text))) {
      var u = m[1].replace(/[.,;:!?]+$/, '');
      if (!/^(https?:\/\/|www\.)/i.test(u) && /@/.test(u)) continue;
      if (out.indexOf(u) === -1) out.push(u);
    }
    return out;
  }

  function parseHost(u) {
    var s = u.trim();
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = 'http://' + s;
    var m = s.match(/^([a-z][a-z0-9+.-]*):\/\/([^\/?#]*)([^?#]*)/i);
    if (!m) return null;
    var auth = m[2], hasAt = auth.indexOf('@') !== -1;
    var host = auth.split('@').pop().replace(/:\d+$/, '').toLowerCase();
    return { scheme: m[1].toLowerCase(), host: host, path: m[3] || '', hasAt: hasAt, original: u };
  }

  function registrable(host) {
    var p = host.split('.');
    if (p.length <= 2) return host;
    var sld = ['co', 'com', 'org', 'net', 'gov', 'ac', 'edu'];
    if (p[p.length - 1].length === 2 && sld.indexOf(p[p.length - 2]) !== -1) return p.slice(-3).join('.');
    return p.slice(-2).join('.');
  }

  function analyzeUrl(u) {
    var p = parseHost(u), sig = [];
    if (!p || !p.host) return sig;
    var host = p.host, reg = registrable(host), tld = host.split('.').pop();
    var add = function (id, w, title, why) { sig.push({ id: id, weight: w, title: title, why: why, evidence: u }); };

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host))
      add('ip-host', 24, 'Link points to a raw IP address', 'Legitimate sites use names, not numbers. IP-only links are common in phishing kits.');
    if (p.hasAt)
      add('at-sign', 22, 'Link hides its real destination with "@"', 'Everything before the "@" is ignored by the browser, so the link can look trusted while going elsewhere.');
    if (host.indexOf('xn--') !== -1)
      add('punycode', 22, 'Link uses look-alike (punycode) characters', 'Foreign characters can imitate letters in a famous brand name.');
    if (SHORTENERS.indexOf(reg) !== -1)
      add('shortener', 12, 'Shortened link hides the destination', 'You cannot see where it leads. Use a link expander or ask the sender to share the full address.');
    if (RISKY_TLDS.indexOf(tld) !== -1)
      add('risky-tld', 10, 'Uses a domain ending often abused by scammers (.' + tld + ')', 'Cheap or free domain endings are over-represented in scam campaigns. Not proof alone.');
    if (p.scheme === 'http')
      add('no-https', 6, 'Not encrypted (http, not https)', 'Never enter personal data on a page without HTTPS. Note that HTTPS alone does not prove a site is safe.');
    if (host.split('.').length >= 5)
      add('deep-sub', 10, 'Unusually many subdomains', 'Scammers stack words in front of the real domain to look official.');
    if ((host.match(/-/g) || []).length >= 3)
      add('hyphens', 8, 'Many hyphens in the domain', 'Domains such as "secure-login-bank-verify.com" are typical of phishing.');
    if (u.length > 120)
      add('long', 6, 'Very long link', 'Long links can bury a fake destination or tracking tokens.');
    if (/(login|signin|verify|secure|update|account|confirm|wallet|kyc|refund|reward|claim)/i.test(host + p.path) && !isOfficial(reg))
      add('keywords', 10, 'Sensitive words in the address of an unrecognised site', 'Words like "verify" or "login" on an unknown domain are a common phishing pattern.');

    var lower = host.replace(/[^a-z0-9.]/g, '');
    Object.keys(BRANDS).forEach(function (b) {
      var token = b.replace(/\s/g, '');
      var official = BRANDS[b].indexOf(reg) !== -1 || BRANDS[b].some(function (d) { return host === d || host.endsWith('.' + d); });
      if (official) return;
      if (lower.indexOf(token) !== -1) {
        add('brand-' + token, 26, 'Domain uses the name "' + b + '" but is not its official site',
          'The real ' + b + ' site is ' + BRANDS[b][0] + '. This address is ' + reg + '.');
      } else {
        var label = reg.split('.')[0].replace(/[^a-z0-9]/g, '');
        var norm = label.replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/5/g, 's').replace(/rn/g, 'm').replace(/vv/g, 'w');
        if (norm !== label && norm === token)
          add('lookalike-' + token, 28, 'Domain imitates "' + b + '" with swapped characters', 'Letters were swapped for look-alike digits or pairs (like "rn" for "m"). Real site: ' + BRANDS[b][0] + '.');
        else if (token.length >= 5 && label.length >= 5 && distance(label, token) === 1)
          add('typo-' + token, 24, 'Domain is one letter away from "' + b + '"', 'Typosquatting relies on mistyped or misread names. Real site: ' + BRANDS[b][0] + '.');
      }
    });
    return sig;
  }

  function isOfficial(reg) {
    return Object.keys(BRANDS).some(function (b) { return BRANDS[b].indexOf(reg) !== -1; });
  }

  function distance(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }

  function analyzeSender(text) {
    var sig = [];
    var from = text.match(/^\s*from:\s*"?([^"<\n]*)"?\s*<([^>\s]+)>/im);
    var reply = text.match(/^\s*reply-to:\s*.*?<?([^<>\s]+@[^<>\s]+)>?\s*$/im);
    if (from) {
      var name = from[1].toLowerCase(), addr = from[2].toLowerCase(), dom = addr.split('@')[1] || '';
      Object.keys(BRANDS).forEach(function (b) {
        if (name.indexOf(b) !== -1 && BRANDS[b].indexOf(registrable(dom)) === -1)
          sig.push({ id: 'sender-mismatch', weight: 28, title: 'Sender name says "' + b + '" but the address is ' + addr,
            why: 'Display names are easy to fake. The part after the @ shows who really sent it.', evidence: from[0].trim() });
      });
      if (/(gmail|yahoo|outlook|hotmail|proton)\./.test(dom) && /(bank|support|security|team|service|helpdesk|billing)/.test(name))
        sig.push({ id: 'free-mail-official', weight: 14, title: 'Official-sounding sender using a free email service',
          why: 'Companies and banks write from their own domain, not a free webmail address.', evidence: from[0].trim() });
    }
    if (from && reply && from[2] && reply[1].split('@')[1] !== from[2].split('@')[1])
      sig.push({ id: 'reply-mismatch', weight: 18, title: 'Replies are routed to a different address',
        why: 'A different Reply-To address means your answer goes to someone other than the apparent sender.', evidence: reply[0].trim() });
    var phones = text.match(/\+?\d[\d\s-]{9,}\d/g);
    if (/whatsapp|telegram/i.test(text) && /(job|earn|task|part[- ]time|invest)/i.test(text))
      sig.push({ id: 'chat-app-redirect', weight: 14, title: 'Moves the conversation to WhatsApp or Telegram for work or money',
        why: 'Task-for-pay and investment scams usually push victims onto private chat apps.', evidence: '' });
    return sig;
  }

  var GUIDANCE = {
    high: [
      'Do not click any link, open attachments or reply.',
      'Never share an OTP, PIN, CVV or password. No genuine bank or company needs them from you.',
      'If you already acted: call your bank immediately using the number on your card, change the affected passwords, and report at cybercrime.gov.in or call 1930 (India).',
      'Block the sender and report the message as spam or phishing in your app.'
    ],
    medium: [
      'Pause. Do not act on this message yet.',
      'Check independently: open the official app or type the website address yourself, or call the number printed on your card or official site.',
      'Ask a friend or family member before sending money or details.'
    ],
    low: [
      'No strong scam signals found, but that does not guarantee safety.',
      'Still avoid sharing OTPs or passwords, and prefer opening official apps directly instead of links.',
      'If something feels off, verify with the organisation through a channel you find yourself.'
    ]
  };

  function analyze(input) {
    var text = String(input || '').slice(0, 20000);
    var signals = [];
    if (!text.trim()) return { score: 0, level: 'unknown', label: 'Nothing to analyse', signals: [], urls: [], guidance: [], summary: 'Paste a message, email, link or offer to analyse.' };

    TEXT_RULES.forEach(function (r) {
      var m = text.match(r.re);
      if (m) signals.push({ id: r.id, weight: r.weight, title: r.title, why: r.why, evidence: m[0] });
    });
    var urls = extractUrls(text);
    urls.slice(0, 10).forEach(function (u) { signals = signals.concat(analyzeUrl(u)); });
    signals = signals.concat(analyzeSender(text));

    var seen = {}, uniq = [];
    signals.forEach(function (s) { if (!seen[s.id]) { seen[s.id] = 1; uniq.push(s); } });
    uniq.sort(function (a, b) { return b.weight - a.weight; });

    var score = 0;
    uniq.forEach(function (s, i) { score += s.weight * (i === 0 ? 1 : 0.8); });
    // Combination bonuses: classic scam recipes.
    var ids = uniq.map(function (s) { return s.id; });
    var has = function (x) { return ids.some(function (i) { return i === x || i.indexOf(x) === 0; }); };
    if (has('urgency') && (has('credentials') || has('money'))) score += 10;
    if ((has('brand') || has('lookalike') || has('typo')) && (has('credentials') || has('keywords'))) score += 10;
    if (has('prize') && (has('money') || has('clicklink'))) score += 12;
    if (has('threat') && (has('secrecy') || has('impersonation'))) score += 15;
    if (has('impersonation') && has('money')) score += 8;
    score = Math.min(100, Math.round(score));

    var level = score >= 45 ? 'high' : score >= 25 ? 'medium' : 'low';
    var label = { high: 'High risk: likely a scam', medium: 'Suspicious: be careful', low: 'Low risk: no strong signs' }[level];
    var summary = uniq.length
      ? 'Found ' + uniq.length + ' warning sign' + (uniq.length > 1 ? 's' : '') + '. Biggest: ' + uniq[0].title.toLowerCase() + '.'
      : 'No known scam patterns matched.';
    return { score: score, level: level, label: label, summary: summary, signals: uniq, urls: urls, guidance: GUIDANCE[level] };
  }

  return { analyze: analyze, extractUrls: extractUrls, analyzeUrl: analyzeUrl, registrable: registrable };
});
