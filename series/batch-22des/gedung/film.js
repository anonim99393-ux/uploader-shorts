// Gimana gedung pencakar langit nggak roboh? — Bauhaus shapes
const RED = '#d8392b', YEL = '#f2c230', BLU = '#2a58b0', BLK = '#161616', CRM = '#efe8d6';
STYLE.ink = BLK;
STYLE.fill = function (p, col) { pathOf(p); C.fillStyle = col; C.fill(); };
STYLE.line = function (p, col = BLK, w = 4, closed = false) { pathOf(p, closed); C.strokeStyle = col; C.lineWidth = w; C.lineJoin = C.lineCap = 'round'; C.stroke(); };
STYLE.shape = function (p, col, o = {}) { this.fill(p, col); if (o.w !== .01 && !String(col).startsWith('rgba')) this.line(p, BLK, (o.w || 4) * .9, true); };
const J = (s, x, y, size, o = {}) => txt(s, x, y, size, Object.assign({ font: 'Jost', weight: 800 }, o));
function rect(x, y, w, h, col) { C.fillStyle = col; C.fillRect(x, y, w, h); }
function circ(x, y, r, col) { C.fillStyle = col; C.beginPath(); C.arc(x, y, Math.max(0, r), 0, 7); C.fill(); }
function chip(t, t0, s, x, y, bg, fg = '#fff', w) { if (t < t0) return; const k = pop(t, t0); C.save(); C.translate(x, y); C.scale(k, k); C.font = '800 44px Jost'; const ww = w || C.measureText(s).width + 56;
  rect(-ww / 2 + 8, -34 + 8, ww, 68, BLK); rect(-ww / 2, -34, ww, 68, bg); J(s, 0, 2, 44, { col: fg, maxW: ww - 30 }); C.restore(); }
// ---------- background composition ----------
function bg(t) { rect(0, 0, W, H, CRM);
  circ(975, 200, 105, RED); rect(0, 340, 30, 900, BLK);
  rect(0, 1250, W, 26, BLK); // ground
  // lower composition (UI zone)
  rect(0, 1276, W, H - 1276, CRM); rect(0, 1470, W, 120, YEL); circ(860, 1700, 170, BLU); rect(120, 1620, 260, 260, RED); rect(0, 1590, W, 14, BLK);
  const tri = [[520, 1880], [700, 1620], [880, 1880]]; C.beginPath(); C.moveTo(...tri[0]); C.lineTo(...tri[1]); C.lineTo(...tri[2]); C.closePath(); C.fillStyle = BLK; C.fill(); }
function title(t, t0, a, b) { const k = t0 <= 0 ? 1 : rp(t, t0, .3); C.save(); C.globalAlpha = k; C.translate((1 - k) * -60, 0);
  J(a, 80, 175, 80, { align: 'left', maxW: 780 }); if (b) { rect(80, 232, 18, 18, RED); J(b, 112, 242, 46, { align: 'left', weight: 500, maxW: 700 }); } C.restore(); }
// ---------- towers ----------
const TX = 650, GY = 1250;
const BLK6 = [[340, 190], [290, 160], [230, 140], [175, 120], [125, 100], [80, 80]];
function bricks(k) { const H0 = 480, n = 18, bw = 400, tw = 240; const rows = Math.floor(n * k + .001);
  for (let r = 0; r < rows; r++) { const y = GY - (r + 1) * H0 / n, w = lerp(bw, tw, (r + .5) / n), iw = lerp(40, 180, (r + .5) / n);
    const x0 = TX - w / 2, rh = H0 / n; const bwid = 52;
    for (let x = x0 - (r % 2) * 26; x < x0 + w; x += bwid) { const xa = Math.max(x, x0), xb = Math.min(x + bwid - 3, x0 + w); if (xb <= xa) continue;
      const inHole = (xa > TX - iw / 2 && xb < TX + iw / 2); rect(xa, y, xb - xa, rh - 3, inHole ? '#f7e9c8' : (r + Math.floor(x / bwid)) % 3 ? RED : '#b52c20'); } }
  return rows; }
function frame(H1, k, skin, core, sway, opt = {}) { C.save(); C.translate(TX, GY); C.rotate(sway); const w = 300, h = H1 * k;
  if (skin > 0) { C.globalAlpha = skin; rect(-w / 2, -h, w, h, BLU); for (let y = -h + 20; y < 0; y += 50) rect(-w / 2 + 10, y, w - 20, 8, '#4f7fd6'); C.globalAlpha = 1; }
  if (core > 0) { rect(-38, -h * core, 76, h * core, YEL); C.strokeStyle = BLK; C.lineWidth = 4; C.strokeRect(-38, -h * core, 76, h * core); }
  C.fillStyle = BLK; for (let x = -w / 2; x <= w / 2 + 1; x += 75) C.fillRect(x - 5, -h, 10, h); for (let y = 0; y > -h; y -= 50) C.fillRect(-w / 2 - 5, y - 5, w + 10, 9); C.fillRect(-w / 2 - 5, -h - 5, w + 10, 10);
  C.restore(); }
function setback(k, sway, ball, opt = {}) { C.save(); C.translate(TX, GY); C.rotate(sway); let y = 0; const n = BLK6.length;
  BLK6.forEach(([w, h], i) => { const kk = clamp(k * n - i); if (kk <= 0) return; const hh = h * kk; rect(-w / 2, y - hh, w, hh, BLU);
    for (let yy = y - 18; yy > y - hh + 8; yy -= 36) rect(-w / 2 + 12, yy - 5, w - 24, 6, '#6d95e0');
    C.strokeStyle = BLK; C.lineWidth = 6; C.strokeRect(-w / 2, y - hh, w, hh); rect(-w / 2 - 6, y - hh - 6, w + 12, 12, i % 2 ? YEL : BLK); y -= hh; });
  if (k >= 1) { rect(-6, y - 70, 12, 70, BLK); circ(0, y - 74, 10, RED); }
  if (ball !== undefined) { const py = -400, L = 80; const bx = Math.sin(ball) * 110, by = py - 40 + Math.cos(ball) * 6; // inside block 4
    C.strokeStyle = BLK; C.lineWidth = 4; C.beginPath(); C.moveTo(-20, py - 80); C.lineTo(bx - 8, by); C.moveTo(20, py - 80); C.lineTo(bx + 8, by); C.stroke(); circ(bx, by + 30, 38, RED); C.lineWidth = 5; C.beginPath(); C.arc(bx, by + 30, 38, 0, 7); C.stroke(); }
  C.restore(); }
function wind(t, a, n = 6, y0 = 500, y1 = 1100) { C.save(); C.strokeStyle = BLU; C.lineWidth = 10; C.lineCap = 'round'; C.globalAlpha = a;
  for (let i = 0; i < n; i++) { const y = lerp(y0, y1, i / (n - 1)), ph = (t * 1.1 + i * .37) % 1, x = 1100 - ph * 380;
    C.beginPath(); C.moveTo(x, y); C.lineTo(x + 150, y); C.stroke(); C.beginPath(); C.arc(x, y - 26, 26, Math.PI / 2, Math.PI * 1.6); C.stroke(); } C.restore(); }
// ---------- Raka ----------
function raka(t, li) { const tk = speaking(t, 'raka'); const cheer = li === 1 || li === 8; const g = Math.sin(t * 5) * .12;
  person(190, GY, .62, { who: 'raka', mouth: talk(t, 'raka'), eyes: li === 4 ? 'wide' : 'open', mood: li === 4 ? 'shock' : 'smile', look: .8,
    armR: cheer ? [2.6 + g, .2] : tk ? [2.0 + g, .5] : [.2, .1], armL: cheer ? [-2.6 - g, -.2] : [-.15, -.1], seed: 11 }); }
// ---------- subtitle ----------
function subtitle(t) { const c = firstChunk(t); if (!c) return; C.font = '700 58px Jost'; const ls = wrapLines(c.text, 840, 58, '700 58px Jost'); const lh = 64, h = ls.length * lh + 36, y1 = 1440, y0 = y1 - h;
  let w = 0; for (const s of ls) w = Math.max(w, C.measureText(s).width); w += 90; const x0 = 540 - w / 2;
  rect(x0 + 10, y0 + 10, w, h, RED); rect(x0, y0, w, h, BLK); rect(x0, y0, 22, h, YEL);
  ls.forEach((s, i) => J(s, 540 + 11, y0 + 18 + lh / 2 + i * lh, 58, { col: '#fff', weight: 700 })); }
// ---------- scenes ----------
function stage(t) { const li = sceneOf(t), a = Ls(li);
  if (li === 0) { title(t, 0, 'GEDUNG 800 METER', 'kok nggak roboh ditiup angin?'); const sw = Math.sin(t * 2.2) * .02; wind(t, 1); setback(1, sw, -sw * 6); chip(t, -1, 'BURJ KHALIFA · 828 M', 290, 520, YEL, BLK); return; }
  if (li === 1) { title(t, a, 'AYO BANGUN', 'dari nol!'); const k = 1 - rp(t, a, .5); if (k > 0) { C.save(); C.translate(TX, GY); C.scale(1, k); C.translate(-TX, -GY); setback(1, 0); C.restore(); }
    const kk = pop(t, a + .5); circ(TX, GY - 160 * kk, 150 * kk, YEL); J('0', TX, GY - 150 * kk, 220 * kk, { col: BLK }); return; }
  if (li === 2) { title(t, a, 'BATU BATA', 'makin tinggi, makin tebal'); bricks(rp(t, a, (Le(2) - a) * .6));
    chip(t, F(2, .55), '16 LANTAI', 230, 560, YEL, BLK); chip(t, F(2, .75), 'DINDING ±2 M', 230, 680, BLU);
    if (t > F(2, .75)) { C.save(); C.strokeStyle = BLK; C.lineWidth = 6; C.beginPath(); C.moveTo(360, 700); C.lineTo(458, 1180); C.stroke(); C.restore(); }
    if (t > F(2, .9)) { const k = pop(t, F(2, .9), .25); C.save(); C.translate(650, 620); C.rotate(-.18); C.scale(k, k); rect(-170, -60, 340, 120, RED); C.strokeStyle = BLK; C.lineWidth = 8; C.strokeRect(-170, -60, 340, 120); J('MENTOK!', 0, 4, 72, { col: '#fff' }); C.restore(); }
    return; }
  if (li === 3) { title(t, a, 'RANGKA LOGAM', 'rangka yang nahan beban'); frame(700, rp(t, a, 2.4), rp(t, F(3, .72), .8), 0, 0); chip(t, F(3, .35), '1885 · CHICAGO', 230, 520, YEL, BLK); chip(t, F(3, .72), 'TEMBOK = KULIT', 230, 640, BLU); return; }
  if (li === 4) { title(t, a, 'ANGIN KENCENG', 'gedungnya goyang!'); const sw = Math.sin((t - a) * 4) * .07 * rp(t, a, .6); wind(t, 1); frame(700, 1, 1, 0, sw); chip(t, F(4, .5), 'GOYANG!', 230, 560, RED); return; }
  if (li === 5) { title(t, a, 'INTI BETON', 'tulang punggung gedung'); const amp = lerp(.07, .015, rp(t, F(5, .3), 1.5)); const sw = Math.sin((t - a) * 4) * amp; wind(t, .8); frame(700, 1, 1, rp(t, a + .2, 1.2), sw); chip(t, F(5, .35), 'INTI BETON', 230, 560, YEL, BLK); return; }
  if (li === 6) { title(t, a, 'BENTUK BERTINGKAT', 'pusaran angin jadi bingung'); setback(rp(t, a, 1.6), Math.sin(t * 3) * .008);
    C.save(); C.strokeStyle = BLU; C.lineWidth = 9; for (let i = 0; i < 5; i++) { const ph = ((t - a) * .5 + i * .2) % 1, x = 1060 - ph * 260, y = 520 + i * 130, r = 34 * (1 - ph * .6);
      for (let j = 0; j < (ph > .55 ? 3 : 1); j++) { C.beginPath(); C.arc(x + j * 30, y + j * 24 - (j ? 20 : 0), r / (j ? 2 : 1), 0, Math.PI * 1.5); C.stroke(); } } C.restore();
    chip(t, F(6, .3), 'BERTINGKAT', 230, 560, YEL, BLK); chip(t, F(6, .65), 'ANGIN PECAH', 230, 680, BLU); return; }
  if (li === 7) { title(t, a, 'BOLA BAJA 660 TON', 'Taipei 101 · ngelawan goyangan'); const z = lerp(1, 1.75, ease(rp(t, a, 1.2))); const sw = Math.sin((t - a) * 2.4) * .03;
    const fy = lerp(760, 830, ease(rp(t, a, 1.2))); C.save(); C.beginPath(); C.rect(40, 300, 1000, 945); C.clip(); C.translate(TX, 760); C.scale(z, z); C.translate(-TX, -fy); setback(1, sw, -sw * 9); C.restore();
    chip(t, F(7, .3), '660 TON', 230, 560, RED); chip(t, F(7, .6), 'LAWAN ARAH', 230, 680, YEL, BLK); return; }
  if (li === 8) { title(t, a, 'TETAP BERDIRI!', 'walau badai datang'); C.save(); C.strokeStyle = BLU; C.lineWidth = 5; for (let i = 0; i < 40; i++) { const x = (hash(i) * 1200 + (t * 500)) % 1200 - 60, y = (hash(i + 9) * 900 + t * 900) % 900 + 340; C.beginPath(); C.moveTo(x, y); C.lineTo(x - 30, y + 60); C.stroke(); } C.restore();
    if ((t * 2) % 1.6 < .12) { C.save(); C.fillStyle = YEL; C.beginPath(); C.moveTo(900, 340); C.lineTo(850, 520); C.lineTo(900, 520); C.lineTo(840, 720); C.lineTo(960, 470); C.lineTo(910, 470); C.lineTo(960, 340); C.closePath(); C.fill(); C.restore(); }
    wind(t, 1); const sw = Math.sin(t * 3) * .01; setback(1, sw, -sw * 8); return; }
  if (li === 9) { title(t, a, 'BANGUNAN APA LAGI?', 'tulis di komen!'); C.save(); C.translate(TX + 160, GY); C.scale(.7, .7); C.translate(-TX, -GY); setback(1, 0); C.restore();
    chip(t, a + .3, 'JEMBATAN?', 300, 560, YEL, BLK); chip(t, a + .6, 'TEROWONGAN?', 300, 680, BLU); chip(t, a + .9, 'BANDARA?', 300, 800, RED);
    if (t > F(9, .55)) { const k = pop(t, F(9, .55)); C.save(); C.translate(560, 420); C.scale(k, k); rect(-330 + 10, -50 + 10, 660, 100, BLK); rect(-330, -50, 660, 100, YEL); J('FOLLOW GABUT PRODUKTIF', 0, 4, 46, { maxW: 610 }); C.restore(); } return; }
  { title(t, a, 'JANGAN LUPA...', 'like, komen, share, subscribe'); const BG = [[RED, 'c'], [YEL, 's'], [BLU, 't'], [BLK, 'c']];
    endTimes(li).forEach(([k, n, t0], i) => { if (t < t0) return; const x = i % 2 ? 800 : 470, y = i < 2 ? 520 : 830, s = pop(t, t0); C.save(); C.translate(x, y); C.scale(s, s);
      const [col, sh] = BG[i]; if (sh === 'c') circ(0, 0, 125, col); else if (sh === 's') rect(-118, -118, 236, 236, col); else { C.fillStyle = col; C.beginPath(); C.moveTo(-135, 105); C.lineTo(0, -135); C.lineTo(135, 105); C.closePath(); C.fill(); }
      icon(k, 0, sh === 't' ? 15 : 0, .95, { a: i === 2 ? '#7cc46a' : i === 1 ? '#5ab0d8' : undefined, b: '#f2a65a' }); J(n, 0, 165, 40, {}); C.restore(); }); }
}
function renderFrame(t) { T = t; C = X; X.setTransform(1, 0, 0, 1, 0, 0); bg(t); stage(t); raka(t, sceneOf(t)); subtitle(t); }
