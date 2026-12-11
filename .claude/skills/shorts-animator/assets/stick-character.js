// Dressed stick people: same skeleton and springs as the style, plus a shirt, trousers, shoes, hair and a face.
const LOOKS = [
  { shirt: '#2F80ED', pants: '#2E3A59', hair: 'short', hairC: '#3A2A1E', skin: '#F6C9A0' },   // the gardener
  { shirt: '#F2A93B', pants: '#5B4B8A', hair: 'pony', hairC: '#1F1B1A', skin: '#E9B48A' },
  { shirt: '#3FAE6A', pants: '#2E3A59', hair: 'spiky', hairC: '#6B3E26', skin: '#F3C49B' },
  { shirt: '#E86AA6', pants: '#3B3B4F', hair: 'bob', hairC: '#2A2A2A', skin: '#D9A07A' },
];
function qpath(A, Q, E, t0, t1, n = 16) { const out = []; for (let i = 0; i <= n; i++) out.push(qpt(A, Q, E, lerp(t0, t1, i / n))); return out; }
function polyStroke(P, w, col, outline = true) {
  const draw = (ww, c) => { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (const q of P) g.lineTo(q[0], q[1]); g.lineWidth = ww; g.strokeStyle = c; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
  if (outline) draw(w + 7, C.ink); draw(w, col);
}
function dressed(f, p, look, expr = 'smile') {
  const S = f.S, j = joints(f, p), lw = Math.max(3, 7 * clamp(Math.sqrt(S / 380), .6, 1.05));
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  // legs: trousers to just above the ankle, then a shoe
  for (const [K, F] of [j.lL, j.lR]) {
    const Q = ctrl(j.Hp, K, F, .8);
    g.beginPath(); g.moveTo(j.Hp[0], j.Hp[1]); g.quadraticCurveTo(Q[0], Q[1], F[0], F[1]); g.lineWidth = lw; g.strokeStyle = C.ink; g.stroke();
    polyStroke(qpath(j.Hp, Q, F, 0, .8), .085 * S, look.pants);
    g.beginPath(); g.ellipse(F[0] + .02 * S, F[1] - .012 * S, .05 * S, .026 * S, 0, 0, Math.PI * 2); g.fillStyle = '#2B2B33'; g.fill();
  }
  // shirt along the spine
  const d = [j.N[0] - j.Hp[0], j.N[1] - j.Hp[1]], L = Math.hypot(d[0], d[1]) || 1, n = [-d[1] / L, d[0] / L];
  const top = qpt(j.Hp, j.Cc, j.N, .93), mid = qpt(j.Hp, j.Cc, j.N, .5), bot = [j.Hp[0] - d[0] / L * .04 * S, j.Hp[1] - d[1] / L * .04 * S];
  const ws = .105 * S, wm = .092 * S, wh = .098 * S;
  g.beginPath();
  g.moveTo(top[0] + n[0] * ws, top[1] + n[1] * ws);
  g.quadraticCurveTo(mid[0] + n[0] * wm * 1.05, mid[1] + n[1] * wm * 1.05, bot[0] + n[0] * wh, bot[1] + n[1] * wh);
  g.lineTo(bot[0] - n[0] * wh, bot[1] - n[1] * wh);
  g.quadraticCurveTo(mid[0] - n[0] * wm * 1.05, mid[1] - n[1] * wm * 1.05, top[0] - n[0] * ws, top[1] - n[1] * ws);
  g.closePath(); g.fillStyle = look.shirt; g.fill(); g.lineWidth = lw * .8; g.strokeStyle = C.ink; g.stroke();
  // arms: stick forearm, short sleeve, a small hand
  const sTop = qpt(j.Hp, j.Cc, j.N, .86);
  j.ShL = [sTop[0] - n[0] * ws * .8, sTop[1] - n[1] * ws * .8]; j.ShR = [sTop[0] + n[0] * ws * .8, sTop[1] + n[1] * ws * .8];
  [[j.aL, f.noL, j.ShL], [j.aR, f.noR, j.ShR]].forEach(([[El, Hn], skip, Sh]) => {
    if (skip) return;
    const E2 = [El[0] + Sh[0] - j.Sh[0], El[1] + Sh[1] - j.Sh[1]], H2 = [Hn[0] + Sh[0] - j.Sh[0], Hn[1] + Sh[1] - j.Sh[1]];
    const Q = ctrl(Sh, E2, H2, .8);
    g.beginPath(); g.moveTo(Sh[0], Sh[1]); g.quadraticCurveTo(Q[0], Q[1], H2[0], H2[1]); g.lineWidth = lw; g.strokeStyle = C.ink; g.stroke();
    polyStroke(qpath(Sh, Q, H2, 0, .3), .072 * S, look.shirt);
    g.beginPath(); g.arc(H2[0], H2[1], .026 * S, 0, Math.PI * 2); g.fillStyle = look.skin; g.fill(); g.lineWidth = lw * .6; g.strokeStyle = C.ink; g.stroke();
    if (Sh === j.ShR) j.handR = H2; else j.handL = H2;
  });
  j.handR = j.handR || [j.aR[1][0] + j.ShR[0] - j.Sh[0], j.aR[1][1] + j.ShR[1] - j.Sh[1]];
  // head: skin, hair, face
  const r = GEO.headR * S, up = [(j.Hd[0] - j.N[0]) / r, (j.Hd[1] - j.N[1]) / r], a = Math.atan2(up[1], up[0]) + Math.PI / 2;
  g.translate(j.Hd[0], j.Hd[1]); g.rotate(a);
  const hairFill = () => { g.fillStyle = look.hairC; g.fill(); g.lineWidth = lw * .7; g.strokeStyle = C.ink; g.stroke(); };
  if (look.hair === 'pony') { g.beginPath(); g.ellipse(-r * 1.05, -r * .05, r * .32, r * .62, -.35, 0, Math.PI * 2); hairFill(); }
  if (look.hair === 'bob') { g.beginPath(); g.roundRect(-r * 1.12, -r * 1.1, r * 2.24, r * 1.55, r * .7); hairFill(); }
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = look.skin; g.fill(); g.lineWidth = lw * .85; g.strokeStyle = C.ink; g.stroke();
  // hair cap
  g.beginPath(); g.arc(0, 0, r * 1.06, Math.PI * 1.03, Math.PI * 1.97);
  if (look.hair === 'spiky') { for (let k = 4; k >= 0; k--) { const x = lerp(-r, r, k / 4); g.lineTo(x + r * .12, -r * .42); g.lineTo(x, -r * .2); } }
  else { g.quadraticCurveTo(r * .5, -r * .15, r * .1, -r * .42); g.quadraticCurveTo(-r * .4, -r * .2, -r * 1.05, -r * .1); }
  g.closePath(); hairFill();
  if (look.hair === 'spiky') { for (let k = 0; k < 4; k++) { g.beginPath(); const x = lerp(-r * .7, r * .7, k / 3); g.moveTo(x - r * .2, -r * .9); g.lineTo(x, -r * 1.35); g.lineTo(x + r * .2, -r * .9); hairFill(); } }
  // face
  g.fillStyle = C.ink;
  for (const ex of [-.34, .34]) { g.beginPath(); g.ellipse(ex * r, r * .08, r * .085, r * .11, 0, 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = .45; g.fillStyle = '#F08A8A';
  for (const ex of [-.58, .58]) { g.beginPath(); g.arc(ex * r, r * .36, r * .13, 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = 1;
  g.beginPath();
  if (expr === 'wow') { g.ellipse(0, r * .48, r * .14, r * .19, 0, 0, Math.PI * 2); g.fillStyle = '#7A2E2E'; g.fill(); g.lineWidth = lw * .6; g.stroke(); }
  else { g.arc(0, r * .3, r * .3, .18 * Math.PI, .82 * Math.PI); g.lineWidth = lw * .7; g.strokeStyle = C.ink; g.stroke(); }
  g.restore();
  return j;
}
