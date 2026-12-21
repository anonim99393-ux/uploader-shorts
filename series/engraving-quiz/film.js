// Mana Paling Tua? — copperplate engraving quiz plate
BOIL = 0; let WASH = true;
// ---------- objects (local coords ~ ±300) ----------
const OBJ = {
  toilet() {
    shape(rrect(-40, -175, 80, 185, 10), '#8d9ca4', { tone: .45, seed: 3 });           // pipe
    shape(rrect(-170, -300, 340, 135, 14), '#8d9ca4', { tone: .4, seed: 4 });          // cistern
    shape(rrect(-185, -318, 370, 26, 8), '#a8743f', { tone: .35, seed: 5 });           // cistern lid
    line([[120, -168], [122, -120], [118, -70], [121, -30]], INK, 3);                   // chain
    shape(rrect(102, -40, 38, 64, 16), '#a8743f', { tone: .3, seed: 6 });             // handle
    shape(rrect(-240, 10, 480, 250, 12), '#a8743f', { tone: .42, seed: 7 });           // wooden box
    shape([[-252, -8], [252, -8], [240, 22], [-240, 22]], '#8a5a2c', { tone: .5, seed: 8 }); // seat rim
    shape(ell(0, 4, 150, 34, 30), '#c79a5e', { tone: .3, seed: 9 });                   // seat
    shape(ell(0, 6, 92, 20, 26), '#3a2e26', { tone: .9, seed: 10 });                   // hole
    shape(rrect(-200, 60, 160, 160, 8), '#a8743f', { tone: .5, seed: 11 }); shape(rrect(40, 60, 160, 160, 8), '#a8743f', { tone: .5, seed: 12 }); // panels
    for (const [x, y] of [[-70, -40], [-62, -10]]) shape(ell(x, y, 7, 11, 10), '#9fc6d8', { tone: .2, seed: 13 }); // drops
  },
  sikat() { C.save(); C.rotate(-.38);
    shape(rrect(-280, -24, 440, 48, 24), '#e7d4a6', { tone: .3, seed: 21, ang: .1, sp: 6.5 });
    shape(ell(-282, 0, 34, 34, 22), '#e7d4a6', { tone: .35, seed: 22 });
    shape(rrect(140, -32, 140, 64, 22), '#e7d4a6', { tone: .32, seed: 23, ang: .1 });
    for (let i = 0; i < 5; i++) { const x = 158 + i * 24; shape([[x, -28], [x + 18, -28], [x + 22, -112 - (i % 2) * 8], [x - 4, -112 - (i % 2) * 8]], '#6b4a2e', { tone: .75, seed: 24 + i, ang: 1.5, sp: 4.5, hw: 1.6 }); }
    for (const x of [-120, -40, 40]) line([[x, -24], [x, 24]], INK, 2);
    C.restore(); },
  kaca() {
    shape([[-128, -80], [-98, -84], [6, -214], [-12, -226]], '#7a4a2a', { tone: .45, seed: 31 });
    shape([[128, -80], [98, -84], [-6, -214], [12, -226]], '#7a4a2a', { tone: .5, seed: 32 });
    shape(ell(0, -220, 20, 20, 16), '#b08a4a', { tone: .4, seed: 33 });
    for (const s of [-1, 1]) { shape(ell(s * 125, 40, 118, 118, 40), '#7a4a2a', { tone: .45, seed: 34 + s }); shape(ell(s * 125, 40, 92, 92, 36), '#cfe2ea', { tone: .12, seed: 36 + s, sp: 9 });
      line([[s * 125 - 50, -10], [s * 125 - 20, -38]], INK, 3); }
  },
  garpu() { C.save(); C.rotate(.32);
    shape([[-12, -40], [12, -40], [16, 230], [-16, 230]], '#c49a4c', { tone: .4, seed: 41, ang: 1.6, sp: 6 });
    shape(ell(0, 255, 30, 36, 22), '#c49a4c', { tone: .45, seed: 42 });
    for (const y of [40, 120, 200]) shape(ell(0, y, 22, 10, 16), '#a87c34', { tone: .55, seed: 43 + y });
    shape([[-62, -36], [62, -36], [52, -70], [-52, -70]], '#c49a4c', { tone: .45, seed: 44 });
    shape([[-60, -66], [-34, -66], [-40, -280], [-48, -292], [-58, -280]], '#c49a4c', { tone: .4, seed: 45, ang: 1.6, sp: 5.5 });
    shape([[34, -66], [60, -66], [58, -280], [48, -292], [40, -280]], '#c49a4c', { tone: .5, seed: 46, ang: 1.6, sp: 5.5 });
    C.restore(); },
};
const KEYS = ['sikat', 'toilet', 'kaca', 'garpu'];
const CACHE = {};
function buildCaches() { const old = C;
  for (const k of KEYS) for (const w of [0, 1]) { const c = mk(700, 700), g = c.getContext('2d'); C = g; WASH = !!w; g.translate(350, 350); OBJ[k](); CACHE[k + w] = c; }
  C = old; WASH = true; }
// wash switch: mono caches skip colour
const _fill = STYLE.fill; STYLE.fill = function (p, col, o = {}) { return _fill.call(this, p, col, WASH ? o : Object.assign({}, o, { noWash: true })); };
// draw an object: rev = cut sweep 0..1, col = colour bloom 0..1
function obj(k, x, y, s, rev = 1, col = 1, rot = 0) { if (rev <= 0) return; C.save(); C.translate(x, y); C.rotate(rot); C.scale(s, s);
  C.save(); if (rev < 1) { const d = lerp(-520, 520, rev); C.beginPath(); C.moveTo(-600, -600); C.lineTo(d + 120, -600); for (let i = 0; i <= 12; i++) { const yy = -600 + i * 100; C.lineTo(d - (yy) * .35 + (hash(i * 3.3) - .5) * 26, yy); } C.lineTo(-600, 600); C.closePath(); C.clip(); }
  C.drawImage(CACHE[k + 0], -350, -350);
  if (col > 0) { C.beginPath(); const R = col * 520; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, rr = R * (1 + (hash(i * 7.1 + k.length) - .5) * .18); i ? C.lineTo(-60 + Math.cos(a) * rr, -60 + Math.sin(a) * rr) : C.moveTo(-60 + Math.cos(a) * rr, -60 + Math.sin(a) * rr); } C.closePath(); C.clip(); C.drawImage(CACHE[k + 1], -350, -350); }
  C.restore(); C.restore(); }
const ramp = (t, a, d = .5) => clamp((t - a) / d);
// ---------- icons (end card) ----------
function icon(kind, cx, cy, s) { C.save(); C.translate(cx, cy); C.scale(s, s);
  if (kind === 'like') { shape(rrect(-60, -10, 40, 80, 8), '#d77a3a', { tone: .45 }); shape([[-14, -6], [10, -70], [34, -66], [30, -14], [64, -14], [68, 10], [58, 70], [-14, 70]], '#e8a060', { tone: .35, seed: 2 }); }
  if (kind === 'komen') { shape(ell(0, -8, 74, 56, 30), '#7fb4c8', { tone: .35 }); shape([[-30, 36], [-50, 74], [6, 44]], '#7fb4c8', { tone: .4, seed: 3 }); for (const x of [-30, 0, 30]) shape(ell(x, -8, 8, 8, 10), INK, { tone: -1 }); }
  if (kind === 'share') { shape([[-60, 50], [-60, 0], [10, -20], [10, -55], [70, 0], [10, 55], [10, 20], [-30, 25]], '#9cbf6a', { tone: .4 }); }
  if (kind === 'bell') { shape([[-50, 40], [-44, -20], [-28, -50], [0, -62], [28, -50], [44, -20], [50, 40], [64, 54], [-64, 54]], '#e2b84a', { tone: .4 }); shape(ell(0, 66, 16, 12, 14), '#a87c34', { tone: .5, seed: 4 }); shape(ell(0, -66, 9, 9, 10), '#a87c34', { tone: .5, seed: 5 }); }
  C.restore(); }
// ---------- layout pieces ----------
function plate() { C.save(); C.strokeStyle = 'rgba(80,55,30,.35)'; C.lineWidth = 3; C.strokeRect(34, 34, W - 68, H - 68); C.strokeStyle = 'rgba(255,250,235,.8)'; C.lineWidth = 2; C.strokeRect(38, 38, W - 76, H - 76); C.restore();
  rule(62, 62, W - 62, 62, 3); rule(62, H - 62, W - 62, H - 62, 3); rule(62, 62, 62, H - 62, 3); rule(W - 62, 62, W - 62, H - 62, 3);
  rule(72, 72, W - 72, 72, 1); rule(72, H - 72, W - 72, H - 72, 1); rule(72, 72, 72, H - 72, 1); rule(W - 72, 72, W - 72, H - 72, 1);
  etext('Gabut Produktif del. et sculp.', 100, 1500, 30, { italic: true, weight: 500, align: 'left' }); etext('PL. IV', 980, 1500, 30, { align: 'right', weight: 600, track: 3 });
  etext('*tahun = perkiraan sejarawan · sumber di deskripsi', 540, 1548, 26, { italic: true, weight: 400 });
  }
function title(t, t0, big, sub) { const k = t0 <= 0.01 ? 1 : ramp(t, t0, .55);
  rule(110, 100, 970, 100, 2.4); rule(110, 108, 970, 108, .9);
  etext(big, 540, 180, 84, { cut: k, track: 4, maxW: 880 }); if (sub) etext(sub, 540, 262, 42, { italic: true, weight: 500, cut: t0 <= .01 ? 1 : ramp(t, t0 + .4, .5), maxW: 860 });
  rule(110, 310, 970, 310, .9); rule(110, 318, 970, 318, 2.4); }
function bigDate(t, t0, s, y = 935, size = 124) { if (t < t0) return; etext(s, 540, y, size, { cut: ramp(t, t0, .45), track: 6 }); }
function note(t, t0, s, y, size = 44, o = {}) { if (t < t0) return; etext(s, 540, y, size, Object.assign({ cut: ramp(t, t0, Math.max(.3, s.length / 40)), maxW: 680 }, o)); }
function rankR(t, t0, n, x = 170, y = 430) { if (t < t0) return; const k = eob(ramp(t, t0, .4)); roundel(x, y, 62 * k, () => { etext(String(n), x, y + 4, 78 * k, {}); }, { plain: false }); }
// ---------- timeline ruler (bottom margin) ----------
const YR = [['garpu', 350, 8, 2.4, 1690], ['kaca', 1285, 6, 3.0, 1690], ['sikat', 1498, 4, 3.3, 1690], ['toilet', 1596, 2, 2.4, 1612]];
function ruler(t) { const x0 = 130, x1 = 950, y = 1770, X = yr => lerp(x0, x1, yr / 2026);
  etext('GARIS WAKTU', 100, 1600, 30, { track: 6, weight: 600, align: 'left' }); rule(x0, y, x1, y, 3);
  for (let yr = 0; yr <= 2000; yr += 500) { rule(X(yr), y - 14, X(yr), y + 14, 2); etext(String(yr), X(yr), y + 40, 28, { weight: 600 }); }
  rule(X(2026), y - 22, X(2026), y + 22, 3); etext('2026', X(2026), y - 42, 26, { weight: 700 });
  const hook = t < Ls(2);
  for (const [k, yr, li, off, my] of YR) { const t0 = hook ? 1e9 : Ls(li) + off; if (t < t0) continue; const kk = eob(ramp(t, t0, .35)); const x = X(yr);
    rule(x, my + 34, x, y, 1.4); roundel(x, my, 34 * kk, () => obj(k, x, my, .085 * kk, 1, 1), { plain: true }); } }
// ---------- busts ----------
function busts(t) { const l = lineAt(t); const spk = l ? l.spk : null; const li = l ? l.i : -1;
  C.save(); C.beginPath(); C.rect(0, 0, W, 1292); C.clip();
  // Raka
  const rTalk = spk === 'raka'; const shock = li === 3 && t < Ls(3) + 1.2 || li === 7;
  const g = rTalk ? Math.sin(t * 5) * .15 : 0;
  person(180, 1410, .6, { who: 'raka', mouth: mouthOf(t, 'raka'), eyes: shock ? 'wide' : 'open', mood: shock ? 'shock' : 'smile', look: rTalk ? 0 : 1, seed: 11,
    armR: rTalk ? (li >= 10 ? [1.3 + g, .6] : [2.1 + g, .5]) : [.15, .1], armL: [-.15, -.1], blink: !shock });
  // Raka 2027
  const qTalk = spk === 'raka27';
  person(900, 1410, .6, { who: 'raka27', mouth: mouthOf(t, 'raka27'), eyes: 'open', mood: qTalk ? 'smile' : 'flat', look: qTalk ? 0 : -1, seed: 17,
    armL: qTalk ? [-2.2 - Math.sin(t * 3) * .1, -.5] : [-.15, -.1], armR: [.15, .1] });
  C.restore(); rule(90, 1294, 990, 1294, 2); }
// ---------- subtitle slip ----------
function subtitle(t) { let c = chunkAt(t); if (!c && t < D.lines[0].s) c = Object.assign({ spk: D.lines[0].spk }, D.lines[0].chunks[0]); if (!c) return;
  const font = 'italic 600 60px BodI'; const ls = wrapLines(c.text, 820, 60, font); const lh = 66; const h = ls.length * lh + 40, y1 = 1438, y0 = y1 - h;
  C.font = font; let w = 0; for (const s of ls) w = Math.max(w, C.measureText(s).width); w = Math.max(w + 110, 300); const x0 = 540 - w / 2;
  const p = []; const N = 30; for (let i = 0; i <= N; i++) p.push([x0 + w * i / N, y0 + (hash(i * 1.7 + c.s) - .5) * 5]); for (let i = 0; i <= 6; i++) p.push([x0 + w + (hash(i * 2.9) - .5) * 5, y0 + h * i / 6]);
  for (let i = N; i >= 0; i--) p.push([x0 + w * i / N, y1 + (hash(i * 3.1 + c.s) - .5) * 5]); for (let i = 6; i >= 0; i--) p.push([x0 + (hash(i * 4.3) - .5) * 5, y0 + h * i / 6]);
  C.save(); C.shadowColor = 'rgba(60,40,20,.25)'; C.shadowOffsetX = 4; C.shadowOffsetY = 6; C.shadowBlur = 8; C.beginPath(); p.forEach((q, i) => i ? C.lineTo(q[0], q[1]) : C.moveTo(q[0], q[1])); C.closePath(); C.fillStyle = '#f7f0df'; C.fill(); C.restore();
  C.save(); C.globalCompositeOperation = 'multiply'; C.fillStyle = c.spk === 'raka' ? 'rgba(232,135,58,.85)' : 'rgba(31,163,154,.8)'; C.fillRect(x0 + 14, y0 + 14, 22, h - 28); C.restore();
  ls.forEach((s, i) => etext(s, 540 + 14, y0 + 20 + lh / 2 + i * lh, 60, { italic: true, weight: 600 })); }
// ---------- stage per line ----------
const CELLS = [[300, 520], [780, 520], [300, 840], [780, 840]], NAMES = ['SIKAT GIGI', 'TOILET SIRAM', 'KACAMATA', 'GARPU'];
function stage(t) {
  const S = i => Ls(i);
  if (t < S(2)) { // hook
    title(t, 0, 'MANA PALING TUA?', 'tebak dulu sebelum jawabannya keluar');
    KEYS.forEach((k, i) => { const [x, y] = CELLS[i]; const hi = t > S(1) && Math.floor((t - S(1)) * 3) % 4 === i;
      C.save(); C.strokeStyle = INK; C.lineWidth = hi ? 5 : 2.6; C.beginPath(); C.ellipse(x, y, 205, 140, 0, 0, 7); C.stroke(); C.lineWidth = 1; C.beginPath(); C.ellipse(x, y, 214, 149, 0, 0, 7); C.stroke(); C.restore();
      obj(k, x, y - 28 + Math.sin(t * 2 + i) * 4, .34, 1, 1); etext(NAMES[i], x, y + 98, 34, { track: 3 });
      roundel(x - 175, y - 105, 30, () => etext('ABCD'[i], x - 175, y - 102, 36, {})); });
    return; }
  if (t < S(3)) { const a = S(2); title(t, a, 'NO. 4 · PALING MUDA', 'toilet siram'); rankR(t, a + .3, 4);
    obj('toilet', 540, 620, .8, ramp(t, a, 1.2), ramp(t, a + 2.2, 1.3)); bigDate(t, a + 2.4, '1596'); note(t, a + 4.6, 'SEKITAR 430 TAHUN LALU', 1018); note(t, a + 5.4, 'John Harington, Inggris', 1072, 34, { italic: true, weight: 500 }); return; }
  if (t < S(4)) { const a = S(3); title(t, a, 'HAH?!', 'sikat gigi lebih tua dari toilet?');
    obj('sikat', 320, 640, .55, ramp(t, a, .6), 0); obj('toilet', 770, 640, .5, 1, 1); etext('?', 545, 650, 200, { cut: ramp(t, a + .3, .2) }); return; }
  if (t < S(5)) { const a = S(4); title(t, a, 'NO. 3 · SIKAT GIGI', 'sikat gigi berbulu'); rankR(t, a + .3, 3);
    obj('sikat', 500, 640, 1.0, ramp(t, a, 1.1), ramp(t, a + 2.4, 1.3)); bigDate(t, a + 3.3, '1498'); note(t, a + 4.2, 'CINA · SEKITAR 528 TAHUN LALU', 1018);
    if (t > a + 5.3) { const k = eob(ramp(t, a + 5.3, .5)); C.save(); C.strokeStyle = INK; C.lineWidth = 1.4; C.beginPath(); C.moveTo(650, 520); C.lineTo(800, 470); C.stroke(); C.restore();
      roundel(845, 455, 118 * k, () => { C.save(); C.translate(845, 455); C.scale(k * 2.6, k * 2.6); C.rotate(-.38); for (let i = 0; i < 9; i++) { const x = -48 + i * 12; shape([[x, 30], [x + 7, 30], [x + 9, -40 - (i % 3) * 4], [x - 2, -40 - (i % 3) * 4]], '#6b4a2e', { tone: .7, ang: 1.5, sp: 3.2, hw: 1.1, w: 2 }); } C.restore(); });
      etext('rambut babi', 845, 605, 34, { italic: true, weight: 600, cut: ramp(t, a + 5.6, .4) }); }
    if (t > a + 6.5) { C.save(); C.strokeStyle = INK; C.lineWidth = 1.4; C.beginPath(); C.moveTo(330, 720); C.lineTo(270, 820); C.stroke(); C.restore(); etext('gagang tulang', 270, 850, 34, { italic: true, weight: 600, cut: ramp(t, a + 6.5, .4) }); }
    return; }
  if (t < S(6)) { const a = S(5); title(t, a, 'KACAMATA?', 'pasti lebih baru... kan?'); obj('kaca', 540, 650, .85, ramp(t, a, .9), 0); return; }
  if (t < S(7)) { const a = S(6); title(t, a, 'NO. 2 · KACAMATA', 'salah tebak!'); rankR(t, a + .3, 2);
    obj('kaca', 540, 650, .85, 1, ramp(t, a + 2.0, 1.3)); bigDate(t, a + 3.0, '1280-AN', 935, 112); note(t, a + 5.0, 'ITALIA · LEBIH DARI 700 TAHUN', 1018);
    if (t < a + 2.4) { const k = eob(ramp(t, a, .25)); C.save(); C.translate(790, 420); C.rotate(-.14); C.scale(k, k); cartouche(-130, -50, 260, 100, { wash: '#d9503f', wa: .75 }); etext('SALAH!', 0, 4, 62, { track: 3 }); C.restore(); }
    return; }
  if (t < S(8)) { const a = S(7); title(t, a, 'YANG PALING TUA...', 'garpu?!'); obj('garpu', 540, 600, .8, .3 + .7 * ramp(t, a, 1.6), 0); return; }
  if (t < S(9)) { const a = S(8); title(t, a, 'NO. 1 · PALING TUA!', 'garpu makan'); rankR(t, a + .3, 1);
    obj('garpu', 540, 600, .8, 1, ramp(t, a + .4, 1.3)); bigDate(t, a + 2.4, 'ABAD KE-4', 935, 108); note(t, a + 3.8, 'BIZANTIUM · 1.600+ TAHUN LALU', 1018);
    if (t > a + .5) { C.save(); C.strokeStyle = INK; for (let i = 0; i < 16; i++) { const an = i / 16 * Math.PI * 2 + t * .2, k = ramp(t, a + .5 + i * .03, .3); C.lineWidth = 1.2 + (i % 2); C.beginPath(); C.moveTo(540 + Math.cos(an) * 300, 600 + Math.sin(an) * 230); C.lineTo(540 + Math.cos(an) * (300 + 45 * k), 600 + Math.sin(an) * (230 + 40 * k)); C.stroke(); } C.restore(); }
    return; }
  if (t < S(10)) { const a = S(9); title(t, a, 'LUCUNYA...', 'di Eropa, garpu dulu dianggap aneh');
    rule(300, 1062, 780, 1062, 2); rule(330, 1072, 750, 1072, .8); person(470, 1060, .95, { who: 'raka', hood: '#6e3a72', hood2: '#55285a', hair: '#ece6da', pants: '#3a2a30', skin: '#efc8a4', eyes: 'wide', mood: 'flat', seed: 23, look: 1, armR: [2.3, .9],
      item: (hL, hR) => { C.save(); C.translate(hR[0], hR[1] - 10); C.scale(.5, .5); OBJ.garpu(); C.restore(); } });
    if (t > a + .8) { const k = eob(ramp(t, a + .8, .3)); C.save(); C.translate(830, 500); C.scale(k, k); cartouche(-120, -50, 240, 100, { wash: '#e8d08a', wa: .6 }); etext('ANEH!', 0, 4, 58, { track: 3 }); C.restore(); }
    return; }
  if (t < S(11)) { const a = S(10); title(t, a, 'URUTAN UMUR', 'lu tebak yang mana?');
    const R = [['garpu', '1 · GARPU', '1.600+ th'], ['kaca', '2 · KACAMATA', '700+ th'], ['sikat', '3 · SIKAT GIGI', '± 528 th'], ['toilet', '4 · TOILET SIRAM', '± 430 th']];
    R.forEach(([k, n, yr], i) => { const y = 425 + i * 150, t0 = a + .2 + i * .3; if (t < t0) return; const kk = eob(ramp(t, t0, .35));
      roundel(200, y, 60 * kk, () => obj(k, 200, y, .16 * kk, 1, 1), { plain: true }); etext(n, 290, y - 4, 50, { align: 'left', cut: ramp(t, t0, .4), maxW: 470 }); etext(yr, 980, y - 2, 40, { align: 'right', italic: true, weight: 600, cut: ramp(t, t0 + .2, .3) }); rule(290, y + 42, 980, y + 42, 1); });
    ctaPlate(t, a + 3.0); return; }
  { const a = S(11); title(t, a, 'JANGAN LUPA...', 'biar nggak ketinggalan tebakan berikutnya'); const d = Le(11) - a;
    const IC = [['like', 'LIKE', .26], ['komen', 'KOMEN', .39], ['share', 'SHARE', .54], ['bell', 'SUBSCRIBE', .76]];
    IC.forEach(([k, n, f], i) => { const x = i % 2 ? 720 : 360, y = i < 2 ? 485 : 760, t0 = a + f * d - .1; if (t < t0) return; const kk = eob(ramp(t, t0, .3));
      roundel(x, y, 112 * kk, () => icon(k, x, y, 1.05 * kk)); etext(n, x, y + 140, 38, { track: 3, cut: ramp(t, t0, .3) }); });
    ctaPlate(t, -1); }
}
function ctaPlate(t, t0) { if (t0 > 0 && t < t0) return; const k = t0 < 0 ? 1 : eob(ramp(t, t0, .35)); C.save(); C.translate(540, 985); C.scale(k, k);
  cartouche(-280, -46, 560, 92, { wash: '#e8873a', wa: .55 }); etext('FOLLOW GABUT PRODUKTIF', 0, 4, 42, { track: 2, maxW: 520 }); C.restore(); }
// ---------- frame ----------
function renderFrame(t) { T = t; C = I; I.setTransform(1, 0, 0, 1, 0, 0); I.clearRect(0, 0, W, H);
  plate(); ruler(t); stage(t); busts(t); subtitle(t);
  X.globalCompositeOperation = 'source-over'; X.globalAlpha = 1; X.drawImage(PAPER, 0, 0); X.drawImage(ink, 0, 0);
  X.globalCompositeOperation = 'multiply'; X.globalAlpha = .35; X.drawImage(PAPER, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; }
