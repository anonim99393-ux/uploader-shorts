// Proses pembuatan tempe — Stained glass window
const LEAD = '#17140f';
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const GLASS = (() => { const c = mk(W, H), g = c.getContext('2d'); const im = g.createImageData(W, H), d = im.data; const r = rng(4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; const n = 200 + Math.sin(x * .05 + Math.sin(y * .02) * 3) * 18 + Math.sin(y * .07 + x * .01) * 14 + (r() - .5) * 30; d[i] = d[i + 1] = d[i + 2] = n; d[i + 3] = 255; }
  g.putImageData(im, 0, 0); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(255,255,255,${.15 + r() * .3})`; g.beginPath(); g.arc(r() * W, r() * H, 1 + r() * 2.5, 0, 7); g.fill(); } return c; })();
let GPAT = null;
function glassFill(p, col, o = {}) { pathOf(p); C.save(); C.clip(); const [x0, y0, x1, y1] = (() => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; })();
  C.fillStyle = col; C.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
  const gr = C.createRadialGradient(x0 + (x1 - x0) * .35, y0 + (y1 - y0) * .3, 2, x0 + (x1 - x0) * .5, y0 + (y1 - y0) * .5, Math.max(20, Math.hypot(x1 - x0, y1 - y0) * .6));
  gr.addColorStop(0, 'rgba(255,255,230,.45)'); gr.addColorStop(.6, 'rgba(255,255,230,0)'); gr.addColorStop(1, 'rgba(0,0,30,.28)'); C.fillStyle = gr; C.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
  if (!GPAT) GPAT = C.createPattern(GLASS, 'no-repeat'); C.globalCompositeOperation = 'multiply'; C.globalAlpha = .35; const m = C.getTransform(); GPAT.setTransform(m.inverse()); C.fillStyle = GPAT; C.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4); C.restore(); }
STYLE.ink = LEAD;
STYLE.fill = function (p, col) { if (String(col).startsWith('rgba')) { pathOf(p); C.fillStyle = col; C.fill(); return; } glassFill(p, col); };
STYLE.line = function (p, col = LEAD, w = 4, closed = false) { pathOf(p, closed); C.strokeStyle = LEAD; C.lineWidth = Math.max(5, w * 1.6); C.lineJoin = C.lineCap = 'round'; C.stroke(); };
STYLE.shape = function (p, col, o = {}) { this.fill(p, col); if (o.w === .01 || String(col).startsWith('rgba')) return; pathOf(p); C.strokeStyle = LEAD; C.lineWidth = (o.lw || 9); C.lineJoin = 'round'; C.stroke(); C.strokeStyle = 'rgba(120,110,90,.55)'; C.lineWidth = 2; C.stroke(); };
const A = (s, x, y, size, o = {}) => txt(s, x, y, size, Object.assign({ font: 'Ale', weight: 800 }, o));
function rect(x, y, w, h) { return resample([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], 12); }
// ---------- window & background ----------
const WIN = (() => { const p = [[70, 1250], [70, 420]]; for (let i = 0; i <= 24; i++) { const a = Math.PI + i / 24 * Math.PI; p.push([540 + Math.cos(a) * 470, 420 + Math.sin(a) * 340]); } p.push([1010, 420], [1010, 1250]); return p; })();
const QUARRY = (() => { const out = []; const s = 120; for (let y = 60; y < 1300; y += s / 2) for (let x = (Math.round(y / (s / 2)) % 2) * s / 2; x < 1100; x += s) out.push([[x, y - s / 2], [x + s / 2, y], [x, y + s / 2], [x - s / 2, y]]); return out; })();
const QC = ['#5f8fa8', '#7aa58c', '#9db3c2', '#6f9a9e'];
function bgWindow(t, tint) { C.fillStyle = '#5b5248'; C.fillRect(0, 0, W, H);
  // stone wall
  for (let y = 0; y < H; y += 90) for (let x = (y / 90 % 2) * 80 - 80; x < W; x += 160) { C.fillStyle = hash(x * .3 + y) > .5 ? '#6b6157' : '#625950'; C.fillRect(x + 3, y + 3, 154, 84); }
  C.save(); pathOf(WIN); C.clip(); QUARRY.forEach((q, i) => shape(q, tint ? tint[i % tint.length] : QC[i % 4], { lw: 6 }));
  const g = C.createRadialGradient(540, 700, 50, 540, 700, 800); g.addColorStop(0, 'rgba(255,240,190,.28)'); g.addColorStop(1, 'rgba(0,0,0,.25)'); C.fillStyle = g; C.fillRect(0, 0, W, H); C.restore();
  pathOf(WIN); C.strokeStyle = '#2a241d'; C.lineWidth = 26; C.stroke(); C.strokeStyle = '#a89a84'; C.lineWidth = 6; C.stroke();
  // sill
  shape(rect(40, 1250, 1000, 34), '#8a7f70', { lw: 6 }); }
// ---------- medallion ----------
function medal(t, t0, r = 330, cx = 540, cy = 730, col = '#e9d9a6') { const k = t0 < 0 ? 1 : pop(t, t0, .45); if (k <= 0) return 0; shape(ell(cx, cy, r * k, r * k, 48), col, { lw: 14 }); return k; }
function banner(s, t, t0, y = 300, col = '#b8322c', size = 66) { const k = t0 < 0 ? 1 : pop(t, t0, .4); C.save(); C.translate(540, y); C.scale(k, k); C.font = `800 ${size}px Ale`; const w = Math.min(880, C.measureText(s).width + 110);
  shape([[-w / 2, -52], [w / 2, -52], [w / 2 + 40, 0], [w / 2, 52], [-w / 2, 52], [-w / 2 - 40, 0]], col, { lw: 10 }); A(s, 0, 4, size, { col: '#fff7e0', maxW: w - 60 }); C.restore(); }
function bean(x, y, r, col = '#e8c45a', seed = 1) { shape(ell(x, y, r, r * .78, 16, hash(seed) * 3), col, { lw: 5 }); }
function beans(cx, cy, n, R, r, col, seed = 1, fn) { for (let i = 0; i < n; i++) { const a = hash(i * 3.1 + seed) * 7, d = Math.sqrt(hash(i * 5.7 + seed)) * R; const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * .7; if (fn) fn(x, y, i); else bean(x, y, r, col, i + seed); } }
function tempeBlock(cx, cy, w, h, k = 1) { shape(rect(cx - w / 2, cy - h / 2, w, h), '#f3ecd8', { lw: 12 }); beans(cx, cy, 16, w * .42, 18 * k, '#d9b45c', 4, (x, y, i) => { if (Math.abs(x - cx) < w / 2 - 22 && Math.abs(y - cy) < h / 2 - 20) bean(x, y, 17, '#d9b45c', i); }); }
function spores(t, t0, cx, cy, R) { C.save(); for (let i = 0; i < 40; i++) { const ph = ((t - t0) * .6 + hash(i)) % 1; const x = cx + (hash(i * 2.2) - .5) * R * 2, y = cy - R + ph * R * 1.6; C.fillStyle = 'rgba(255,255,255,.95)'; C.beginPath(); C.arc(x, y, 6, 0, 7); C.fill(); C.strokeStyle = LEAD; C.lineWidth = 2; C.stroke(); } C.restore(); }
function threads(cx, cy, R, k) { C.save(); C.strokeStyle = 'rgba(255,255,255,.95)'; C.lineWidth = 4; C.lineCap = 'round'; const n = Math.floor(120 * k);
  for (let i = 0; i < n; i++) { const x = cx + (hash(i * 1.3) - .5) * R * 2, y = cy + (hash(i * 2.9) - .5) * R * 1.3, a = hash(i * 4.4) * 7, l = 30 + hash(i) * 40; C.beginPath(); C.moveTo(x, y); C.quadraticCurveTo(x + Math.cos(a + 1) * l * .6, y + Math.sin(a + 1) * l * .6, x + Math.cos(a) * l, y + Math.sin(a) * l); C.stroke(); } C.restore(); }
// ---------- Raka ----------
function raka(t, li) { const tk = speaking(t, 'raka'), g = Math.sin(t * 5) * .12, ch = li === 8;
  person(185, 1250, .5, { who: 'raka', mouth: talk(t, 'raka'), look: .8, eyes: li === 0 ? 'wide' : 'open', armR: ch ? [2.6 + g, .2] : tk ? [2.0 + g, .5] : [.2, .1], armL: ch ? [-2.6, -.2] : [-.15, -.1], seed: 11 }); }
// ---------- subtitle (lead-framed dark glass) ----------
function subtitle(t) { const c = firstChunk(t); if (!c) return; const f = '800 58px Ale'; const ls = wrapLines(c.text, 840, 58, f); const lh = 64, h = ls.length * lh + 40, y1 = 1450, y0 = y1 - h;
  C.font = f; let w = 0; for (const s of ls) w = Math.max(w, C.measureText(s).width); w += 90;
  shape(rect(540 - w / 2, y0, w, h), '#26324a', { lw: 10 }); shape(rect(540 - w / 2 + 14, y0 + 14, 18, h - 28), '#e8873a', { lw: 4 });
  ls.forEach((s, i) => A(s, 552, y0 + 20 + lh / 2 + i * lh, 58, { col: '#fff4da' })); }
// ---------- scenes ----------
function stage(t) { const li = sceneOf(t), a = Ls(li);
  if (li === 0) { bgWindow(t); banner('KOK BISA NYATU?', t, -1); medal(t, -1); tempeBlock(540, 650, 400, 230); beans(540, 900, 9, 150, 22, '#e8c45a', 7); A('?', 820, 560, 160, { col: '#fff4da', stroke: LEAD, sw: 14 }); return; }
  if (li === 1) { bgWindow(t); banner('RAHASIANYA: JAMUR!', t, a); medal(t, a, 330, 540, 730, '#cfe3d0'); const k = rp(t, a + .3, 1.5); threads(540, 730, 230, k);
    shape(ell(540, 640, 120, 70, 30), '#f3ecd8', { lw: 9 }); shape(rect(510, 640, 60, 150), '#f3ecd8', { lw: 9 }); return; }
  if (li === 2) { bgWindow(t); banner('1 · CUCI & RENDAM', t, a, 300, '#2f6aa8'); medal(t, a, 330, 540, 730, '#d9e6ee'); const sw = 1 + .45 * ease(rp(t, a + .6, 3));
    shape([[300, 700], [780, 700], [720, 960], [360, 960]], '#5d8fc4', { lw: 12 }); shape(ell(540, 700, 240, 46, 40), '#8fc0e8', { lw: 10 }); beans(540, 760, 10, 150, 18 * sw, '#e8c45a', 3);
    A('SEMALAMAN', 540, 1010, 50, { col: '#fff4da', stroke: LEAD, sw: 10 }); return; }
  if (li === 3) { bgWindow(t); banner('2 · KUPAS KULIT ARI', t, a, 300, '#7a4a8c'); medal(t, a, 330, 540, 730, '#efe3c4'); const k = rp(t, a + .4, 2.5);
    for (let i = 0; i < 6; i++) { const x = 380 + (i % 3) * 160, y = 640 + Math.floor(i / 3) * 190; bean(x, y, 44, '#f0d77a', i); const off = k * 60; shape(ell(x - 20 - off, y - off * .6, 34, 18, 14, .5), 'rgba(0,0,0,0)', { w: .01 }); shape([[x - 50 - off, y - 10 - off * .5], [x - 10 - off, y - 40 - off * .7], [x + 10 - off, y - 30 - off * .6], [x - 30 - off, y + 4 - off * .4]], '#c9a14a', { lw: 6 }); } return; }
  if (li === 4) { bgWindow(t); banner('3 · REBUS, DINGINKAN', t, a, 300, '#b8322c'); medal(t, a, 330, 540, 730, '#f2e2c8'); const cool = rp(t, F(4, .55), .6);
    shape([[340, 640], [740, 640], [710, 880], [370, 880]], cool > .5 ? '#7d8a96' : '#5a5f6a', { lw: 12 }); shape(ell(540, 640, 200, 34, 30), '#e8c45a', { lw: 9 });
    if (cool < .5) for (let i = 0; i < 5; i++) shape([[400 + i * 70, 960], [420 + i * 70, 900 - 30 * Math.sin(t * 8 + i)], [440 + i * 70, 960]], i % 2 ? '#f29a2e' : '#e8452f', { lw: 6 });
    else { shape(ell(540, 1000, 160, 26, 30), '#cfe3ee', { lw: 7 }); A('DINGIN & KERING', 540, 1000, 40, { col: '#26324a' }); }
    for (let i = 0; i < 3; i++) { const y = 560 - ((t * 60 + i * 40) % 120); C.save(); C.globalAlpha = (1 - cool) * .9; shape(ell(470 + i * 70, y, 22, 30, 14), '#ffffff', { lw: 5 }); C.restore(); } return; }
  if (li === 5) { bgWindow(t); banner('4 · TABUR RAGI TEMPE', t, a, 300, '#2f7a58'); medal(t, a, 330, 540, 730, '#efe3c4'); beans(540, 800, 14, 210, 26, '#e8c45a', 9); spores(t, a, 540, 760, 200);
    if (t > F(5, .55)) { const k = pop(t, F(5, .55)); shape(ell(820, 520, 110 * k, 110 * k, 30), '#e6f0f4', { lw: 10 }); C.save(); C.translate(820, 520); C.scale(k, k); shape(rect(-6, -10, 12, 80), '#f3ecd8', { lw: 5 }); shape(ell(0, -30, 40, 40, 20), '#3b3b44', { lw: 5 }); C.restore();
      A('Rhizopus', 820, 660, 46, { col: '#fff4da', stroke: LEAD, sw: 9, italic: true }); } return; }
  if (li === 6) { bgWindow(t); banner('5 · BUNGKUS', t, a, 300, '#2f7a58'); medal(t, a, 330, 540, 730, '#e9efd6'); const k = rp(t, a + .3, 1.2);
    shape([[300, 640 + 160 * (1 - k)], [780, 640 + 160 * (1 - k)], [760, 900], [320, 900]], '#3f9a4a', { lw: 11 }); for (let i = 0; i < 5; i++) line([[340 + i * 90, 700], [360 + i * 90, 880]], LEAD, 3);
    if (t > F(6, .5)) { const k2 = pop(t, F(6, .5)); C.save(); C.translate(540, 1000); C.scale(k2, k2); shape(rect(-170, -50, 340, 100), '#dfe8ee', { lw: 8 }); for (let i = 0; i < 6; i++) shape(ell(-130 + i * 52, 0, 9, 9, 10), '#26324a', { lw: 3 }); C.restore(); A('BISA NAPAS', 820, 560, 44, { col: '#fff4da', stroke: LEAD, sw: 9 }); } return; }
  if (li === 7) { bgWindow(t); banner('6 · DIAMKAN 1–2 HARI', t, a, 300, '#b07a2a'); medal(t, a, 330, 540, 730, '#f2e8cf'); const k = rp(t, F(7, .4), 2.4);
    beans(540, 760, 16, 210, 26, '#e8c45a', 12); threads(540, 760, 220, k); C.save(); C.globalAlpha = k * .55; shape(rect(330, 620, 420, 280), '#fbf7ea', { w: .01 }); C.restore();
    shape(ell(840, 500, 80, 80, 24), '#f6efd8', { lw: 9 }); const an = (t - a) * 4; line([[840, 500], [840 + Math.cos(an) * 55, 500 + Math.sin(an) * 55]], LEAD, 6); A('HANGAT', 250, 520, 46, { col: '#fff4da', stroke: LEAD, sw: 9 }); return; }
  if (li === 8) { bgWindow(t, ['#c0392b', '#f4f0e6']); banner('JADILAH TEMPE!', t, a, 300, '#b8322c'); medal(t, a, 330, 540, 730, '#f7efcf'); tempeBlock(540, 700, 440, 250);
    if (t > F(8, .3)) banner('ASLI INDONESIA', t, F(8, .3), 990, '#b8322c', 56); return; }
  if (li === 9) { bgWindow(t); banner('PROSES APA LAGI?', t, a, 300, '#2f6aa8'); medal(t, a, 330, 540, 730, '#efe3c4'); tempeBlock(540, 640, 300, 170);
    if (t > F(9, .55)) { const k = pop(t, F(9, .55)); C.save(); C.translate(560, 930); C.scale(k, k); shape(rect(-310, -50, 620, 100), '#e8873a', { lw: 10 }); A('FOLLOW GABUT PRODUKTIF', 0, 4, 46, { col: '#fff7e0', maxW: 560 }); C.restore(); } return; }
  bgWindow(t); banner('JANGAN LUPA...', t, a, 300, '#b8322c');
  endTimes(li).forEach(([k, n, t0], i) => { if (t < t0) return; const x = i % 2 ? 760 : 440, y = i < 2 ? 560 : 860, s = pop(t, t0); C.save(); C.translate(x, y); C.scale(s, s); shape(ell(0, 0, 120, 120, 40), '#f2ead2', { lw: 12 }); icon(k, 0, 0, .95); A(n, 0, 160, 40, { col: '#fff4da', stroke: LEAD, sw: 9 }); C.restore(); });
}
function renderFrame(t) { T = t; C = X; X.setTransform(1, 0, 0, 1, 0, 0); stage(t); raka(t, sceneOf(t)); subtitle(t);
  C.save(); C.fillStyle = '#3d362e'; C.fillRect(0, 1470, W, 450); for (let y = 1470; y < H; y += 90) for (let x = (y / 90 % 2) * 80 - 80; x < W; x += 160) { C.fillStyle = hash(x + y * 1.7) > .5 ? '#5f574e' : '#564e45'; C.fillRect(x + 3, y + 3, 154, 84); } C.restore();
  A('GABUT PRODUKTIF', 540, 1560, 40, { col: '#e9dcc0', track: 6, a: .8 }); }
