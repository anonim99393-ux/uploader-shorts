// Crayon picture book: wax on toothy paper, zig-zag colouring past the outline, boiling heavy outline
STYLE.ink = '#2d2a3a';
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const PAPER = (() => { const c = mk(W, H), g = c.getContext('2d'); g.fillStyle = '#f4efe3'; g.fillRect(0, 0, W, H);
  const im = g.getImageData(0, 0, W, H), d = im.data; const r = rng(5);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; const n = (r() - .5) * 12 + Math.sin(y * .5) * 2; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(im, 0, 0); const v = g.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(120,80,30,.16)'); g.fillStyle = v; g.fillRect(0, 0, W, H); return c; })();
const TOOTH = (() => { const c = mk(W, H), g = c.getContext('2d'); const im = g.createImageData(W, H), d = im.data; const r = rng(9);
  let row = new Float32Array(W); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = r() * .7 + .3 * Math.abs(Math.sin(x * .31 + y * .07) * Math.sin(y * .23)); d[(y * W + x) * 4 + 3] = v > .58 ? Math.min(255, (v - .58) * 700) : 0; } g.putImageData(im, 0, 0); return c; })();
function bbox(p) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; }
function darker(col) { if (col[0] !== '#') return STYLE.ink; const n = parseInt(col.slice(1), 16); const r = (n >> 16) * .45, g = (n >> 8 & 255) * .45, b = (n & 255) * .5; return `rgb(${r|0},${g|0},${b|0})`; }
STYLE.fill = function (p, col, o = {}) {
  const q = wob(resample(p, 16), 2.5, o.seed || 1); const [x0, y0, x1, y1] = bbox(q); C.save();
  // clip to slightly grown outline (overshoot)
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; const g = q.map(([x, y]) => [x + Math.sign(x - cx) * 5, y + Math.sign(y - cy) * 5]); pathOf(g); C.clip();
  C.globalAlpha *= .35; C.fillStyle = col; C.fill(); C.globalAlpha /= .35;
  const ang = -.5 + ((o.seed || 1) % 5) * .22, ca = Math.cos(ang), sa = Math.sin(ang); const R = Math.hypot(x1 - x0, y1 - y0) / 2 + 8; const sp = o.sp || 11;
  C.strokeStyle = col; C.lineWidth = sp * 1.15; C.lineJoin = 'round'; C.lineCap = 'round'; C.globalAlpha *= .85; C.beginPath(); const sd = (o.seed || 1) * 7 + BOIL * 5; let first = true;
  for (let k = -R, i = 0; k < R; k += sp, i++) { const j = (hash(sd + i) - .5) * 4; const e = i % 2 ? 1 : -1;
    const ax = cx + ca * R * e - sa * (k + j), ay = cy + sa * R * e + ca * (k + j); if (first) { C.moveTo(ax, ay); first = false; } else C.lineTo(ax, ay); }
  C.stroke(); C.restore();
};
STYLE.line = function (p, col = STYLE.ink, w = 6, closed = true, o = {}) {
  const q = wob(resample(p, 10, closed), 1.8, o.seed || 2); C.save(); C.lineJoin = C.lineCap = 'round'; pathOf(q, closed); C.strokeStyle = col; C.lineWidth = w * 1.1; C.globalAlpha *= .92; C.stroke();
  pathOf(wob(q, 2, (o.seed || 2) + 31), closed); C.lineWidth = w * .5; C.globalAlpha *= .5; C.stroke(); C.restore(); };
STYLE.shape = function (p, col, o = {}) { this.fill(p, col, o); if (o.w !== .01) this.line(p, o.ink || darker(col), o.w || 6.5, true, o); };
function ptext(s, x, y, size, col = STYLE.ink, o = {}) { C.save(); C.font = `700 ${size}px ${o.font || 'Kalam'}`; C.textAlign = o.align || 'center'; C.textBaseline = 'middle';
  const j = (hash(BOIL + s.length) - .5) * 2; C.fillStyle = col; C.globalAlpha *= (o.a ?? 1); C.fillText(s, x + j, y); C.globalAlpha *= .4; C.fillText(s, x + 2 - j, y + 2); C.restore(); }
function frameOut() {
  I.save(); I.globalCompositeOperation = 'destination-out'; I.globalAlpha = .75; I.drawImage(TOOTH, 0, 0); I.restore();
  X.globalCompositeOperation = 'source-over'; X.drawImage(PAPER, 0, 0); X.globalCompositeOperation = 'multiply'; X.drawImage(ink, 0, 0); X.globalCompositeOperation = 'source-over'; }
function subtitle(t) { const c = chunkAt(t); if (!c) return; const font = '700 64px Kalam'; const ls = wrapLines(c.text, 860, 64, font); const lh = 74;
  const h = ls.length * lh + 40, y0 = 1425 - h; let w = 0; C.font = font; for (const l of ls) w = Math.max(w, C.measureText(l).width); w += 70;
  const k = ease((t - c.s) / .12); C.save(); C.globalAlpha *= k; shape(rrect(540 - w / 2, y0, w, h, 26), '#fff6c9', { seed: 900, sp: 14, w: 6, ink: '#e0a020' });
  ls.forEach((l, i) => ptext(l, 540, y0 + 22 + lh / 2 + i * lh, 64, '#2d2a3a')); C.restore(); }
