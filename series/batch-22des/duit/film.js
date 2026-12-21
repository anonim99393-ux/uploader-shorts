// Duit Rp10.000 di masa depan — Art Deco
const GD = '#d4af37', LG = '#f1d98a', BK = '#0d0d0f', EM = '#1f7a5c', CR = '#f4ecd6';
STYLE.ink = GD;
STYLE.fill = function (p, col) { pathOf(p); C.fillStyle = col; C.fill(); };
STYLE.line = function (p, col = GD, w = 4, closed = false) { pathOf(p, closed); C.strokeStyle = col === '#2a2420' ? '#1a1410' : col; C.lineWidth = w; C.lineJoin = C.lineCap = 'round'; C.stroke(); };
STYLE.shape = function (p, col, o = {}) { this.fill(p, col); if (o.w === .01 || String(col).startsWith('rgba')) return; pathOf(p); C.strokeStyle = o.ink || '#1a1410'; C.lineWidth = 4; C.stroke(); };
const L = (s, x, y, size, o = {}) => txt(s, x, y, size, Object.assign({ font: 'Lime', weight: 400, col: GD }, o));
const Jo = (s, x, y, size, o = {}) => txt(s, x, y, size, Object.assign({ font: 'Jos', weight: 700, col: CR }, o));
function R(x, y, w, h) { return resample([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], 14); }
function gframe(x, y, w, h, col = GD, step = 18) { C.save(); C.strokeStyle = col; C.lineWidth = 4; const p = (d) => { C.beginPath(); C.moveTo(x + d + step, y + d); C.lineTo(x + w - d - step, y + d); C.lineTo(x + w - d, y + d + step); C.lineTo(x + w - d, y + h - d - step); C.lineTo(x + w - d - step, y + h - d); C.lineTo(x + d + step, y + h - d); C.lineTo(x + d, y + h - d - step); C.lineTo(x + d, y + d + step); C.closePath(); C.stroke(); }; p(0); C.lineWidth = 1.5; p(10); C.restore(); }
function bg(t) { C.fillStyle = BK; C.fillRect(0, 0, W, H);
  C.save(); C.translate(540, 360); for (let i = 0; i < 25; i++) { const a = Math.PI + i / 24 * Math.PI; C.strokeStyle = i % 2 ? 'rgba(212,175,55,.35)' : 'rgba(212,175,55,.15)'; C.lineWidth = i % 2 ? 3 : 8; C.beginPath(); C.moveTo(Math.cos(a) * 60, Math.sin(a) * 60); C.lineTo(Math.cos(a) * 700, Math.sin(a) * 700); C.stroke(); } C.restore();
  gframe(40, 40, 1000, 1250); // stage frame
  // steps
  C.fillStyle = '#1a1712'; C.fillRect(60, 1240, 960, 40); for (let i = 0; i < 3; i++) { C.strokeStyle = GD; C.lineWidth = 3; C.strokeRect(60 + i * 30, 1240 + i * 12, 960 - i * 60, 12); }
  // lower deco
  C.save(); C.strokeStyle = 'rgba(212,175,55,.55)'; C.lineWidth = 3; for (let k = 0; k < 6; k++) { C.beginPath(); C.arc(540, 1920, 120 + k * 70, Math.PI, 0); C.stroke(); }
  for (let x = 60; x < 1020; x += 60) { C.beginPath(); C.moveTo(x, 1500); C.lineTo(x + 30, 1530); C.lineTo(x + 60, 1500); C.stroke(); } C.restore();
  L('GABUT PRODUKTIF', 540, 1590, 40, { col: LG, track: 6 }); }
function title(t, t0, a, b) { const k = t0 <= 0 ? 1 : rp(t, t0, .35); C.save(); C.globalAlpha = k; L(a, 540, 170, 78, { col: LG, maxW: 900, shadow: '#5a4410', sx: 4, sy: 5 }); if (b) Jo(b, 540, 245, 40, { col: GD, track: 4, maxW: 880 }); C.restore();
  C.save(); C.strokeStyle = GD; C.lineWidth = 2; C.beginPath(); C.moveTo(200, 290); C.lineTo(880, 290); C.stroke(); C.fillStyle = GD; C.beginPath(); C.moveTo(540, 278); C.lineTo(552, 290); C.lineTo(540, 302); C.lineTo(528, 290); C.fill(); C.restore(); }
function note(cx, cy, s, val = '10.000', col = '#7a58a8') { C.save(); C.translate(cx, cy); C.scale(s, s); shape(R(-260, -125, 520, 250), col, { ink: GD }); gframe(-250, -115, 500, 230, LG, 14);
  shape(ell(-150, 0, 70, 80, 30), '#9b7cc8', { ink: LG }); L(val, 70, -10, 84, { col: CR }); Jo('RUPIAH', 70, 60, 30, { col: LG, track: 8 }); C.restore(); }
function tag(cx, cy, s, val) { C.save(); C.translate(cx, cy); C.scale(s, s); shape([[-200, -70], [170, -70], [230, 0], [170, 70], [-200, 70]], CR, { ink: GD }); shape(ell(180, 0, 14, 14, 12), BK, { ink: GD }); L(val, -20, 4, 70, { col: BK }); C.restore(); }
function coin(cx, cy, r, val) { shape(ell(cx, cy, r, r, 40), GD, { ink: '#8a6d1c' }); C.save(); C.strokeStyle = LG; C.lineWidth = 3; C.beginPath(); C.arc(cx, cy, r * .8, 0, 7); C.stroke(); C.restore(); L(val, cx, cy + 4, r * .6, { col: BK }); }
function chip(t, t0, s, x, y, col = EM) { if (t < t0) return; const k = pop(t, t0); C.save(); C.translate(x, y); C.scale(k, k); C.font = '700 54px Jos'; const w = C.measureText(s).width + 70; shape(R(-w / 2, -48, w, 96), col, { ink: GD }); Jo(s, 0, 4, 54, { col: CR }); C.restore(); }
// ---------- characters ----------
function chars(t, li) { const rT = speaking(t, 'raka'), qT = speaking(t, 'raka27'); const g = Math.sin(t * 5) * .12;
  const shock = li === 7; const shrug = li === 5;
  person(220, 1240, .6, { who: 'raka', mouth: talk(t, 'raka'), look: .7, eyes: shock ? 'wide' : 'open', mood: shock ? 'shock' : 'smile', armR: shrug ? [1.2, 1.2] : rT ? [2.0 + g, .5] : [.2, .1], armL: shrug ? [-1.2, -1.2] : [-.15, -.1], seed: 11 });
  person(860, 1240, .6, { who: 'raka27', mouth: talk(t, 'raka27'), look: -.7, mood: qT ? 'smile' : 'flat', armL: qT ? [-2.0 - g, -.5] : [-.15, -.1], armR: [.15, .1], seed: 17 }); }
function subtitle(t) { const c = firstChunk(t); if (!c) return; const f = '700 56px Jos'; const ls = wrapLines(c.text, 860, 56, f); const lh = 62, h = ls.length * lh + 40, y1 = 1450, y0 = y1 - h;
  C.font = f; let w = 0; for (const s of ls) w = Math.max(w, C.measureText(s).width); w += 90; C.fillStyle = '#121014'; C.fillRect(540 - w / 2, y0, w, h); gframe(540 - w / 2, y0, w, h, c.spk === 'raka' ? '#e8873a' : '#2fc4b4', 14);
  ls.forEach((s, i) => Jo(s, 540, y0 + 22 + lh / 2 + i * lh, 56)); }
// ---------- scenes ----------
function stage(t) { const li = sceneOf(t), a = Ls(li);
  if (li === 0) { title(t, 0, 'Rp10.000', 'di masa depan bisa beli apa?'); note(540, 560, .95); L('2027?', 540, 820, 110, { col: LG, shadow: '#5a4410' }); return; }
  if (li === 1 || li === 2) { title(t, Ls(1), 'CUMA SETAHUN', 'bedanya dikit'); const k = ease(rp(t, F(1, .4), .6)); C.save(); C.translate(540, 620); C.scale(1.2,1.2); shape(R(-170, -190, 340, 380), CR, { ink: GD }); shape(R(-170, -190, 340, 90), '#b8322c', { ink: GD });
    C.scale(1, Math.abs(Math.cos(k * Math.PI))); L(k < .5 ? '2026' : '2027', 0, 50, 120, { col: BK }); C.restore(); if (li === 2) L('?', 800, 520, 140, { col: LG }); return; }
  if (li === 3) { title(t, a, 'INFLASI', 'harga naik pelan-pelan'); tag(540, 560, 1.15, 'Rp10.000'); const k = rp(t, a + .6, 1.6); C.save(); C.strokeStyle = '#3fd08a'; C.lineWidth = 14; C.lineCap = 'round'; C.beginPath(); C.moveTo(360, 920); C.lineTo(540, 840 - 50 * k); C.lineTo(720, 800 - 90 * k); C.stroke(); C.restore();
    chip(t, F(3, .6), 'TARGET BI 2,5% ± 1%', 540, 400); return; }
  if (li === 4) { title(t, a, 'TAHUN DEPAN', 'kira-kira segini'); const k = ease(rp(t, F(4, .45), 1.4)); const v = Math.round(10000 + 250 * k); tag(540, 600, 1.3, 'Rp' + v.toLocaleString('id-ID')); if (k >= 1) chip(t, F(4, .75), '+2,5%', 540, 780, '#b8322c'); return; }
  if (li === 5) { title(t, a, 'CUMA Rp250?', 'santai dong...'); coin(540, 600, 150 * pop(t, a), '250'); return; }
  if (li === 6) { title(t, a, 'TAPI NUMPUK', 'naik 3% setahun'); const n = 9; for (let i = 0; i < n; i++) { const yr = i * 3, v = Math.pow(1.03, yr), k = rp(t, a + .3 + i * .18, .3), h = 260 * v * k;
      C.fillStyle = i === n - 1 ? '#b8322c' : EM; C.fillRect(170 + i * 85, 820 - h * .8, 60, h * .8); C.strokeStyle = GD; C.lineWidth = 3; C.strokeRect(170 + i * 85, 820 - h * .8, 60, h * .8); Jo(String(yr), 200 + i * 85, 855, 34, { col: LG }); }
    Jo('TAHUN', 540, 895, 34, { col: GD, track: 6 }); if (t > F(6, .7)) chip(t, F(6, .7), 'HARGA x2 DALAM 24 TAHUN', 540, 400, '#b8322c'); return; }
  if (li === 7) { title(t, a, 'DUIT DI BAWAH KASUR', 'makin lama makin nggak berharga'); const k = ease(rp(t, a + .4, 2.2)); C.save(); C.globalAlpha = 1 - .7 * k; note(540, 600 + 30 * k, .8 - .2 * k); C.restore();
    shape(R(220, 470, 640, 170), '#e9e2cf', { ink: GD }); for (let x = 260; x < 850; x += 50) { C.fillStyle = 'rgba(31,122,92,.35)'; C.fillRect(x, 475, 20, 160); } shape(ell(340, 480, 90, 40, 24), CR, { ink: GD }); return; }
  if (li === 8) { title(t, a, 'TIPSNYA', 'bukan saran investasi, cuma logika'); chip(t, F(8, .25), 'SIMPEN YANG HASILNYA', 540, 460, EM); chip(t, F(8, .25) + .15, 'NGALAHIN INFLASI', 540, 540, EM); chip(t, F(8, .7), 'BELANJA YANG PERLU AJA', 540, 680, '#7a58a8'); return; }
  if (li === 9) { title(t, a, 'Rp10.000 BUAT APA?', 'tulis di komen!'); note(540, 560, .7); if (t > F(9, .6)) { const k = pop(t, F(9, .6)); C.save(); C.translate(540, 830); C.scale(k, k); shape(R(-320, -52, 640, 104), '#b8322c', { ink: GD }); L('FOLLOW GABUT PRODUKTIF', 0, 4, 44, { col: CR, maxW: 600 }); C.restore(); } return; }
  title(t, a, 'JANGAN LUPA', 'like · komen · share · subscribe');
  endTimes(li).forEach(([k, n, t0], i) => { if (t < t0) return; const x = i % 2 ? 700 : 380, y = i < 2 ? 480 : 760, s = pop(t, t0); C.save(); C.translate(x, y); C.scale(s, s); shape(ell(0, 0, 115, 115, 40), '#16140f', { ink: GD }); C.strokeStyle = GD; C.lineWidth = 2; C.beginPath(); C.arc(0, 0, 100, 0, 7); C.stroke(); icon(k, 0, 0, .85); Jo(n, 0, 150, 36, { col: LG, track: 3 }); C.restore(); });
}
function renderFrame(t) { T = t; C = X; X.setTransform(1, 0, 0, 1, 0, 0); bg(t); stage(t); chars(t, sceneOf(t)); subtitle(t); }
