// 3 hal aneh ke badan astronot — Hologram HUD
const CY = '#5ff2ff', CY2 = 'rgba(95,242,255,', OR = '#ff9a3c', RD = '#ff4d5e';
STYLE.ink = '#0b1a24';
STYLE.fill = function (p, col) { pathOf(p); C.fillStyle = col; C.fill(); };
STYLE.line = function (p, col = '#0b1a24', w = 4, closed = false) { pathOf(p, closed); C.strokeStyle = col; C.lineWidth = w; C.lineJoin = C.lineCap = 'round'; C.stroke(); };
STYLE.shape = function (p, col, o = {}) { this.fill(p, col); if (o.w === .01 || String(col).startsWith('rgba')) return; this.line(p, '#0b1a24', 4, true); };
const O = (s, x, y, size, o = {}) => txt(s, x, y, size, Object.assign({ font: 'Orb', weight: 800, col: CY }, o));
const R = (s, x, y, size, o = {}) => txt(s, x, y, size, Object.assign({ font: 'Raj', weight: 700, col: CY }, o));
function glow(fn, col = CY, b = 18) { C.save(); C.shadowColor = col; C.shadowBlur = b; fn(); C.restore(); }
function sline(pts, col = CY, w = 4, closed = false) { glow(() => { C.beginPath(); C.moveTo(...pts[0]); for (const p of pts.slice(1)) C.lineTo(...p); if (closed) C.closePath(); C.strokeStyle = col; C.lineWidth = w; C.lineJoin = C.lineCap = 'round'; C.stroke(); }, col); }
function scirc(x, y, r, col = CY, w = 4, fill) { glow(() => { C.beginPath(); C.ellipse(x, y, Math.abs(r), Math.abs(r), 0, 0, 7); if (fill) { C.fillStyle = fill; C.fill(); } C.strokeStyle = col; C.lineWidth = w; C.stroke(); }, col); }
function brackets(x, y, w, h, col = CY, l = 30) { sline([[x, y + l], [x, y], [x + l, y]], col, 4); sline([[x + w - l, y], [x + w, y], [x + w, y + l]], col, 4); sline([[x, y + h - l], [x, y + h], [x + l, y + h]], col, 4); sline([[x + w - l, y + h], [x + w, y + h], [x + w, y + h - l]], col, 4); }
function bg(t) { C.fillStyle = '#031019'; C.fillRect(0, 0, W, H); C.strokeStyle = CY2 + '.07)'; C.lineWidth = 1; C.beginPath(); for (let x = 0; x < W; x += 60) { C.moveTo(x, 0); C.lineTo(x, H); } for (let y = 0; y < H; y += 60) { C.moveTo(0, y); C.lineTo(W, y); } C.stroke();
  for (let i = 0; i < 60; i++) { C.fillStyle = `rgba(255,255,255,${.2 + hash(i) * .5})`; C.fillRect(hash(i * 3) * W, hash(i * 7) * 1300, 2, 2); }
  brackets(40, 60, 1000, 1240); R('LINK · ISS ⟶ BUMI', 80, 1590, 34, { align: 'left', a: .7 }); R('GABUT PRODUKTIF // HUD v2.7', 1000, 1590, 34, { align: 'right', a: .7 });
  C.save(); C.strokeStyle = CY2 + '.5)'; C.lineWidth = 3; C.beginPath(); for (let x = 80; x < 1000; x += 6) { const y = 1660 + Math.sin(x * .05 + t * 6) * 20 * Math.sin(x * .007 + t); x === 80 ? C.moveTo(x, y) : C.lineTo(x, y); } C.stroke(); C.restore();
  for (let i = 0; i < 12; i++) { const h = 20 + 60 * Math.abs(Math.sin(t * 3 + i)); C.fillStyle = CY2 + '.35)'; C.fillRect(80 + i * 78, 1820 - h, 50, h); } }
function scan() { C.save(); C.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < H; y += 4) C.fillRect(0, y, W, 2); const g = C.createRadialGradient(540, 900, 400, 540, 900, 1200); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); C.fillStyle = g; C.fillRect(0, 0, W, H); C.restore(); }
function header(t, t0, a, b) { R('STATUS KRU · ORBIT 400 KM', 90, 110, 30, { align: 'left', a: .75 }); const k = t0 <= 0 ? 1 : rp(t, t0, .35); const n = Math.floor(a.length * k);
  O(a.slice(0, n) + (k < 1 && Math.floor(t * 12) % 2 ? '_' : ''), 90, 185, 62, { align: 'left', maxW: 760 }); if (b) R(b, 90, 255, 44, { align: 'left', col: '#bff8ff', a: k }); sline([[90, 295], [990, 295]], CY2 + '.6)', 2); }
function badge(t, n, t0) { if (n == null) return; const k = pop(t, t0, .4); C.save(); C.translate(900, 430); C.scale(k, k); scirc(0, 0, 95, OR, 6, 'rgba(255,154,60,.12)'); O('0' + n, 0, 4, 84, { col: OR }); R('NOMOR', 0, -120, 30, { col: OR }); C.restore(); }
// ---------- holographic body ----------
function body(cx, fy, s, o = {}) { const hk = o.head || 1, lk = o.leg || 1, st = o.stretch || 1, col = o.col || CY; C.save(); C.translate(cx, fy); C.scale(s, s);
  const legH = 300, torso = 280 * st, hy = -legH - torso - 80 * hk; const fill = CY2 + '.10)';
  for (const sd of [-1, 1]) { const w = 34 * lk; sline([[sd * 30 - w, -legH], [sd * 44 - w * .8, 0], [sd * 44 + w * .8, 0], [sd * 30 + w, -legH]], col, 4, true); sline([[sd * 44 - 40, 0], [sd * 44 + 50 * sd, 0]], col, 5); }
  sline([[-110, -legH], [-120, -legH - torso], [120, -legH - torso], [110, -legH]], col, 4, true); C.fillStyle = fill; C.fillRect(-110, -legH - torso, 220, torso);
  const sw = o.swing || 0; for (const sd of [-1, 1]) sline([[sd * 120, -legH - torso + 20], [sd * 170, -legH - torso * .45 + sd * sw * 40], [sd * 150, -legH - torso * .05 + sd * sw * 80]], col, 5);
  scirc(0, hy, 80 * hk, col, 4, fill); if (hk > 1.05) { scirc(-45 * hk, hy + 22, 24 * hk, col, 2); scirc(45 * hk, hy + 22, 24 * hk, col, 2); }
  sline([[-28, hy - 8], [-14, hy - 8]], col, 5); sline([[14, hy - 8], [28, hy - 8]], col, 5); sline([[-20, hy + 32], [0, hy + 40], [20, hy + 32]], col, 4);
  if (o.spine) { for (let i = 0; i < 10; i++) { const y = -legH - torso * (i + .5) / 10; sline([[-14, y], [14, y]], OR, 5); } }
  C.restore(); return { hy: fy + hy * s, top: fy + (hy - 80 * hk) * s }; }
function platform(t) { C.save(); C.globalAlpha = .8; scirc(540, 1010, 1, CY, 1); glow(() => { C.beginPath(); C.ellipse(540, 1000, 250, 40, 0, 0, 7); C.strokeStyle = CY; C.lineWidth = 4; C.stroke(); C.beginPath(); C.ellipse(540, 1000, 200, 30, 0, 0, 7); C.strokeStyle = CY2 + '.5)'; C.lineWidth = 2; C.stroke(); });
  const g = C.createLinearGradient(0, 1000, 0, 400); g.addColorStop(0, CY2 + '.18)'); g.addColorStop(1, CY2 + '0)'); C.fillStyle = g; C.beginPath(); C.moveTo(290, 1000); C.lineTo(370, 380); C.lineTo(710, 380); C.lineTo(790, 1000); C.fill(); C.restore(); }
function label(t, t0, s, x, y, tx, ty, col = CY) { if (t < t0) return; const k = rp(t, t0, .3); sline([[tx, ty], [lerp(tx, x, k), lerp(ty, y, k)]], col, 3); scirc(tx, ty, 8, col, 3); if (k >= 1) { C.font = '700 44px Raj'; const w = C.measureText(s).width + 40; C.fillStyle = 'rgba(3,16,25,.85)'; C.fillRect(x - w / 2, y - 30, w, 60); brackets(x - w / 2, y - 30, w, 60, col, 14); R(s, x, y + 2, 44, { col }); } }
// ---------- comm panels ----------
function panels(t) { const P = [[60, 'raka', 'RAKA · BUMI', 290], [560, 'raka27', 'RAKA 2027 · ISS', 790]];
  for (const [x, who, name, cx] of P) { const on = speaking(t, who); C.save(); C.fillStyle = who === 'raka' ? '#10263a' : '#0d1830'; C.fillRect(x, 1060, 460, 230); C.beginPath(); C.rect(x, 1060, 460, 230); C.clip();
    if (who === 'raka27') for (let i = 0; i < 20; i++) { C.fillStyle = '#fff'; C.fillRect(x + hash(i * 5) * 460, 1060 + hash(i * 9) * 230, 2, 2); }
    else { C.fillStyle = '#1f4f7a'; C.beginPath(); C.arc(x + 380, 1330, 160, 0, 7); C.fill(); }
    const li = sceneOf(t); const shock = who === 'raka' && li === 8; const laugh = who === 'raka' && (li === 3 || li === 5);
    person(cx, 1440 + (who === 'raka27' ? Math.sin(t * 1.3) * 8 : 0), .56, { who, mouth: talk(t, who), eyes: shock ? 'wide' : laugh ? 'shut' : 'open', mood: shock ? 'shock' : 'smile', blink: !shock, look: who === 'raka' ? .6 : -.6,
      armR: on && who === 'raka' ? [2.2 + Math.sin(t * 5) * .15, .5] : [.2, .1], armL: on && who === 'raka27' ? [-2.2, -.5] : [-.15, -.1], seed: who === 'raka' ? 11 : 17 });
    C.restore(); brackets(x, 1060, 460, 230, on ? OR : CY, 26); C.fillStyle = 'rgba(3,16,25,.8)'; C.fillRect(x + 10, 1070, 250, 40); R(name, x + 22, 1091, 30, { align: 'left', col: on ? OR : CY });
    if (on) { C.fillStyle = RD; C.beginPath(); C.arc(x + 430, 1090, 9 + Math.sin(t * 8) * 2, 0, 7); C.fill(); } } }
function subtitle(t) { const c = firstChunk(t); if (!c) return; const f = '700 58px Raj'; const ls = wrapLines(c.text, 880, 58, f); const lh = 60, h = ls.length * lh + 34, y1 = 1450, y0 = y1 - h;
  C.font = f; let w = 0; for (const s of ls) w = Math.max(w, C.measureText(s).width); w += 80; const col = c.spk === 'raka' ? OR : CY;
  C.fillStyle = 'rgba(3,16,25,.92)'; C.fillRect(540 - w / 2, y0, w, h); brackets(540 - w / 2, y0, w, h, col, 20); C.fillStyle = col; C.fillRect(540 - w / 2 + 12, y0 + 14, 8, h - 28);
  ls.forEach((s, i) => R(s, 545, y0 + 17 + lh / 2 + i * lh, 58, { col: '#eafcff' })); }
// ---------- scenes ----------
function stage(t) { const li = sceneOf(t), a = Ls(li); platform(t);
  if (li === 0) { header(t, 0, 'BADAN LU DI ORBIT', '3 perubahan aneh terdeteksi'); body(540, 990, .9); const bl = Math.floor(t * 3) % 2;
    for (const [x, y, n] of [[430, 470, 3], [640, 640, 2], [470, 880, 1]]) { scirc(x, y, 34, bl ? RD : OR, 4, 'rgba(255,77,94,.15)'); O('!', x, y + 3, 40, { col: bl ? RD : OR }); } return; }
  if (li >= 1 && li <= 3) { const a1 = Ls(1); header(t, a1, 'MUKA BENGKAK', 'kaki kurus'); badge(t, 3, a1); const k = ease(rp(t, F(2, .1), 3));
    body(540, 990, .9, { head: 1 + .35 * k, leg: 1 - .5 * k });
    C.save(); for (let i = 0; i < 26; i++) { const ph = ((t - a1) * .5 + hash(i)) % 1; const x = 540 + (hash(i * 3) - .5) * 160, y = 980 - ph * 520; C.globalAlpha = Math.sin(ph * Math.PI) * k; scirc(x, y, 6, '#7fb8ff', 2, 'rgba(127,184,255,.6)'); } C.restore();
    label(t, F(2, .72), 'MUKA BULAT', 240, 420, 470, 440); label(t, F(2, .85), 'KAKI AYAM', 240, 880, 500, 900, OR);
    if (li === 3) O('HAHA', 860, 700, 60, { col: OR, a: Math.floor(t * 4) % 2 ? 1 : .4 }); return; }
  if (li >= 4 && li <= 6) { const a1 = Ls(4); header(t, a1, 'LEBIH TINGGI', 'tulang belakang meregang'); badge(t, 2, a1); const back = li === 6 ? ease(rp(t, Ls(6) + .3, 1.2)) : 0; const k = ease(rp(t, F(4, .3), 1.8)) * (1 - back);
    const top = body(540, 990, .82, { stretch: 1 + .22 * k, spine: true }).top;
    sline([[230, 990], [230, 300]], CY2 + '.6)', 3); for (let y = 990; y > 300; y -= 30) sline([[230, y], [y % 150 === 90 ? 262 : 248, y]], CY2 + '.6)', 2); sline([[220, top], [330, top]], OR, 4);
    if (k > .05) { O('+' + Math.round(3 * k) + '%', 860, 700, 70, { col: OR }); R('*dilebih-lebihkan', 860, 760, 32, { a: .8 }); }
    if (li === 6) { const kk = pop(t, Ls(6)); C.save(); C.translate(860, 900); C.scale(kk, kk); scirc(0, 0, 70, '#7fd0ff', 5, 'rgba(60,140,220,.35)'); sline([[-40, -20], [-10, -30], [20, -10], [40, 10]], '#7cff9a', 5); R('BUMI', 0, 105, 36); C.restore(); } return; }
  if (li >= 7 && li <= 9) { const a1 = Ls(7); header(t, a1, 'TULANG KEROPOS', 'kepadatan tulang turun'); badge(t, 1, a1); const k = ease(rp(t, F(7, .45), 2.5));
    C.save(); C.translate(510, 670); C.rotate(-.42); C.scale(.8, .8); const bone = [[-260, -26], [260, -26], [300, -60], [340, -30], [330, 30], [300, 60], [260, 26], [-260, 26], [-300, 60], [-340, 30], [-330, -30], [-300, -60]]; sline(bone, li === 8 && Math.floor(t * 6) % 2 ? RD : CY, 5, true);
    for (let i = 0; i < 160; i++) { if (hash(i * 1.7) < k * .45) continue; const x = (hash(i * 2.3) - .5) * 600, y = (hash(i * 4.1) - .5) * 44; C.fillStyle = CY2 + '.85)'; C.fillRect(x - 3, y - 3, 6, 6); } C.restore();
    if (t > F(7, .6)) { const kk = pop(t, F(7, .6)); C.save(); C.translate(540, 900); C.scale(kk, kk); C.fillStyle = 'rgba(3,16,25,.9)'; C.fillRect(-300, -50, 600, 100); brackets(-300, -50, 600, 100, RD, 20); O('−1–1,5% / BULAN', 0, 4, 52, { col: RD }); C.restore(); }
    if (li === 9) { const kk = pop(t, Ls(9)); C.save(); C.translate(250, 450); C.scale(kk, kk); sline([[-60, 0], [60, 0]], OR, 10); for (const sx of [-1, 1]) { C.fillStyle = 'rgba(255,154,60,.3)'; C.fillRect(sx * 70 - 15, -40, 30, 80); sline([[sx * 70 - 15, -40], [sx * 70 + 15, -40], [sx * 70 + 15, 40], [sx * 70 - 15, 40]], OR, 4, true); } R('±2 JAM/HARI', 0, 85, 44, { col: OR }); C.restore(); }
    return; }
  if (li === 10) { header(t, a, 'FAKTA LAINNYA?', 'luar angkasa itu aneh'); body(540, 990, .7, { swing: Math.sin(t * 4) });
    if (t > F(10, .45)) { const k = pop(t, F(10, .45)); C.save(); C.translate(540, 470); C.scale(k, k); C.fillStyle = 'rgba(255,154,60,.18)'; C.fillRect(-330, -55, 660, 110); brackets(-330, -55, 660, 110, OR, 24); O('FOLLOW GABUT PRODUKTIF', 0, 4, 40, { col: OR, maxW: 600 }); C.restore(); } return; }
  header(t, a, 'JANGAN LUPA', 'like · komen · share · subscribe');
  endTimes(li).forEach(([k, n, t0], i) => { if (t < t0) return; const x = i % 2 ? 750 : 330, y = i < 2 ? 520 : 820, s = pop(t, t0); C.save(); C.translate(x, y); C.scale(s, s);
    const hex = []; for (let j = 0; j < 6; j++) hex.push([Math.cos(j / 6 * Math.PI * 2) * 125, Math.sin(j / 6 * Math.PI * 2) * 125]); C.fillStyle = 'rgba(95,242,255,.12)'; C.beginPath(); hex.forEach((p, j) => j ? C.lineTo(...p) : C.moveTo(...p)); C.fill(); sline(hex, CY, 5, true);
    icon(k, 0, -8, .9); R(n, 0, 160, 40); C.restore(); });
}
function renderFrame(t) { T = t; C = X; X.setTransform(1, 0, 0, 1, 0, 0); bg(t); stage(t); panels(t); subtitle(t); scan(); }
