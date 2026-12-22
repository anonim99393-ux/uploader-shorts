// shared helpers for the 22 Des batch (after lib.js + style)
const F = (i, f) => Ls(i) + (Le(i) - Ls(i)) * f;           // time at fraction f of line i
const rp = (t, a, d = .4) => clamp((t - a) / d);
const pop = (t, a, d = .35) => eob(rp(t, a, d));
function txt(s, x, y, size, o = {}) { C.save(); C.font = `${o.italic ? 'italic ' : ''}${o.weight || 700} ${size}px ${o.font || 'sans-serif'}`; C.textAlign = o.align || 'center'; C.textBaseline = 'middle';
  if (o.track) C.letterSpacing = o.track + 'px';
  if (o.maxW) { const w = C.measureText(s).width; if (w > o.maxW) { const k = o.maxW / w; C.restore(); return txt(s, x, y, size * k, Object.assign({}, o, { maxW: 0 })); } }
  C.globalAlpha *= (o.a ?? 1);
  if (o.shadow) { C.fillStyle = o.shadow; C.fillText(s, x + (o.sx ?? 5), y + (o.sy ?? 6)); }
  if (o.stroke) { C.strokeStyle = o.stroke; C.lineWidth = o.sw || 8; C.lineJoin = 'round'; C.strokeText(s, x, y); }
  C.fillStyle = o.col || '#111'; C.fillText(s, x, y); C.restore(); }
function sceneOf(t) { let k = 0; for (const l of D.lines) if (t >= l.s - .05) k = l.i; return k; }
function talk(t, who) { return mouthOf(t, who); }
function speaking(t, who) { const l = lineAt(t); return !!(l && l.spk === who); }
function firstChunk(t) { let c = chunkAt(t); if (!c && t < D.lines[0].s) c = Object.assign({ spk: D.lines[0].spk }, D.lines[0].chunks[0]);
  if (!c) { // between lines: keep previous chunk briefly
    for (const l of D.lines) if (t >= l.e && t < l.e + .35) { const cc = l.chunks[l.chunks.length - 1]; c = Object.assign({ spk: l.spk }, cc); } }
  return c; }
// like / comment / share / bell icon shapes, centred, ~±70 units
function icon(kind, x, y, s, cols = {}) { C.save(); C.translate(x, y); C.scale(s, s);
  if (kind === 'like') { shape(rrect(-62, -8, 40, 78, 8), cols.a || '#e8873a'); shape([[-16, -6], [8, -70], [32, -66], [28, -16], [62, -16], [66, 8], [56, 70], [-16, 70]], cols.b || '#f2a65a'); }
  if (kind === 'komen') { shape(ell(0, -8, 74, 56, 30), cols.a || '#5ab0d8'); shape([[-30, 36], [-50, 74], [6, 44]], cols.a || '#5ab0d8'); for (const xx of [-30, 0, 30]) shape(ell(xx, -8, 9, 9, 10), cols.d || '#1b1b1b'); }
  if (kind === 'share') { shape([[-62, 52], [-62, 2], [8, -18], [8, -56], [70, 0], [8, 56], [8, 22], [-30, 26]], cols.a || '#7cc46a'); }
  if (kind === 'bell') { shape([[-50, 40], [-44, -20], [-28, -50], [0, -62], [28, -50], [44, -20], [50, 40], [64, 54], [-64, 54]], cols.a || '#f2c641'); shape(ell(0, 66, 16, 12, 14), cols.b || '#c8952a'); }
  C.restore(); }
// word-timed end card: returns [kind,label,t0] list
function endTimes(i) { return [['like', 'LIKE', F(i, .26)], ['komen', 'KOMEN', F(i, .39)], ['share', 'SHARE', F(i, .54)], ['bell', 'SUBSCRIBE', F(i, .76)]]; }
window.DUR = D.dur;
