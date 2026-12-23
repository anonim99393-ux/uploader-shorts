const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [, , out, w = 1640, n = 16, q = ''] = process.argv; const T = { '.js': 'text/javascript', '.html': 'text/html', '.woff': 'font/woff' };
const sv = http.createServer((a, b) => { const f = path.join(__dirname, decodeURIComponent(a.url.split('?')[0])); fs.readFile(f, (e, d) => { b.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); b.end(d); }); }).listen(0, async () => {
  const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await br.newPage({ viewport: { width: 800, height: 450 } });
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => /error/i.test(m.type()) && console.log(m.text()));
  await p.goto(`http://localhost:${sv.address().port}/index.html?w=${w}&n=${n}${q}`); await p.waitForFunction('window.ready', null, { timeout: 40000 }); console.log(await p.evaluate('JSON.stringify(info)'));
  const t = Date.now(); for (let i = 0; i < n; i++) { await p.evaluate(`step(${i});(()=>{const g=document.getElementById('c').getContext('webgl2');g.finish()})()`); if (i == 1) console.log('ms/pass', (Date.now() - t) / 2); }
  const d = await p.evaluate(`show();document.getElementById('c').toDataURL('image/png')`); fs.writeFileSync(out, Buffer.from(d.split(',')[1], 'base64')); console.log('done', (Date.now() - t) / 1000); await br.close(); sv.close(); });
