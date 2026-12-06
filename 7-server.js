// Tiny local dev server: node server.js
const http = require('http'), fs = require('fs'), path = require('path');
const handler = require('./api/analyze.js');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
http.createServer((req, res) => {
  if (req.url.startsWith('/api/analyze')) {
    let b = ''; req.on('data', (c) => (b += c));
    req.on('end', () => { req.body = b; res.status = (c) => ((res.statusCode = c), res); res.json = (o) => (res.setHeader('Content-Type', 'application/json'), res.end(JSON.stringify(o))); handler(req, res); });
    return;
  }
  const f = path.join(__dirname, req.url === '/' ? 'index.html' : req.url.split('?')[0]);
  const ok = /^\/(index\.html|app\.js|analyzer\.js|style\.css)$/.test('/' + path.basename(f));
  if (!ok || !fs.existsSync(f)) { res.statusCode = 404; return res.end('Not found'); }
  res.setHeader('Content-Type', types[path.extname(f)] || 'text/plain'); fs.createReadStream(f).pipe(res);
}).listen(process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)));
