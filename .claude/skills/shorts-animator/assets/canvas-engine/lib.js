// shared Canvas2D engine for the 3 Gabut Produktif shorts (styles plug in via STYLE)
const W = 1080, H = 1920;
const cv = document.createElement('canvas'); cv.width = W; cv.height = H; document.body.appendChild(cv);
cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh';
const X = cv.getContext('2d');
const ink = document.createElement('canvas'); ink.width = W; ink.height = H; const I = ink.getContext('2d');
let C = I; // current draw ctx
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const eob = k => { k = clamp(k); const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const win = (t, a, b, f = .3) => clamp((t - a) / f) * clamp((b - t) / f);
function rng(s) { s = (s * 9301 + 49297) % 233280; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
let BOIL = 0, T = 0;
// ---------- geometry ----------
function ell(cx, cy, rx, ry, n = 28, a0 = 0) { const p = []; for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
function rrect(x, y, w, h, r = 18) { const p = []; const c = [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]];
  for (const [cx, cy, a] of c) for (let i = 0; i <= 5; i++) { const b = a + i / 5 * Math.PI / 2; p.push([cx + Math.cos(b) * r, cy + Math.sin(b) * r]); } return p; }
function resample(p, step = 14, closed = true) { const o = []; const n = p.length; const m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) { const a = p[i], b = p[(i + 1) % n]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]); const k = Math.max(1, Math.ceil(d / step));
    for (let j = 0; j < k; j++) o.push([lerp(a[0], b[0], j / k), lerp(a[1], b[1], j / k)]); } if (!closed) o.push(p[n - 1]); return o; }
function wob(p, amp, seed) { return p.map(([x, y], i) => [x + (hash(seed + i * 3.1 + BOIL * 7.7) - .5) * 2 * amp, y + (hash(seed + i * 5.3 + BOIL * 3.9 + 9) - .5) * 2 * amp]); }
function pathOf(p, closed = true, ctx = C) { ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i]; ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  if (closed) { const a = p[p.length - 1], b = p[0]; ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); ctx.closePath(); } else ctx.lineTo(...p[p.length - 1]); }
function xf(p, tx = 0, ty = 0, s = 1, rot = 0, ox = 0, oy = 0) { const c = Math.cos(rot), sn = Math.sin(rot);
  return p.map(([x, y]) => { x -= ox; y -= oy; return [tx + (x * c - y * sn) * s, ty + (x * sn + y * c) * s]; }); }
// ---------- style API (overridden per film) ----------
const STYLE = {
  fill(p, col, o = {}) { pathOf(wob(resample(p), 1.5, o.seed || 1)); C.fillStyle = col; C.fill(); },
  line(p, col = '#222', w = 4, closed = true, o = {}) { pathOf(wob(resample(p, 14, closed), 1.5, o.seed || 2), closed); C.strokeStyle = col; C.lineWidth = w; C.lineJoin = C.lineCap = 'round'; C.stroke(); },
  shape(p, col, o = {}) { this.fill(p, col, o); this.line(p, o.ink || '#2a2420', o.w || 4, true, o); },
  text(s, x, y, size, col = '#222', o = {}) { C.font = `${o.weight || 800} ${size}px ${o.font || 'sans-serif'}`; C.textAlign = o.align || 'center'; C.textBaseline = 'middle'; C.fillStyle = col; C.fillText(s, x, y); },
};
function shape(p, col, o) { STYLE.shape(p, col, o || {}); }
function line(p, col, w, closed = false, o) { STYLE.line(p, col, w, closed, o || {}); }
// ---------- character ----------
// o: {hood, hood2, pants, skin, hair, mouth 0..1, eyes:'open'|'shut'|'wide'|'sad', mood:'smile'|'flat'|'sad'|'shock', armL:[a,b], armR:[a,b], headband, look:-1..1, s, rot, item(fn)}
const LOOK = {
  raka: { hood: '#f28a2e', hood2: '#d96a17', pants: '#33508f', skin: '#f2c49b', hair: '#2b211c', shoe: '#e8e2d6' },
  raka27: { hood: '#1fa39a', hood2: '#13807a', pants: '#2c3446', skin: '#e9b68b', hair: '#2b211c', shoe: '#e8e2d6', headband: '#e2383b', beard: true },
};
function person(x, y, s, o = {}) {
  const L = Object.assign({}, LOOK[o.who || 'raka'], o); const sd = (o.seed || 11) * 100;
  C.save(); C.translate(x, y); C.rotate(o.rot || 0); C.scale(s, s);
  const ink = STYLE.ink || '#2a2420';
  // legs (y=0 is feet)
  const legW = 34; const lk = o.legs || 0;
  shape([[-52, -200], [-8, -200], [-12 + lk * 10, -18], [-50 + lk * 10, -18]], L.pants, { seed: sd + 1 });
  shape([[8, -200], [52, -200], [50 - lk * 10, -18], [12 - lk * 10, -18]], L.pants, { seed: sd + 2 });
  shape(ell(-34 + lk * 10, -12, 34, 15), L.shoe, { seed: sd + 3 }); shape(ell(34 - lk * 10, -12, 34, 15), L.shoe, { seed: sd + 4 });
  // arms behind torso? draw torso then arms
  const arm = (side, ang) => { const sx = side * 70, sy = -380; const [a1, a2] = ang || [0.15 * side, 0.1 * side];
    const ex = sx + Math.sin(a1) * 105, ey = sy + Math.cos(a1) * 105; const hx = ex + Math.sin(a1 + a2) * 100, hy = ey + Math.cos(a1 + a2) * 100;
    const seg = (ax, ay, bx, by, w, col, sdd) => { const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy), nx = -dy / d * w, ny = dx / d * w;
      shape([[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny]], col, { seed: sdd }); };
    seg(sx, sy, ex, ey, 25, L.hood, sd + 10 + side); seg(ex, ey, hx, hy, 23, L.hood, sd + 12 + side);
    shape(ell(hx, hy, 23, 23, 14), L.skin, { seed: sd + 14 + side }); return [hx, hy]; };
  // torso hoodie
  const torso = [[-78, -410], [78, -410], [92, -300], [86, -190], [-86, -190], [-92, -300]];
  shape(torso, L.hood, { seed: sd + 20 });
  shape([[-70, -255], [70, -255], [64, -200], [-64, -200]], L.hood2, { seed: sd + 21 }); // pocket band
  line([[-18, -405], [-22, -330]], ink, 4, false, { seed: sd + 22 }); line([[18, -405], [22, -330]], ink, 4, false, { seed: sd + 23 });
  const hL = arm(-1, o.armL), hR = arm(1, o.armR);
  // head
  const hy = -500; const lk2 = (o.look || 0) * 10;
  shape([[-62, -420], [62, -420], [50, -448], [-50, -448]], L.hood2, { seed: sd + 24 }); // hood roll
  shape(ell(0, hy, 84, 92), L.skin, { seed: sd + 30 });
  // hair
  shape([[-86, hy - 10], [-80, hy - 70], [-40, hy - 104], [20, hy - 108], [70, hy - 84], [88, hy - 20], [60, hy - 50], [10, hy - 60], [-40, hy - 46]], L.hair, { seed: sd + 31 });
  if (L.headband) shape([[-84, hy - 60], [84, hy - 60], [88, hy - 34], [-88, hy - 34]].map(([a, b]) => [a, b + Math.abs(a) * .08]), L.headband, { seed: sd + 32 });
  if (L.headband) { const f = Math.sin(T * 9) * 8; shape([[82, hy - 50], [128, hy - 62 + f], [124, hy - 40 + f], [84, hy - 34]], L.headband, { seed: sd + 33 }); }
  // face
  const eyes = o.eyes || 'open'; const blink = o.blink !== false && (hash(Math.floor(T * 3) + sd) > .93);
  for (const ex of [-30, 30]) {
    if (eyes === 'shut' || blink) line([[ex - 13 + lk2, hy + 2], [ex + 13 + lk2, hy + 2]], ink, 5, false, { seed: sd + ex });
    else if (eyes === 'sad') { shape(ell(ex + lk2, hy + 4, 9, 11, 10), ink, { seed: sd + ex }); line([[ex - 16 + lk2, hy - 22 + (ex < 0 ? 6 : -6) * -1], [ex + 16 + lk2, hy - 22 + (ex < 0 ? -6 : 6) * -1]], ink, 4, false); }
    else { const r = eyes === 'wide' ? 15 : 10; if (eyes === 'wide') shape(ell(ex + lk2, hy, r + 6, r + 8, 12), '#fffdf6', { seed: sd + ex + 1 }); shape(ell(ex + lk2 * 1.4, hy + 2, eyes === 'wide' ? 7 : 9, eyes === 'wide' ? 8 : 12, 10), ink, { seed: sd + ex + 2 }); }
  }
  shape(ell(-50, hy + 34, 14, 8, 10), 'rgba(235,110,100,.55)', { seed: sd + 40, w: 0.01, ink: 'rgba(0,0,0,0)' });
  shape(ell(50, hy + 34, 14, 8, 10), 'rgba(235,110,100,.55)', { seed: sd + 41, w: 0.01, ink: 'rgba(0,0,0,0)' });
  if (L.beard) for (let i = 0; i < 7; i++) shape(ell(-30 + i * 10, hy + 70 + Math.sin(i) * 3, 2.5, 2.5, 6), ink, { seed: sd + 50 + i });
  const m = clamp(o.mouth || 0); const mood = o.mood || 'smile';
  if (m > .08) shape(ell(lk2, hy + 48, 15 + m * 6, 5 + m * 17, 14), '#7a2a2a', { seed: sd + 42 });
  else if (mood === 'smile') line([[-22 + lk2, hy + 40], [lk2, hy + 54], [22 + lk2, hy + 40]], ink, 5, false, { seed: sd + 43 });
  else if (mood === 'sad') line([[-20 + lk2, hy + 56], [lk2, hy + 44], [20 + lk2, hy + 56]], ink, 5, false, { seed: sd + 43 });
  else if (mood === 'shock') shape(ell(lk2, hy + 50, 13, 17, 12), '#7a2a2a', { seed: sd + 42 });
  else line([[-18 + lk2, hy + 48], [18 + lk2, hy + 48]], ink, 5, false, { seed: sd + 43 });
  if (o.item) o.item(hL, hR);
  C.restore();
}
// ---------- timeline helpers ----------
let D = window.DATA;
function lineAt(t) { for (const l of D.lines) if (t >= l.s && t < l.e) return l; return null; }
function mouthOf(t, spk) { const l = lineAt(t); if (!l || l.spk !== spk) return 0; const a = D.lips[l.i]; const k = Math.floor((t - l.s) * 30); return a && k >= 0 && k < a.length ? a[k] : 0; }
function chunkAt(t) { for (const l of D.lines) for (const c of l.chunks) if (t >= c.s && t < c.e) return Object.assign({ spk: l.spk }, c); return null; }
const Ls = i => D.lines[i].s, Le = i => D.lines[i].e;
function wrapLines(s, maxW, size, font) { C.font = font; const w = s.split(' '); const out = []; let cur = '';
  for (const x of w) { const tr = cur ? cur + ' ' + x : x; if (C.measureText(tr).width > maxW && cur) { out.push(cur); cur = x; } else cur = tr; } if (cur) out.push(cur); return out; }
window.DUR = D.dur;
