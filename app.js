(function () {
  var SAMPLES = [
    'SBI ALERT: Your account will be blocked within 24 hours due to incomplete KYC. Update now: http://sbi-kyc-update.xyz/login and share the OTP to confirm.',
    'From: "Amazon Rewards" <claim@mail-rewards.example>\nSubject: Congratulations! You have won a free iPhone\n\nDear customer, you have been selected! Pay a small processing fee via gift card to claim your prize. Click here: https://bit.ly/3xYz12',
    'This is Officer Sharma from CBI. A parcel in your name contains narcotics. A case has been registered. Stay on the line, do not tell anyone, or face arrest. Install AnyDesk so we can verify your accounts.',
    'Your PayPal account is limited. Sign in at https://paypa1.com/secure/verify to restore access.',
    'Hey, are we still on for lunch tomorrow at 1? I will book the table near the office.'
  ];
  var $ = function (id) { return document.getElementById(id); };
  var input = $('input'), go = $('go');

  function render(r) {
    $('result').hidden = false;
    var v = $('verdict');
    v.className = 'verdict ' + (r.level === 'unknown' ? 'low' : r.level);
    v.querySelector('.meter').style.setProperty('--p', r.score);
    $('score').textContent = r.score + '/100';
    $('label').textContent = r.label;
    $('summary').textContent = r.summary;
    var ai = $('ai');
    if (r.aiOpinion) { ai.hidden = false; $('aitext').textContent = r.aiOpinion; } else if (r.aiRequested && !r.aiUsed) { ai.hidden = false; $('aitext').textContent = 'The AI second opinion was unavailable. The rule-based result above still applies.'; } else ai.hidden = true;
    var sl = $('signals'); sl.textContent = '';
    if (!r.signals.length) { var li = document.createElement('li'); li.textContent = 'No known scam patterns matched.'; sl.appendChild(li); }
    r.signals.forEach(function (s) {
      var li = document.createElement('li');
      var w = document.createElement('span'); w.className = 'w'; w.textContent = '+' + s.weight;
      var b = document.createElement('b'); b.textContent = s.title;
      var p = document.createElement('span'); p.textContent = s.why;
      li.appendChild(w); li.appendChild(b); li.appendChild(p);
      if (s.evidence) { var sm = document.createElement('small'); sm.textContent = 'Seen: ' + s.evidence; li.appendChild(sm); }
      sl.appendChild(li);
    });
    var gl = $('guidance'); gl.textContent = '';
    r.guidance.forEach(function (g) { var li = document.createElement('li'); li.textContent = g; gl.appendChild(li); });
    $('result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function run() {
    var text = input.value;
    if (!text.trim()) { input.focus(); return; }
    go.disabled = true; go.textContent = 'Analysing…';
    try {
      var res = await fetch('api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: text, ai: $('ai').checked }) });
      if (!res.ok) throw new Error('api ' + res.status);
      render(await res.json());
    } catch (e) {
      render(window.ScamAnalyzer.analyze(text));
    } finally { go.disabled = false; go.textContent = 'Analyse'; }
  }
  go.addEventListener('click', run);
  $('clear').addEventListener('click', function () { input.value = ''; $('result').hidden = true; input.focus(); });
  document.querySelectorAll('.chip').forEach(function (c) {
    c.addEventListener('click', function () { input.value = SAMPLES[+c.dataset.s]; run(); });
  });
})();
(function () {
  var m = location.hash.match(/sample=(\d)/);
  if (m) { var c = document.querySelector('.chip[data-s="' + m[1] + '"]'); if (c) c.click(); }
})();
