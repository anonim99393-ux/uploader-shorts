// Colored-pencil plate: tooth paper, side-of-lead base, hatching, wobbling graphite contour
STYLE.ink = '#3a322c';
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const PAPER = (() => { const c = mk(W, H), g = c.getContext('2d'); g.fillStyle = '#f3ebd9'; g.fillRect(0, 0, W, H);
  const im = g.getImageData(0, 0, W, H), d = im.data; const r = rng(7);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; const n = (r() - .5) * 14 + Math.sin(y * .9 + Math.sin(x * .05) * 2) * 3; d[i] += n; d[i + 1] += n; d[i + 2] += n * .9; }
  g.putImageData(im, 0, 0); const v = g.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(90,60,30,.18)'); g.fillStyle = v; g.fillRect(0, 0, W, H); return c; })();
const TOOTH = (() => { const c = mk(W, H), g = c.getContext('2d'); const im = g.createImageData(W, H), d = im.data; const r = rng(3);
  for (let i = 0; i < W * H; i++) { const v = r(); d[i * 4 + 3] = v > .62 ? (v - .62) * 380 : 0; } g.putImageData(im, 0, 0); return c; })();
function bbox(p) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; }
STYLE.fill = function (p, col, o = {}) {
  const q = wob(resample(p, 16), 1.3, o.seed || 1); C.save(); pathOf(q); C.clip();
  C.globalAlpha *= .55; C.fillStyle = col; C.fill(); C.globalAlpha /= .55;
  const [x0, y0, x1, y1] = bbox(q); const ang = .9 + ((o.seed || 1) % 3 - 1) * .18, ca = Math.cos(ang), sa = Math.sin(ang);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 4; const sp = o.sp || 6.5;
  C.strokeStyle = col; C.lineWidth = 2.3; C.globalAlpha *= .8; C.beginPath(); const sd = (o.seed || 1) * 13 + BOIL * 3;
  for (let k = -R; k < R; k += sp) { const j = (hash(sd + k) - .5) * 3; const a = (hash(sd + k * 2) - .5) * 10;
    C.moveTo(cx - ca * R + -sa * (k + j) + a, cy - sa * R + ca * (k + j)); C.lineTo(cx + ca * R + -sa * (k + j) - a, cy + sa * R + ca * (k + j) + j); }
  C.stroke(); C.restore();
};
STYLE.line = function (p, col = STYLE.ink, w = 4, closed = true, o = {}) {
  const q = wob(resample(p, 12, closed), 1.4, o.seed || 2); C.save(); C.lineJoin = C.lineCap = 'round';
  pathOf(q, closed); C.strokeStyle = col; C.lineWidth = w * .75; C.globalAlpha *= .9; C.stroke();
  pathOf(wob(q, 1.6, (o.seed || 2) + 50), closed); C.lineWidth = w * .4; C.globalAlpha *= .45; C.stroke(); C.restore();
};
STYLE.shape = function (p, col, o = {}) { this.fill(p, col, o); if (o.w !== .01) this.line(p, o.ink || STYLE.ink, o.w || 4.5, true, o); };
function ptext(s, x, y, size, col = STYLE.ink, o = {}) { C.save(); C.font = `${o.weight || 700} ${size}px ${o.font || 'Caveat'}`; C.textAlign = o.align || 'center'; C.textBaseline = 'middle';
  const j = (hash(BOIL + s.length) - .5) * 1.5; C.fillStyle = col; C.globalAlpha *= (o.a ?? 1); C.fillText(s, x + j, y); C.globalAlpha *= .35; C.fillText(s, x + 1.5 - j, y + 1); C.restore(); }
function frameOut() {
  I.save(); I.globalCompositeOperation = 'destination-out'; I.globalAlpha = .55; I.drawImage(TOOTH, 0, 0); I.restore();
  X.globalCompositeOperation = 'source-over'; X.drawImage(PAPER, 0, 0); X.globalCompositeOperation = 'multiply'; X.drawImage(ink, 0, 0); X.globalCompositeOperation = 'source-over';
}
// subtitle tag (paper tag, pencil border)
function subtitle(t) { const c = chunkAt(t); if (!c) return; const font = '700 70px Caveat'; const ls = wrapLines(c.text, 860, 70, font); const lh = 72;
  const h = ls.length * lh + 44, y0 = 1420 - h; let w = 0; C.font = font; for (const l of ls) w = Math.max(w, C.measureText(l).width); w += 70;
  const k = ease((t - c.s) / .12); C.save(); C.globalAlpha *= k;
  shape(rrect(540 - w / 2, y0, w, h, 16), '#fbf5e6', { seed: 900, sp: 30, w: 4 });
  ls.forEach((l, i) => ptext(l, 540, y0 + 22 + lh / 2 + i * lh, 70, '#2c2622')); C.restore(); }
