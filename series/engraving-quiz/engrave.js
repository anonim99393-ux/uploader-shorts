// Copperplate engraving in Canvas2D: paper-filled shapes, transparent wash, swelling hatch families, swelling contour
const INK = '#1c1510', PAPERC = '#f1e8d2'; STYLE.ink = INK;
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const LX = -0.7071, LY = -0.7071; // light from upper-left
// paper texture (multiplied over everything at the end)
const PAPER = (() => { const c = mk(W, H), g = c.getContext('2d'); g.fillStyle = PAPERC; g.fillRect(0, 0, W, H);
  const im = g.getImageData(0, 0, W, H), d = im.data; const r = rng(5);
  for (let y = 0; y < H; y++) { const laid = Math.sin(y * 0.9) * 1.6; for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; const n = (r() - .5) * 9 + laid + Math.sin(x * 0.012 + y * 0.004) * 3; d[i] += n; d[i + 1] += n; d[i + 2] += n * .85; } }
  g.putImageData(im, 0, 0);
  for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H, rr = 3 + r() * 10; g.fillStyle = `rgba(150,100,50,${.05 + r() * .07})`; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); } // foxing
  g.strokeStyle = 'rgba(120,90,60,.10)'; g.lineWidth = 1; for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * H, a = r() * 7, l = 6 + r() * 18; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + 4, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  const v = g.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(110,75,35,.16)'); g.fillStyle = v; g.fillRect(0, 0, W, H); return c; })();
function bbox(p) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; }
function centroid(p) { let x = 0, y = 0; for (const q of p) { x += q[0]; y += q[1]; } return [x / p.length, y / p.length]; }
// smooth closed polygon into a dense point list (quadratic mid-point smoothing like pathOf)
function smoothPts(p, closed = true) { const q = resample(p, 10, closed); if (q.length < 3) return q; const o = [];
  const n = q.length, m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) { const a = q[i], b = q[(i + 1) % n]; o.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); }
  if (!closed) { o.unshift(q[0]); o.push(q[n - 1]); } return o; }
// a swelling line: width profile along points
function swellLine(pts, w0, ctx = C, prof) { if (pts.length < 2) return; const n = pts.length; const L = [], R = [];
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const u = i / (n - 1); const w = w0 * (prof ? prof(u, i) : (0.2 + 0.8 * Math.pow(Math.sin(Math.PI * u), 0.7))) / 2;
    L.push([pts[i][0] - dy * w, pts[i][1] + dx * w]); R.push([pts[i][0] + dy * w, pts[i][1] - dx * w]); }
  ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]); for (const q of L) ctx.lineTo(q[0], q[1]); for (let i = n - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]); ctx.closePath(); ctx.fillStyle = INK; ctx.fill(); }
// segments of line v=c (in rotated frame) inside polygon
function scan(p, ang, sp, off = 0) { const ca = Math.cos(ang), sa = Math.sin(ang);
  const r = p.map(([x, y]) => [x * ca + y * sa, -x * sa + y * ca]); const [, v0, , v1] = bbox(r); const out = [];
  for (let v = Math.ceil((v0 - off) / sp) * sp + off; v < v1; v += sp) { const xs = [];
    for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; if ((a[1] <= v) !== (b[1] <= v)) xs.push(a[0] + (v - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
    xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) out.push([xs[k], xs[k + 1], v]); }
  return out.map(([u0, u1, v]) => [[u0 * ca - v * sa, u0 * sa + v * ca], [u1 * ca - v * sa, u1 * sa + v * ca]]); }
function hatch(p, o) { const [x0, y0, x1, y1] = bbox(p); const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.max(30, Math.hypot(x1 - x0, y1 - y0) / 2);
  const base = o.tone ?? .35, k = o.grad ?? .55; const ang = o.ang ?? (0.55 + ((o.seed || 1) % 5) * .12); const sp = o.sp || 7.5; const wm = o.hw || 2.2;
  const tone = (x, y) => base + k * (((x - cx) * -LX + (y - cy) * -LY) / R) * .5;
  const fam = [[ang, 0.14, 1, sp], [ang + 1.15, 0.5, .8, sp * 1.1], [ang - 0.6, 0.78, .6, sp * 1.2]];
  for (const [a, th, wf, s] of fam) { if (base + k * .5 < th) continue;
    for (const [A, B] of scan(p, a, s, (o.seed || 0) % s)) { const len = Math.hypot(B[0] - A[0], B[1] - A[1]); if (len < 3) continue; const n = Math.max(3, Math.ceil(len / 9)); const pts = [];
      for (let i = 0; i <= n; i++) pts.push([lerp(A[0], B[0], i / n), lerp(A[1], B[1], i / n)]);
      const tw = pts.map(q => clamp((tone(q[0], q[1]) - th) / (1 - th) * 1.6));
      if (Math.max(...tw) < .05) continue;
      swellLine(pts, wm * wf, C, (u, i) => tw[i] * (0.25 + 0.75 * Math.pow(Math.sin(Math.PI * clamp(u * 1.0)), .6))); } } }
function contour(p, w, closed = true) { const q = smoothPts(p, closed); if (q.length < 2) return; const [cx, cy] = centroid(q);
  swellLine(closed ? q.concat([q[0]]) : q, w, C, (u, i) => { const a = q[Math.min(i, q.length - 1)]; let nx = a[0] - cx, ny = a[1] - cy; const d = Math.hypot(nx, ny) || 1; const f = -(nx * LX + ny * LY) / d; // 1 = away from light
    const pinch = closed ? 1 : (0.3 + 0.7 * Math.pow(Math.sin(Math.PI * u), .5)); return (0.45 + 0.9 * clamp(f * .5 + .5)) * pinch; }); }
STYLE.fill = function (p, col, o = {}) { const q = smoothPts(p);
  C.save(); C.beginPath(); C.moveTo(q[0][0], q[0][1]); for (const a of q) C.lineTo(a[0], a[1]); C.closePath();
  if (!(typeof col === 'string' && col.startsWith('rgba'))) { C.fillStyle = PAPERC; C.fill();
    if (col && col !== PAPERC && !o.noWash) { C.globalCompositeOperation = 'multiply'; C.globalAlpha *= (o.wa ?? .78); C.fillStyle = col; C.fill(); C.globalCompositeOperation = 'source-over'; C.globalAlpha /= (o.wa ?? .78); }
    if (o.tone !== -1) hatch(q, o); }
  else { C.fillStyle = col; C.fill(); }
  C.restore(); };
STYLE.line = function (p, col = INK, w = 4, closed = false, o = {}) { if (!col || col.startsWith('rgba(0,0,0,0)')) return; contour(p, w * 1.15, closed); };
STYLE.shape = function (p, col, o = {}) { this.fill(p, col, o); if (o.w !== .01 && !(typeof col === 'string' && col.startsWith('rgba'))) contour(p, (o.w || 4) * 1.1, true); };
// lettering
function etext(s, x, y, size, o = {}) { C.save(); C.font = `${o.italic ? 'italic ' : ''}${o.weight || 700} ${size}px ${o.italic ? 'BodI' : 'Bod'}`; C.textAlign = o.align || 'center'; C.textBaseline = 'middle';
  if (o.track) C.letterSpacing = o.track + 'px'; const n = o.cut === undefined ? s.length : Math.floor(clamp(o.cut) * s.length + .001);
  const str = s.slice(0, n); let xx = x; if (o.align !== 'left' && o.align !== 'right' && n < s.length) { const full = C.measureText(s).width; C.textAlign = 'left'; xx = x - full / 2; }
  if (o.maxW) { const wd = C.measureText(s).width; if (wd > o.maxW) { C.restore(); return etext(s, x, y, size * o.maxW / wd, Object.assign({}, o, { maxW: 0 })); } }
  C.fillStyle = o.col || INK; C.globalAlpha *= (o.a ?? 1); C.fillText(str, xx, y); C.restore(); }
function rule(x0, y0, x1, y1, w = 2) { swellLine([[x0, y0], [lerp(x0, x1, .5), lerp(y0, y1, .5)], [x1, y1]], w, C, () => 1); }
// roundel: double ruled circle with ruled-machine ground (horizontal hairlines) and paper halo
function roundel(cx, cy, r, inner, o = {}) { C.save(); C.beginPath(); C.arc(cx, cy, r, 0, 7); C.fillStyle = PAPERC; C.fill(); C.clip();
  if (!o.plain) { C.strokeStyle = INK; C.lineWidth = .9; C.globalAlpha *= .55; C.beginPath(); for (let y = cy - r; y < cy + r; y += 5) { C.moveTo(cx - r, y); C.lineTo(cx + r, y); } C.stroke(); C.globalAlpha /= .55;
    C.beginPath(); C.arc(cx, cy, r * .78, 0, 7); C.fillStyle = PAPERC; C.globalAlpha *= .9; C.fill(); C.globalAlpha /= .9; }
  if (inner) inner(); C.restore();
  C.save(); C.strokeStyle = INK; C.lineWidth = 4; C.beginPath(); C.arc(cx, cy, r, 0, 7); C.stroke(); C.lineWidth = 1.3; C.beginPath(); C.arc(cx, cy, r + 9, 0, 7); C.stroke(); C.restore(); }
// cartouche: double ruled rectangle on paper
function cartouche(x, y, w, h, o = {}) { C.save(); C.fillStyle = PAPERC; C.fillRect(x, y, w, h);
  if (o.wash) { C.globalCompositeOperation = 'multiply'; C.globalAlpha *= o.wa || .7; C.fillStyle = o.wash; C.fillRect(x + 4, y + 4, w - 8, h - 8); C.globalCompositeOperation = 'source-over'; C.globalAlpha = 1; }
  C.strokeStyle = INK; C.lineWidth = 3.2; C.strokeRect(x, y, w, h); C.lineWidth = 1.1; C.strokeRect(x - 8, y - 8, w + 16, h + 16); C.restore(); }
