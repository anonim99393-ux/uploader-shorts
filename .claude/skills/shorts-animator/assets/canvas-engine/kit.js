// shared helpers on top of lib.js (load after lib.js)
C = X;
const EMO = {}; for (const k of ['1f44d', '1f4ac', '2197-fe0f', '1f514']) { const im = new Image(); im.src = 'emoji/' + k + '.png'; EMO[k] = im; }
function emojiRow(cx, cy, size, k, gap) { const ks = ['1f44d', '1f4ac', '2197-fe0f', '1f514']; gap = gap || size * 1.5;
  ks.forEach((e, i) => { const kk = clamp(k * 4 - i * .6); if (kk <= 0) return; const s = size * eob(kk); const x = cx + (i - 1.5) * gap;
    C.drawImage(EMO[e], x - s / 2, cy - s / 2, s, s); }); }
function txt(s, x, y, size, col, font, align = 'center', base = 'middle') { C.font = `${size}px ${font}`; C.textAlign = align; C.textBaseline = base; C.fillStyle = col; C.fillText(s, x, y); }
function fitFont(s, maxW, size, font) { C.font = `${size}px ${font}`; const w = C.measureText(s).width; return w > maxW ? size * maxW / w : size; }
function curChunk(t) { const c = chunkAt(t); if (c) return c; let best = null; for (const l of D.lines) for (const ch of l.chunks) if (ch.e <= t && (!best || ch.e > best.e) && t - ch.e < .5) best = Object.assign({ spk: l.spk }, ch); return best; }
function li(t) { let k = -1; for (const l of D.lines) if (t >= l.s - .05) k = l.i; return k; }   // index of the latest started line
function lt(t, i) { return t - Ls(i); }  // time since line i started
const pk = (t, a, d = .35) => eob(clamp((t - a) / d));
const fadeIn = (t, a, d = .3) => clamp((t - a) / d);
function loadFonts(list) { return Promise.all(list.map(f => document.fonts.load(f))); }
