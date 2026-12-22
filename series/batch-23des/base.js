// shared by the three films: seeded paper grain + word-timed helpers (after lib.js + kit.js)
C = X;
function noiseTex(a = 26, w = 512, fibres = 260, col = [255, 240, 210]) { const c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d'); const d = g.createImageData(w, w); const r = rng(77);
  for (let i = 0; i < w * w; i++) { const v = r(); const k = v > .5 ? 255 : 0; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = k; d.data[i * 4 + 3] = Math.abs(v - .5) * a; } g.putImageData(d, 0, 0);
  g.strokeStyle = `rgba(${col},.10)`; for (let i = 0; i < fibres; i++) { const x = r() * w, y = r() * w, an = r() * 6.3, l = 8 + r() * 26; g.lineWidth = .8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(an) * l * .5 + 4, y + Math.sin(an) * l * .5, x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke(); } return c; }
const GRAIN = noiseTex(); let GP = null;
function grain(a = 1) { if (!GP) GP = X.createPattern(GRAIN, 'repeat'); X.save(); X.globalAlpha = a; X.fillStyle = GP; X.fillRect(0, 0, W, H); X.restore(); }
function poly(p, col) { C.beginPath(); p.forEach(([x, y], i) => i ? C.lineTo(x, y) : C.moveTo(x, y)); C.closePath(); if (col) { C.fillStyle = col; C.fill(); } }
function at(x, y, s, r, fn) { C.save(); C.translate(x, y); if (r) C.rotate(r); C.scale(Array.isArray(s) ? s[0] : s, Array.isArray(s) ? s[1] : s); fn(); C.restore(); }
function fade(a, fn) { if (a <= 0) return; C.save(); C.globalAlpha *= clamp(a); fn(); C.restore(); }
function boot(fonts, frame) { Promise.all(fonts.map(f => document.fonts.load(f, 'Aa0'))).then(() => { window.render = t => { T = t; C = X; X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; frame(t); }; window.render(0); window.READY = true; }); }
