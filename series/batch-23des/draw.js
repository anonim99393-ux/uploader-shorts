// smooth-shape helpers shared by the three films
function crv(p, closed = true) { const n = p.length; C.beginPath(); C.moveTo(p[0][0], p[0][1]); const m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) { const g = k => closed ? p[(k + n) % n] : p[clamp(k, 0, n - 1)]; const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); C.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); } if (closed) C.closePath(); }
function blob(p, fill, ink, w = 6) { crv(p); if (fill) { C.fillStyle = fill; C.fill(); } if (ink) { C.strokeStyle = ink; C.lineWidth = w; C.lineJoin = 'round'; C.stroke(); } }
function curve(p, ink, w = 6) { crv(p, false); C.strokeStyle = ink; C.lineWidth = w; C.lineCap = C.lineJoin = 'round'; C.stroke(); }
function oval(x, y, rx, ry, fill, ink, w = 6, r = 0) { C.beginPath(); C.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), r, 0, 6.2832); if (fill) { C.fillStyle = fill; C.fill(); } if (ink) { C.strokeStyle = ink; C.lineWidth = w; C.stroke(); } }
function box(x, y, w, h, r, fill, ink, lw = 6) { C.beginPath(); C.roundRect(x, y, w, h, r); if (fill) { C.fillStyle = fill; C.fill(); } if (ink) { C.strokeStyle = ink; C.lineWidth = lw; C.stroke(); } }
function pl(p, fill, ink, w = 6) { C.beginPath(); p.forEach(([x, y], i) => i ? C.lineTo(x, y) : C.moveTo(x, y)); C.closePath(); if (fill) { C.fillStyle = fill; C.fill(); } if (ink) { C.strokeStyle = ink; C.lineWidth = w; C.lineJoin = 'miter'; C.stroke(); } }
// tube limb with outline: two strokes
function limb(p, col, ink, w, o = 6) { crv(p, false); C.lineCap = C.lineJoin = 'round'; C.strokeStyle = ink; C.lineWidth = w + o * 2; C.stroke(); crv(p, false); C.strokeStyle = col; C.lineWidth = w; C.stroke(); }
const step = (t, f = 12) => Math.floor(t * f) / f;
