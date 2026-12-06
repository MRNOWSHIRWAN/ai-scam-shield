const test = require('node:test');
const assert = require('node:assert');
const { analyze } = require('./analyzer.js');

const ids = (r) => r.signals.map((s) => s.id);

test('empty input', () => assert.strictEqual(analyze('  ').level, 'unknown'));
test('bank phishing is high risk', () => {
  const r = analyze('URGENT: Your SBI account will be blocked within 24 hours. Verify your KYC and share OTP: http://sbi-kyc-update.xyz/login');
  assert.strictEqual(r.level, 'high');
  assert.ok(ids(r).includes('credentials'));
  assert.ok(r.signals.some((s) => s.id.startsWith('brand-sbi')));
});
test('lottery scam', () => {
  const r = analyze('Congratulations! You have won a free iPhone. Pay a small processing fee via gift card to claim your prize.');
  assert.strictEqual(r.level, 'high');
});
test('digital arrest threat', () => {
  const r = analyze('This is CBI. A parcel in your name contains narcotics. Stay on the line, do not tell anyone, or face arrest.');
  assert.strictEqual(r.level, 'high');
  assert.ok(ids(r).includes('secrecy'));
});
test('look-alike domain', () => {
  const r = analyze('Sign in at https://paypa1.com/secure');
  assert.ok(r.signals.some((s) => s.id.startsWith('lookalike-paypal')));
});
test('typosquat domain', () => {
  const r = analyze('visit https://amazonn.com/deal');
  assert.ok(r.signals.some((s) => s.id.startsWith('typo-amazon') || s.id.startsWith('brand-amazon')));
});
test('ip host and at-sign', () => {
  assert.ok(ids(analyze('http://192.168.4.5/login')).includes('ip-host'));
  assert.ok(ids(analyze('https://google.com@evil.example/x')).includes('at-sign'));
});
test('official domain is not flagged as brand imitation', () => {
  const r = analyze('Your order shipped: https://www.amazon.in/orders');
  assert.ok(!r.signals.some((s) => s.id.startsWith('brand-')));
  assert.strictEqual(r.level, 'low');
});
test('ordinary friendly message is low risk', () => {
  const r = analyze('Hey, are we still on for lunch tomorrow at 1? I will book the table.');
  assert.strictEqual(r.level, 'low');
  assert.strictEqual(r.score, 0);
});
test('email sender mismatch', () => {
  const r = analyze('From: "PayPal Support" <help@secure-mail.example>\nReply-To: x@other.example\nSubject: Verify account\n\nClick here to confirm your password.');
  assert.ok(ids(r).includes('sender-mismatch'));
  assert.strictEqual(r.level, 'high');
});
test('shortener', () => assert.ok(ids(analyze('see https://bit.ly/3abcd')).includes('shortener')));
test('score bounded', () => {
  const r = analyze('URGENT otp password gift card lottery arrest bitcoin http://1.2.3.4 click here dear customer');
  assert.ok(r.score <= 100 && r.score >= 45);
});

test('default API path never calls Gemini; opt-in does, with redaction', async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  const handler = require('./api/analyze.js');
  let calls = []; const realFetch = global.fetch;
  global.fetch = async (url, opts) => { calls.push(JSON.parse(opts.body).contents[0].parts[0].text);
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: 'looks like a scam' }] } }] }) }; };
  const run = async (body) => { let out; await handler({ method: 'POST', body }, { setHeader() {}, status() { return this; }, json(o) { out = o; } }); return out; };
  try {
    const msg = 'URGENT share your OTP 482913, card 4111 1111 1111 1111, mail me@x.com';
    let r = await run({ text: msg });
    assert.strictEqual(calls.length, 0); assert.strictEqual(r.aiUsed, false); assert.strictEqual(r.aiRequested, false);
    r = await run({ text: msg, ai: false });
    assert.strictEqual(calls.length, 0);
    r = await run({ text: msg, ai: 'yes' });
    assert.strictEqual(calls.length, 0);
    r = await run({ text: msg, ai: true });
    assert.strictEqual(calls.length, 1); assert.strictEqual(r.aiUsed, true);
    assert.ok(!/482913|4111|me@x\.com/.test(calls[0]), 'sensitive values must be masked');
  } finally { global.fetch = realFetch; delete process.env.GEMINI_API_KEY; }
});
