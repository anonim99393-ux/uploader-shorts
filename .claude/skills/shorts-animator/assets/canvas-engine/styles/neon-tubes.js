// Neon tubes at night: brick wall, glass tubes with bore + highlight, bloom, wet street reflection
STYLE.ink = '#fff4e8';
const FL = 1180;
LOOK.raka = { hood: '#ff8a2a', hood2: '#ff6a1a', pants: '#3d75ff', skin: '#ffc9a0', hair: '#c78bff', shoe: '#d8dcff' };
LOOK.raka27 = { hood: '#1ff2d9', hood2: '#14c9b4', pants: '#3d75ff', skin: '#ffc9a0', hair: '#c78bff', shoe: '#d8dcff', headband: '#ff2a3a', beard: true };
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const BG = (() => { const c = mk(W, H), g = c.getContext('2d'); g.fillStyle = '#14101a'; g.fillRect(0, 0, W, H); const r = rng(4);
  for (let y = 0, row = 0; y < FL; y += 46, row++) for (let x = (row % 2) * -60; x < W; x += 120) { const v = 26 + r() * 16; g.fillStyle = `rgb(${v + 14},${v - 2},${v + 4})`; g.fillRect(x + 3, y + 3, 114, 40); }
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, W, FL); return c; })();
const GL = mk(W / 4, H / 4), G = GL.getContext('2d'); const GL2 = mk(W / 8, H / 8), G2 = GL2.getContext('2d');
STYLE.fill = function (p, col, o = {}) { const q = wob(resample(p, 18), .6, o.seed || 1); C.save(); pathOf(q); C.globalAlpha *= (o.fa ?? .16); C.fillStyle = col; C.fill(); C.restore(); };
STYLE.line = function (p, col = STYLE.ink, w = 6, closed = true, o = {}) { const q = resample(p, 16, closed); const fl = o.flick ?? 1; if (fl <= 0) { C.save(); pathOf(q, closed); C.strokeStyle = 'rgba(200,200,220,.18)'; C.lineWidth = w * 1.2; C.stroke(); C.restore(); return; }
  C.save(); C.lineJoin = C.lineCap = 'round'; C.globalAlpha *= fl; pathOf(q, closed); C.strokeStyle = col; C.lineWidth = w * 1.5; C.stroke();
  C.strokeStyle = 'rgba(255,255,255,.75)'; C.lineWidth = Math.max(1.5, w * .45); C.stroke(); C.restore(); };
STYLE.shape = function (p, col, o = {}) { if (o.w === .01) return this.fill(p, col, Object.assign({ fa: .3 }, o)); this.fill(p, col, o); this.line(p, col, o.w ? Math.min(o.w, 7) : 6, true, o); };
function ntext(s, x, y, size, col, o = {}) { C.save(); C.font = `${size}px TN`; C.textAlign = o.align || 'center'; C.textBaseline = 'middle'; C.lineJoin = 'round'; const fl = o.flick ?? 1;
  if (fl <= 0) { C.strokeStyle = 'rgba(200,200,220,.2)'; C.lineWidth = size * .07; C.strokeText(s, x, y); C.restore(); return; }
  C.globalAlpha *= fl; C.strokeStyle = col; C.lineWidth = size * .09; C.strokeText(s, x, y); C.strokeStyle = 'rgba(255,255,255,.85)'; C.lineWidth = size * .03; C.strokeText(s, x, y); C.restore(); }
function board(x, y, w, h, col) { C.save(); C.fillStyle = col; C.globalAlpha *= .9; C.beginPath(); C.roundRect(x, y, w, h, 18); C.fill(); C.restore(); }
function flicker(t, t0, seed = 1) { const u = t - t0; if (u < 0) return 0; if (u > .45) return 1; return hash(Math.floor(u * 30) + seed * 17) > .45 ? 1 : .15; }
function frameOut() {
  X.globalCompositeOperation = 'source-over'; X.drawImage(BG, 0, 0);
  // light spill on wall from tubes: big blur
  G.clearRect(0, 0, W / 4, H / 4); G.filter = 'blur(10px)'; G.drawImage(ink, 0, 0, W / 4, H / 4); G.filter = 'none';
  G2.clearRect(0, 0, W / 8, H / 8); G2.filter = 'blur(14px)'; G2.drawImage(ink, 0, 0, W / 8, H / 8); G2.filter = 'none';
  X.globalCompositeOperation = 'lighter'; X.globalAlpha = .9; X.drawImage(GL2, 0, 0, W, H); X.globalAlpha = 1; X.drawImage(GL, 0, 0, W, H); X.drawImage(ink, 0, 0);
  // wet street: reflection of the band above the floor
  X.globalCompositeOperation = 'source-over'; X.fillStyle = '#07060a'; X.fillRect(0, FL, W, H - FL);
  X.save(); X.beginPath(); X.rect(0, FL, W, H - FL); X.clip(); X.translate(0, FL * 2); X.scale(1, -1); X.globalAlpha = .45; X.filter = 'blur(3px)'; X.globalCompositeOperation = 'lighter';
  X.drawImage(cv, 0, FL - (H - FL), W, H - FL, 0, FL - (H - FL), W, H - FL); X.restore(); X.filter = 'none';
  X.save(); X.globalCompositeOperation = 'source-over'; const gr = X.createLinearGradient(0, FL, 0, H); gr.addColorStop(0, 'rgba(7,6,10,0)'); gr.addColorStop(1, 'rgba(7,6,10,.85)'); X.fillStyle = gr; X.fillRect(0, FL, W, H - FL);
  X.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 30; i++) { const x = hash(i + BOIL) * W, y = FL + 20 + hash(i * 3 + BOIL) * (H - FL - 40); X.fillRect(x, y, 30 + hash(i) * 50, 2); } X.restore();
  X.fillStyle = '#2a2530'; X.fillRect(0, FL, W, 8);
  // subtitles drawn on top in screen space
  SUB && SUB();
}
let SUB = null;
function subtitle(t) { SUB = () => { const c = chunkAt(t); if (!c) return; const prev = C; C = X; const size = 66; X.font = `${size}px TN`; const ls = wrapLines(c.text, 880, size, `${size}px TN`); const lh = 80;
  const h = ls.length * lh + 40, y0 = 1430 - h; let w = 0; for (const l of ls) w = Math.max(w, X.measureText(l).width); w += 70;
  const col = c.spk === 'Raka2027' ? '#1ff2d9' : '#ffb36b'; X.save(); X.fillStyle = 'rgba(10,8,16,.82)'; X.beginPath(); X.roundRect(540 - w / 2, y0, w, h, 20); X.fill(); X.strokeStyle = col; X.lineWidth = 4; X.shadowColor = col; X.shadowBlur = 18; X.stroke(); X.restore();
  ls.forEach((l, i) => { X.save(); X.font = `${size}px TN`; X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillStyle = '#fff8ef'; X.shadowColor = col; X.shadowBlur = 14; X.fillText(l, 540, y0 + 20 + lh / 2 + i * lh); X.restore(); });
  C = prev; }; }
