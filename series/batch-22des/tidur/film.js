// Hewan paling lama tidur — wayang kulit berwarna (shadow puppet, layar disinari dari belakang)
const INK = '#2a1206';
const fr = (s, x, y, size, o = {}) => txt(s, x, y, size, Object.assign({ font: 'Fre', weight: 700, col: '#3a1a08' }, o));
function screen(t) { C.fillStyle = '#1b0e07'; C.fillRect(0, 0, W, H);
  const fl = 1 + Math.sin(t * 7.3) * .015 + Math.sin(t * 2.1) * .02;
  const g = C.createRadialGradient(540, 700, 60, 540, 700, 820 * fl); g.addColorStop(0, '#fff1c2'); g.addColorStop(.5, '#f6c46e'); g.addColorStop(1, '#a8501c');
  C.fillStyle = g; C.fillRect(60, 110, 960, 1200);
  C.save(); C.globalAlpha = .07; C.strokeStyle = '#5a2a0a'; C.lineWidth = 1; for (let x = 60; x < 1020; x += 6) { C.beginPath(); C.moveTo(x, 110); C.lineTo(x, 1310); C.stroke(); } C.restore();
  // carved wood frame
  C.save(); C.strokeStyle = '#6b3a17'; C.lineWidth = 26; C.strokeRect(60, 110, 960, 1200); C.strokeStyle = '#c98a3a'; C.lineWidth = 4; C.strokeRect(42, 92, 996, 1236); C.strokeRect(76, 126, 928, 1168); C.restore();
  C.fillStyle = '#4a250d'; C.fillRect(30, 1320, 1020, 110); for (let x = 50; x < 1040; x += 60) { C.fillStyle = '#c98a3a'; C.beginPath(); C.arc(x, 1375, 14, 0, 7); C.fill(); C.fillStyle = '#4a250d'; C.beginPath(); C.arc(x, 1375, 7, 0, 7); C.fill(); }
  // gunungan ornaments at frame corners
  for (const sx of [1, -1]) { C.save(); C.translate(540 + sx * 470, 1300); C.scale(sx, 1); pp([[0, 0], [-30, -60], [-10, -60], [-26, -110], [0, -150], [26, -110], [10, -60], [30, -60]], 'rgba(160,60,40,.8)', 0, 0, .8); C.restore(); }
  fr('GABUT PRODUKTIF', 540, 1600, 42, { col: '#e6b062', track: 5 }); }
// translucent leather puppet piece: fill + dark lace + punched holes
function pp(pts, col, x = 0, y = 0, s = 1, rot = 0, o = {}) { const p = xf(pts, x, y, s, rot); const q = resample(p, 12);
  C.save(); C.shadowColor = 'rgba(40,10,0,.45)'; C.shadowOffsetX = 10; C.shadowOffsetY = 12; C.shadowBlur = 14; pathOf(q); C.fillStyle = col; C.fill(); C.restore();
  pathOf(q); C.strokeStyle = INK; C.lineWidth = o.w || 6; C.lineJoin = 'round'; C.stroke();
  if (o.holes !== false) { C.fillStyle = 'rgba(255,240,190,.85)'; for (let i = 0; i < q.length; i += 2) { const a = q[i], c = [lerp(a[0], (x), .12), lerp(a[1], (y), .12)]; C.beginPath(); C.arc(c[0], c[1], 3.2, 0, 7); C.fill(); } } }
function rod(x1, y1, x2 = x1 + 20, y2 = 1330) { C.save(); C.strokeStyle = '#3a1d0a'; C.lineWidth = 7; C.lineCap = 'round'; C.beginPath(); C.moveTo(x1, y1); C.lineTo(x2, y2); C.stroke(); C.strokeStyle = 'rgba(255,200,120,.35)'; C.lineWidth = 2; C.stroke(); C.restore(); }
function eye(x, y, r = 9, shut = false) { if (shut) { C.strokeStyle = INK; C.lineWidth = 5; C.beginPath(); C.arc(x, y - 2, r, .2, Math.PI - .2); C.stroke(); } else { C.fillStyle = '#fff4d0'; C.beginPath(); C.arc(x, y, r, 0, 7); C.fill(); C.fillStyle = INK; C.beginPath(); C.arc(x, y, r * .45, 0, 7); C.fill(); } }
function zz(x, y, t, k = 1) { for (let i = 0; i < 3; i++) { const ph = (t * .7 + i / 3) % 1; C.save(); C.globalAlpha = Math.sin(ph * Math.PI) * k; fr('z', x + ph * 60 + i * 8, y - ph * 120, 40 + i * 12, { col: '#5a2a0a' }); C.restore(); } }
// ---------- animals (local coords, ~300px tall, origin at feet center) ----------
function giraffe(x, y, s, t, sleep) { const b = Math.sin(t * 2) * .03; C.save(); C.translate(x, y); C.scale(s, s);
  for (const lx of [-70, -40, 40, 70]) pp([[lx - 10, -120], [lx + 10, -120], [lx + 8, 0], [lx - 8, 0]], 'rgba(214,150,52,.88)', 0, 0, 1, 0, { holes: false, w: 5 });
  pp(ell(0, -150, 100, 50), 'rgba(226,160,60,.9)');
  C.save(); C.translate(70, -170); C.rotate(-.25 + b); pp([[-18, 0], [18, 0], [22, -230], [-8, -230]], 'rgba(226,160,60,.9)', 0, 0, 1, 0, { w: 5 });
  pp([[-14, -230], [-30, -265], [20, -285], [70, -255], [64, -228], [12, -215]], 'rgba(226,160,60,.92)'); eye(10, -252, 8, sleep); for (const hx of [-6, 12]) { C.strokeStyle = INK; C.lineWidth = 5; C.beginPath(); C.moveTo(hx, -280); C.lineTo(hx, -305); C.stroke(); C.fillStyle = INK; C.beginPath(); C.arc(hx, -306, 6, 0, 7); C.fill(); } C.restore();
  C.fillStyle = 'rgba(120,60,20,.6)'; for (const [sx, sy] of [[-50, -160], [-10, -140], [30, -165], [-35, -130], [55, -145]]) { C.beginPath(); C.arc(sx, sy, 11, 0, 7); C.fill(); }
  C.restore(); rod(x + 70 * s, y - 330 * s, x + 110 * s); }
function cat(x, y, s, t, sleep) { const br = 1 + Math.sin(t * 2.2) * .03; C.save(); C.translate(x, y); C.scale(s, s);
  pp([[-150, 0], [-180, -40], [-160, -60], [-140, -30]], 'rgba(230,120,60,.9)', 0, 0, 1, 0, { holes: false });
  pp(ell(0, -60 * br, 140, 60 * br), 'rgba(238,132,64,.9)');
  pp([[70, -110], [80, -160], [105, -130], [140, -160], [150, -110], [160, -70], [70, -50]], 'rgba(238,132,64,.92)');
  eye(98, -100, 8, sleep); eye(132, -100, 8, sleep); C.fillStyle = INK; C.beginPath(); C.arc(115, -82, 5, 0, 7); C.fill();
  C.strokeStyle = 'rgba(120,50,10,.7)'; C.lineWidth = 6; for (const sx of [-60, -20, 20]) { C.beginPath(); C.moveTo(sx, -115); C.lineTo(sx + 12, -85); C.stroke(); } C.restore(); rod(x, y - 60 * s, x + 40 * s); }
function bat(x, y, s, t, sleep) { const sw = Math.sin(t * 1.6) * .08; C.save(); C.translate(x, y); C.rotate(sw); C.scale(s, s);
  C.strokeStyle = INK; C.lineWidth = 6; C.beginPath(); C.moveTo(-10, 0); C.lineTo(-10, 30); C.moveTo(10, 0); C.lineTo(10, 30); C.stroke();
  pp([[-40, 30], [40, 30], [60, 110], [40, 200], [0, 230], [-40, 200], [-60, 110]], 'rgba(120,70,150,.9)');
  pp([[-46, 40], [-90, 70], [-80, 140], [-96, 190], [-50, 180]], 'rgba(150,90,180,.85)', 0, 0, 1, 0, { w: 5 }); pp([[46, 40], [90, 70], [80, 140], [96, 190], [50, 180]], 'rgba(150,90,180,.85)', 0, 0, 1, 0, { w: 5 });
  pp([[-30, 230], [-40, 270], [-10, 250], [10, 250], [40, 270], [30, 230]], 'rgba(120,70,150,.9)', 0, 0, 1, 0, { holes: false }); eye(-16, 205, 7, sleep); eye(16, 205, 7, sleep); C.restore(); }
function koala(x, y, s, t, sleep, crown = 0) { const br = 1 + Math.sin(t * 1.8) * .025; C.save(); C.translate(x, y); C.scale(s, s);
  pp(ell(0, -110 * br, 110, 110 * br), 'rgba(140,150,170,.92)');
  for (const ex of [-95, 95]) { pp(ell(ex, -260, 55, 50), 'rgba(160,170,190,.9)'); C.fillStyle = 'rgba(255,220,220,.6)'; C.beginPath(); C.arc(ex, -258, 26, 0, 7); C.fill(); }
  pp(ell(0, -240, 100, 85), 'rgba(160,170,190,.95)'); pp(ell(0, -228, 26, 34), 'rgba(60,50,60,.95)', 0, 0, 1, 0, { holes: false }); eye(-45, -258, 9, sleep); eye(45, -258, 9, sleep);
  if (crown > 0) { C.save(); C.translate(0, -330 - (1 - crown) * 80); C.globalAlpha = crown; pp([[-60, 0], [-70, -70], [-30, -30], [0, -85], [30, -30], [70, -70], [60, 0]], 'rgba(250,200,40,.95)'); C.restore(); }
  C.restore(); rod(x - 60 * s, y - 60 * s, x - 90 * s); }
function branch(x1, x2, y) { pp([[x1, y - 14], [x2, y - 22], [x2 + 10, y], [x1, y + 16]], 'rgba(110,70,30,.95)', 0, 0, 1, 0, { holes: false }); }
function leaf(x, y, s, rot) { pp([[0, 0], [40, -18], [90, 0], [40, 18]], 'rgba(90,160,90,.9)', x, y, s, rot, { w: 4 }); }
function ring(cx, cy, r, hrs, k, label) { C.save(); C.lineCap = 'round'; C.strokeStyle = 'rgba(90,40,10,.35)'; C.lineWidth = 26; C.beginPath(); C.arc(cx, cy, r, 0, 7); C.stroke();
  C.strokeStyle = '#2d6fb0'; C.beginPath(); C.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hrs / 24 * k); C.stroke(); C.restore();
  fr(label, cx, cy - 10, r * .42, { col: '#2a1206' }); fr('dari 24 jam', cx, cy + r * .32, r * .17, { col: '#5a2a0a' }); }
function hdr(t, t0, a, b) { const k = t0 <= 0 ? 1 : rp(t, t0, .35); C.save(); C.globalAlpha = k; C.translate(540, 230); const s = .8 + .2 * k; C.scale(s, s); fr(a, 0, 0, 84, { col: '#3a1206', maxW: 860 }); if (b) fr(b, 0, b === b.toUpperCase() ? 84 : 70, b === b.toUpperCase() ? 84 : 40, { col: '#7a3a10', weight: 500 }); C.restore(); }
function rakaP(t, li) { const tk = speaking(t, 'raka'); const g = Math.sin(t * 5) * .12;
  person(165, 1300, .5, { who: 'raka', mouth: talk(t, 'raka'), look: .8, mood: li === 1 ? 'smile' : 'smile', armR: tk ? [2.0 + g, .4] : [.3, .1], armL: [-.2, -.1], seed: 31 }); rod(225, 1080, 235); }
function subtitle(t) { const c = firstChunk(t); if (!c) return; const f = '700 58px Fre'; const ls = wrapLines(c.text, 880, 58, f); const lh = 66, h = ls.length * lh + 36, y1 = 1500, y0 = y1 - h;
  C.font = f; let w = 0; for (const s of ls) w = Math.max(w, C.measureText(s).width); w += 80; shape(rrect(540 - w / 2, y0, w, h, 30), '#fff1c2', { ink: '#6b3a17', w: 6 });
  ls.forEach((s, i) => fr(s, 540, y0 + 18 + lh / 2 + i * lh, 58)); }
// ---------- scenes ----------
function stage(t) { const li = sceneOf(t), a = Ls(li);
  if (li <= 1) { hdr(t, 0, 'SIAPA PALING', 'LAMA TIDUR?'); const ts = [.15, .5, .85, 1.2];
    const yy = i => 1060 - 40 * eob(rp(t, ts[i], .4)) + (t < ts[i] ? 400 : 0);
    if (t > ts[0] - .4) cat(400, 1180 + (t < ts[0] ? 300 : 0) - 40 * eob(rp(t, ts[0])), .85, t, false);
    if (t > ts[1] - .4) giraffe(800, 1180 + (t < ts[1] ? 300 : 0) - 40 * eob(rp(t, ts[1])), .95, t, false);
    if (t > ts[2] - .4) { branch(180, 520, 520); bat(320, 520 - (t < ts[2] ? 600 : 0), .9, t, false); }
    if (t > ts[3] - .4) { branch(560, 960, 640); koala(760, 640 + (t < ts[3] ? 500 : 0), .7, t, false); }
    if (li === 1) fr('?', 560, 900, 200 * pop(t, a), { col: '#a8321c' }); return; }
  if (li === 2) { hdr(t, a, 'JERAPAH', 'paling sebentar'); giraffe(620, 1240, 1.45, t, true); ring(330, 640, 140, 4.5, ease(rp(t, F(2, .2), 1.2)), '±4,5 jam'); zz(760, 520, t, .6); return; }
  if (li === 3) { hdr(t, a, 'KUCING', 'rebahan profesional'); cat(600, 1200, 1.35, t, true); ring(540, 560, 150, 16, ease(rp(t, F(3, .2), 1.4)), '12–16 jam'); zz(810, 960, t); return; }
  if (li === 4) { hdr(t, a, 'KELELAWAR', 'cokelat kecil'); branch(200, 900, 420); bat(560, 420, 1.3, t, true); ring(560, 1010, 130, 20, ease(rp(t, F(4, .2), 1.2)), '±20 jam'); return; }
  if (li === 5) { hdr(t, a, 'JUARANYA: KOALA!', ''); branch(380, 1000, 1150); koala(680, 1150, 1.2, t, true, ease(rp(t, F(5, .45), .6))); ring(300, 520, 140, 22, ease(rp(t, F(5, .15), 1.2)), '22 jam'); zz(830, 640, t); return; }
  if (li === 6) { hdr(t, a, 'KENAPA?', 'daun ekaliptus = energi sedikit');
    for (let i = 0; i < 6; i++) leaf(250 + (i % 3) * 200, 470 + Math.floor(i / 3) * 140 + Math.sin(t * 2 + i) * 6, 1.8, -.4 + i * .2);
    const bx = 560, by = 870, lv = 1 - .8 * ease(rp(t, F(6, .35), 1.5)); pp([[bx - 170, by - 70], [bx + 150, by - 70], [bx + 150, by + 70], [bx - 170, by + 70]], 'rgba(250,240,210,.9)', 0, 0, 1, 0, { holes: false }); pp([[bx + 150, by - 30], [bx + 185, by - 30], [bx + 185, by + 30], [bx + 150, by + 30]], 'rgba(250,240,210,.9)', 0, 0, 1, 0, { holes: false });
    C.fillStyle = lv < .35 ? '#c0392b' : '#3a9a4a'; C.fillRect(bx - 150, by - 50, 280 * lv, 100); koala(840, 1250, .6, t, true); return; }
  if (li === 7) { hdr(t, a, 'LU TEBAK YANG MANA?', 'tulis di komen!');
    const rows = [['🐨', 'Koala', 22], ['🦇', 'Kelelawar', 20], ['🐱', 'Kucing', 16], ['🦒', 'Jerapah', 4.5]];
    rows.forEach(([e, n, h], i) => { const k = ease(rp(t, a + .2 + i * .2, .6)); const y = 480 + i * 120; fr(n, 400, y, 50, { align: 'right' }); C.fillStyle = i ? '#7a3a10' : '#2d6fb0'; C.fillRect(430, y - 32, 500 * h / 22 * k, 64); fr((h + '').replace('.', ',') + ' j', 440 + 500 * h / 22 * k + 50, y, 40); });
    if (t > F(7, .55)) { const k = pop(t, F(7, .55)); C.save(); C.translate(560, 1020); C.scale(k, k); shape(rrect(-330, -55, 660, 110, 55), '#a8321c', { ink: INK, w: 6 }); fr('FOLLOW GABUT PRODUKTIF', 0, 4, 48, { col: '#fff1c2', maxW: 620 }); C.restore(); } return; }
  hdr(t, a, 'JANGAN LUPA', ''); endTimes(li).forEach(([k, n, t0], i) => { if (t < t0) return; const x = 330 + (i % 2) * 380, y = 520 + Math.floor(i / 2) * 320, s = pop(t, t0); C.save(); C.translate(x, y); C.scale(s, s); pp(ell(0, 0, 120, 120, 36), 'rgba(255,241,194,.9)'); icon(k, 0, 0, .9); fr(n, 0, 165, 40); C.restore(); rod(x, y + 120 * s, x + 20); });
}
function renderFrame(t) { T = t; C = X; X.setTransform(1, 0, 0, 1, 0, 0); screen(t); C.save(); C.beginPath(); C.rect(73, 123, 934, 1174); C.clip(); stage(t); C.restore(); rakaP(t, sceneOf(t)); subtitle(t); }
