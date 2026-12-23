import { THREE, SURF, F, fog, env, life } from './world.js';
import { props, beaver, AX, AY, HD } from './props.js';
import { DUR, P as PH } from './data.js';
import { clamp, lerp, seg, ss, eio, eo, ei, back, spring, hash, vnoise } from '/core/lib.js';
const W = innerWidth, H = innerHeight, K = W / 1080, PI = Math.PI, A = i => PH[i].a, B = i => PH[i].b, now = (t, a, b) => t >= a && t < b;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('g'), antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(); scene.fog = fog; const cam = new THREE.PerspectiveCamera(50, W / H, .1, 400);
const hemi = new THREE.HemisphereLight('#d9fbff', '#c9a878', 1.7), sun = new THREE.DirectionalLight('#fff3d6', 3.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 14, bottom: -10, near: 1, far: 60 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; scene.add(hemi, sun, sun.target);
const E = env(scene), L = life(scene), P = props(scene), BV = beaver(scene);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), Eu = new THREE.Euler();
const put = (m, i, x, y, z, s, rx = 0, ry = 0, rz = 0, sy = s, sz = s) => m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(Eu.set(rx, ry, rz)), S.set(s, sy, sz)));
const hide = (m, i) => put(m, i, 0, -50, 0, .0001), upd = m => m.instanceMatrix.needsUpdate = true;
// ---------- state ----------
const FL = SURF - F - .35, OFF0 = -1.03;         // floating offset; early offset (slab resting on the sand)
const eleT = i => A(6) - .55 + i * .19;           // each elephant lands
const isNight = t => { let n = 0; const w = (a, b, f = .5) => n = Math.max(n, Math.min(seg(t, a - f, a), 1 - seg(t, b, b + f))); w(A(29), A(30) - .15, .12); w(A(40), A(42) - .1, .45); if (now(t, A(42), A(43) + 1)) n = .5 - .5 * Math.cos((t - A(42)) * 7); w(A(53), DUR + 9, .0005); return n; };
function roomOff(t) {
  if (t < A(3)) return OFF0 + Math.max(0, Math.sin(t * 2.2)) * .03;
  if (t < A(6) - .6) { const u = t - A(3) - .35, tw = Math.max(0, u) * .25; const s = A(4) - .1; if (t < s) return OFF0 + .25 * ss((t - A(3)) / (s - A(3))) + Math.sin(t * 30) * .02; const k = clamp((t - s) / 1.35), y = lerp(OFF0 + .25, FL + 1.5, ei(k) * .55 + k * .45); return k < 1 ? y : FL + 1.5 * Math.exp(-(t - s - 1.35) * 1.5) * Math.cos((t - s - 1.35) * 4) + Math.sin(t * 1.6) * .12; }
  if (t < A(7)) { let y = FL + Math.sin(t * 1.6) * .08; for (let i = 0; i < 12; i++) { const u = t - eleT(i); if (u > 0) y -= .27 * spring(u, 9, .35); } return y - .6 * ei((t - eleT(11)) / 1.2); }
  if (t < A(8) - .05) return OFF0;
  if (t < A(9)) return 2.6 + Math.sin(t * 1.9) * .13;
  if (t < A(11)) return lerp(2.6, 0, eio((t - A(9) - .3) / (B(9) - A(9) - .2))) - .06 * Math.exp(-Math.max(0, t - B(9)) * 6) * Math.sin(Math.max(0, t - B(9)) * 25);
  if (now(t, A(41), A(42))) return Math.sin(t * 34) * .02;
  if (now(t, A(44), A(45))) return -.05 + Math.sin(t * 12) * .045;
  return 0;
}
const useArch = t => t >= A(17), pilesOn = t => t >= A(8) - .05, hasTower = t => t >= A(26);
const flood = t => t < A(16) ? 0 : t < A(17) ? 1.75 * eo((t - A(16)) / 1.3) : t < A(25) ? 0 : t < A(26) + .4 ? 1.5 * eo((t - A(25)) / 1.3) : now(t, A(26), A(27)) ? 1.5 * (1 - ss((t - A(26) - .4) / .9)) : 0;
const rust = t => t < A(42) ? 0 : t < A(44) + .1 ? .98 * ss((t - A(42)) / (A(44) - A(42) - .2)) : t < A(45) ? .98 : .06;
const zincK = t => t < A(46) ? 1 : t < A(48) ? lerp(1, .62, (t - A(46)) / (A(48) - A(46))) : t < A(49) ? lerp(.62, .16, ss((t - A(48)) / (A(49) - A(48)))) : t < A(49) + .35 ? .16 * (1 - (t - A(49)) / .35) : back((t - A(49) - .35) / .35);
// ---------- shots: [t0, camera/target from, to, easing, fov] ----------
const SH = [
  [0, [4.2, 3.6, 13.4, .1, 1.35, 0], [2.0, 3.1, 11.8, .1, 1.45, 0]],
  [A(3), [-6.2, 1.2, 8.6, -2.6, 1.3, 1], [-5.4, .9, 7.6, -2.6, 1.5, 1]],
  [A(4) - .12, 'up'],
  [A(5), [3.6, 4.6, 14.5, 0, 7.3, 0], [2.2, 4.0, 13.4, 0, 7.5, 0]],
  [A(6) - .7, [4.5, 13.4, 17.5, 0, 11.2, 0], [3.2, 13.0, 16.2, 0, 10.0, 0]],
  [A(7), [3.4, 3.2, 17.0, 0, 3.0, 0], [2.4, 2.8, 15.2, 0, 2.9, 0]],
  [A(8) - .05, [-6.4, 2.0, 10.5, -1.5, 1.5, 1], [-5.4, 1.7, 9.6, -1.6, 1.5, 1]],
  [A(9), [4.4, 3.6, 14.6, 0, 3.4, 0], [2.6, 3.0, 12.6, 0, 3.0, 0]],
  [A(11), [1.6, 3.6, 10.2, -.2, 2.7, 0], [1.2, 3.6, 9.6, -.2, 2.7, 0]],
  [A(12), [-4.4, 4.2, 14.5, 0, 4.0, 0], [-2.6, 4.2, 13.6, 0, 3.4, 0]],
  [A(14), [2.2, 3.7, 8.2, .3, 3.1, 1.5], [1.6, 3.6, 6.6, .4, 3.2, 1.6]],
  [A(16), [2.8, 4.0, 12.4, 0, 2.6, 0], [1.8, 3.6, 11.4, 0, 2.5, 0]],
  [A(17), [-4.6, 4.4, 13.6, 0, 2.9, 0], [3.4, 4.0, 13.0, 0, 2.8, 0]],
  [A(19), [2.6, 1.8, 11.6, .12, .72, 4.6], [1.6, 1.6, 10.9, .1, .72, 4.6]],
  [A(20), [.6, 4.2, 14.6, 0, 3.0, 0], [0, 3.6, 12.6, 0, 2.8, 0]],
  [A(23), [4.6, 3.6, 11.4, 1.3, 2.5, 1.5], [4.0, 3.4, 10.4, 1.3, 2.6, 1.5]],
  [A(24) - .05, [4.2, 3.6, 10.2, .9, 2.8, 1], [3.4, 3.4, 9.2, .8, 2.7, 1]],
  [A(26), [-2.6, 4.2, 15.8, 1.5, 3.2, 0], [-1.6, 13.2, 17.0, 3.2, 10.9, 0]],
  [A(27), [6.6, 9.4, 7.6, 4.2, 8.6, 0], [6.4, 3.6, 7.8, 4.0, 2.7, 0]],
  [A(28), [-3.2, 6.4, 23, 1.7, 5.3, 0], [-1.4, 5.8, 21.4, 1.7, 5.3, 0]],
  [A(29) - .12, [1.4, 3.9, 9.2, -.7, 2.7, 0], [.8, 3.7, 8.3, -.8, 2.7, 0]],
  [A(30) - .15, [-2.4, 3.6, 8.6, -.7, 2.6, 0], [-1.5, 3.5, 7.4, -.7, 2.7, 0]],
  [A(33), [2.2, 3.6, 10.6, 0, 2.7, 0], [1.4, 3.6, 9.6, 0, 2.7, 0]],
  [A(34), [-6.6, 4.4, 13.0, -.9, 3.9, 0], [-5.6, 8.6, 14.6, -.9, 7.6, 0]],
  [A(35), [-5.6, 6.4, 13.2, -1.1, 5.8, 0], [-4.2, 6.0, 12.4, -1.1, 5.8, 0]],
  [A(37), [-5.6, 12.6, 9.6, -1.2, 10.7, 0], [-4.6, 12.2, 9.0, -1.2, 10.7, 0]],
  [A(38) - .1, [2.4, 3.2, 11.8, .1, 3.3, 0], [.9, 2.9, 11.0, .1, 3.7, 0]],
  [A(40), [1.4, 3.8, 9.4, -.6, 2.7, 0], [.9, 3.7, 8.6, -.6, 2.7, 0]],
  [A(41) - .1, [-5.0, 1.7, 8.2, -2.2, .8, 1.7], [-4.6, 1.5, 7.2, -2.35, .4, 1.7]],
  [A(42), [-4.7, 1.3, 7.0, -2.45, -.05, 1.7], [-3.7, 1.15, 5.8, -2.45, -.1, 1.7]],
  [A(44), [-6.0, 1.7, 14.0, .1, 2.6, 0], [-4.6, 1.5, 13.0, .1, 2.6, 0]],
  [A(45), [-3.9, 1.7, 9.4, -1.75, .3, 2], [-3.5, 1.6, 8.8, -1.8, .3, 2]],
  [A(46), [-3.9, 1.2, 6.0, -2.45, -.1, 1.9], [-3.3, 1.1, 5.5, -2.47, -.1, 1.9]],
  [A(48), [-3.7, 1.7, 9.1, -1.75, .3, 2], [-3.4, 1.6, 8.6, -1.8, .3, 2]],
  [A(51) - .15, [-9.5, 6.4, 18.5, 1.3, 4.6, 0], [-2.6, 5.4, 21, 1.6, 5.0, 0]],
  [A(52), [10.5, 13.6, 15.5, 2.7, 10.9, 0], [7.2, 12.9, 16.5, 2.9, 11.1, 0]],
  [A(53), [1.0, 3.9, 9.0, -.6, 2.7, 0], [.5, 3.8, 8.4, -.6, 2.7, 0]],
  [A(54), [-2.6, 3.2, 12.6, .2, 3.1, 0], [-1.4, 3.0, 11.6, .2, 3.1, 0]],
  [A(55) - .1, [-.7, F + 1.75, -1.9, .35, F + 1.45, 6], [-.6, F + 1.75, -1.75, .3, F + 1.45, 6]],
  [A(56) - .1, [1.8, 3.6, 16.2, 0, 3.6, 0], [0, 3.5, 14.8, 0, 3.75, 0]]];
window.SHOTS = SH.map(s => s[0]);
function camera(t) { let i = SH.length - 1; while (SH[i][0] > t) i--; const s = SH[i], e = i + 1 < SH.length ? SH[i + 1][0] : DUR, u = (t - s[0]) / (e - s[0]); let c;
  if (s[1] === 'up') { const y = roomOff(t) + 3.4, k = clamp((t - s[0]) / 1.5); c = [3.0 + k * 1.2, lerp(2.2, 12.9, ss(k * 1.02)), 12.6 + k * 3, 0, lerp(2.2, 10.2, ss(k * 1.12)), 0]; }
  else { const k = i === 17 || i === 18 || i === 23 ? eio(u) : u * .55 + ss(u) * .45; c = s[1].map((a, j) => lerp(a, s[2][j], k)); }
  const sh = shake(t); c[0] += sh * (vnoise(t * 21) - .5); c[1] += sh * (vnoise(t * 23 + 9) - .5); if (Math.abs(c[1] - SURF) < .22) c[1] = SURF + (c[1] < SURF ? -.22 : .22);
  cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); cam.fov = 50; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
const hit = (t, a, k = 5) => t < a ? 0 : Math.exp(-(t - a) * k);
const hamT = [0, 1, 2, 3].map(i => A(8) + .28 + i * .42);
function shake(t) { let s = 0; for (let i = 0; i < 12; i++) s = Math.max(s, .14 * hit(t, eleT(i), 9)); for (const h of hamT) s = Math.max(s, .22 * hit(t, h, 9)); s = Math.max(s, .9 * hit(t, A(16), 4), .55 * hit(t, A(25), 3), .35 * hit(t, A(4) - .1, 2)); if (now(t, A(41), A(42))) s = Math.max(s, .14); return s; }
// ---------- beaver acting ----------
const bedLie = { x: -.72, y: F + .72, z: -.75, rx: -PI / 2 + .12, ry: PI / 2, s: 1.05 };
function act(t, off) { const br = Math.sin(t * 2.4) * .012, bl = ((t * .37 + .5) % 1) < .035 ? .1 : 1, w = Math.sin(t * 9); const o = { sq: br, eye: bl };
  const inR = q => ({ ...o, ...q, y: (q.y ?? F + .06) + off });
  const lie = q => ({ ...o, ...bedLie, ...q, y: bedLie.y + off + (q.dy || 0) });
  const dv = q => ({ ...o, dive: 1, ...q, y: (q.y || 0) + (q.sw === 0 ? 0 : Math.sin(t * 2.2) * .07) });
  if (t < A(2)) return inR({ x: .9, z: 1.0, ry: .15, aR: [.3, 2.5 + w * .25], aL: [.2, .5], mouth: .7, brow: 1, tail: w * .1 });
  if (t < A(3)) return inR({ x: .9, z: 1.0, ry: -.1, aR: [.1, .5], aL: [.1, .5], look: [Math.sin(t * 5), .5], mouth: .1 });
  if (t < A(4) - .1) return inR({ x: .2, z: 1.0, aR: [.6, .9], aL: [.6, .9], eye: 1.25, mouth: .5 });
  if (t < A(5)) { const k = t - A(4); return inR({ x: .2 + Math.sin(k * 3) * .3, y: F + .06 + Math.max(0, Math.sin(k * 4.4)) * .6, z: .9, rz: Math.sin(k * 5) * .35, aR: [0, 2.7 + w * .3], aL: [0, 2.7 - w * .3], eye: 1.35, mouth: 1.1 }); }
  if (t < A(6) - .7) return inR({ x: 0, z: 1.2, aR: [1.2, .5], aL: [1.2, .5], head: [.35, 0, 0], eye: 1.2, mouth: .5, look: [0, -1] });
  if (t < A(7)) return inR({ x: 0, z: 1.2, aR: [0, 2.2 + w * .1], aL: [0, 2.2 + w * .1], head: [-.45, 0, 0], eye: 1.25, mouth: .8, look: [0, 1] });
  if (t < A(8) - .05) return dv({ x: 2.2, y: .75, z: 4.6, ry: -.25, aR: [.5, 1.1 + ss((t - A(7)) * 4) * .3], aL: [.5, 1.1], head: [0, 0, Math.sin(t * 5) * .12], brow: 1.4, mouth: .15, s: 1.3 });
  if (t < A(9)) { let h = 0; for (const a of hamT) { const u = t - a; if (u > -.3 && u < .12) h = u < 0 ? (1 - Math.pow((u + .3) / .3, 3)) : 0; } if (t > hamT[3] + .1) h = 1; return dv({ x: -1.35, y: .95, z: 2.4, ry: -1.0, aR: [.95 + h * 1.5, .1], aL: [1.0 + h * 1.2, -.1], mallet: 1, ang: -.35, mouth: h > .5 ? .5 : 0, rx: .12 - h * .25, s: 1.15 }); }
  if (t < A(10) - .1) return dv({ x: -2.05, y: F + 3.12 + off, sw: 0, z: 1.2, ry: .5, aR: [1.6, .6 + w * .1], aL: [.2, .5], head: [-.2, 0, 0], mouth: .4, s: 1.15 });
  if (t < A(11)) return dv({ x: -2.05, y: F + 3.12 + off, sw: 0, z: 1.2, ry: .1, aR: [0, 2.5 + w * .15], aL: [0, 2.5 - w * .15], mouth: .8, brow: 1, s: 1.15, sq: .06 * Math.sin(t * 10) });
  if (t < A(12)) return inR({ x: .75, z: 1.0, aR: [.5, -.35], aL: [.5, -.35], mouth: .25, brow: .8, head: [0, Math.sin(t * 2) * .25, 0] });
  if (t < A(14)) return inR({ x: .75, z: .8, head: [-.25, Math.sin(t * 3) * .5, 0], look: [Math.sin(t * 3), 1], aR: [.8, .3], aL: [.8, .3], eye: 1.15, ang: .3 });
  if (t < A(16)) { const k = ss((t - A(14)) / 1.2); return inR({ x: .5 - k * .6, z: .75 - k * .7, aR: [1.4, .2], aL: [1.4, .2], eye: 1.2 + k * .2, ang: .45, mouth: .2 + k * .5, head: [0, .15, Math.sin(t * 40) * .03 * k] }); }
  if (t < A(17)) { const k = t - A(16); return inR({ x: -.2, y: F + .06 + eo(k / 1.2) * 1.0 + Math.sin(k * 5) * .08, z: .2, rz: Math.sin(k * 6) * .3, aR: [0, 2.5 + Math.sin(k * 20) * .4], aL: [0, 2.5 - Math.sin(k * 20) * .4], eye: 1.35, mouth: 1.1, legs: [Math.sin(k * 18) * .5, -Math.sin(k * 18) * .5] }); }
  if (t < A(19)) return dv({ x: -1.6, y: F + 3.55, z: 1.8, ry: .5, aR: [1.7, .7 + Math.sin(t * 6) * .4], aL: [.3, .4], mouth: .4, head: [-.25, .2, 0], s: 1.15 });
  if (t < A(20)) { const k = t - A(19) - 1.5, kn = k > 0 ? Math.max(0, Math.sin(k * 14)) : 0; return dv({ x: -.62, y: .04, z: 5.0, sw: 0, ry: .75, aR: [1.35 + kn * .35, -.3], aL: [.4, .6], mouth: .5, brow: 1, s: 1.05 }); }
  if (t < A(21)) return inR({ x: -.1, z: 1.0, aR: [1.2, .3], aL: [1.2, .3], ang: .45, eye: .75, head: [-.1, 0, 0] });
  if (t < A(23)) return inR({ x: -.1, z: 1.0, aR: [.3, 2.4 + w * .1], aL: [.5, -.4], mouth: .7, brow: 1, eye: t < A(22) ? .1 : bl });
  if (t < A(24) - .05) { const k = ss((t - A(23)) / 1.0); return dv({ x: lerp(5.4, 2.9, k), y: lerp(3.4, 2.0, k), z: 3.6, ry: -1.0 + k * .4, rz: .5 * (1 - k), aR: [1.2 + w * .5, .7], aL: [1.2 - w * .5, .7], legs: [w * .5, -w * .5], mouth: .5 }); }
  if (t < A(25)) return dv({ x: 2.75, y: 1.95, z: 3.4, ry: -2.5, aL: [1.5, .5], aR: [1.4, .1], sw: 0, mouth: .3 });
  if (t < A(26)) { const k = t - A(25); return { ...o, dive: 1, x: lerp(2.75, .2, eo(k / .8)), y: 1.95 + Math.sin(k * 5) * .3 + .4, z: lerp(3.4, .6, eo(k / .6)), ry: k * 5, rx: k * 6, aR: [0, 2.6], aL: [0, 2.6], eye: 1.35, mouth: 1.1 }; }
  if (t < A(27)) { return { ...o, x: 5.3, y: SURF + 1.1, z: 1.15, ry: -.3, aR: [0, 2.5 + w * .3], aL: [.3, .4], mouth: .7, brow: 1, vis: t > A(26) + 1.35 }; }
  if (t < A(28)) { const k = eio((t - A(27)) / (B(27) - A(27) + .1)), y = lerp(SURF + .2, F + .1, k), a = (y - F) / 1.5 * 3.72; return { ...o, x: 4.35 + Math.cos(a) * .52, z: -Math.sin(a) * .52, y: y + Math.abs(Math.sin(t * 13)) * .07, ry: a + PI, aR: [Math.sin(t * 13) * .8, .3], aL: [-Math.sin(t * 13) * .8, .3], legs: [Math.sin(t * 13) * .7, -Math.sin(t * 13) * .7], s: .8, mouth: .5 }; }
  if (t < A(29) - .12) return inR({ x: .9, z: 1.0, aR: [0, 2.4 + w * .15], aL: [0, 2.4 - w * .15], mouth: .7 });
  if (t < A(30) - .15) return lie({ eye: .1, mouth: .25 + .25 * Math.sin(t * 2.6), sq: .03 * Math.sin(t * 2.6) });
  if (t < A(31) - .05) return lie({ rx: -PI / 2 + ss((t - A(30)) / .5) * 1.25, x: lerp(-.72, -1.45, ss((t - A(30)) / .5)), dy: -.2 * ss((t - A(30)) / .5), eye: .55, aR: [0, .4 + 2 * ss((t - A(30) - .3) * 3)], aL: [0, .4 + 2 * ss((t - A(30) - .3) * 3)], mouth: .6 });
  if (t < A(34)) return { ...lie({ x: -1.45, dy: -.28, rx: -.22, eye: .55, ang: .4, mouth: .3 + .2 * Math.sin(t * 7) }), ry: lerp(PI / 2, .35, ss((t - A(31)) / .4)), z: -.35, rz: Math.sin(t * 3.4) * .14, head: [.1, 0, Math.sin(t * 3.4 + 1) * .3], aR: [2.4, -.35], aL: [.2, .3], legs: [-1.3, -1.3] };
  if (t < A(37)) return dv({ x: -2.9, y: 4.6 + ss((t - A(34)) / 1.8) * 1.0, z: .7, ry: .7, aR: [1.7, .3 + w * .1], aL: [1.0, .5], legs: [w * .25, -w * .25], mouth: .4, brow: 1, s: 1.2 });
  if (t < A(38) - .1) return { ...o, x: -2.4, y: SURF - .75 + Math.sin(t * 2) * .06, z: 1.1, ry: -.35, aR: [0, 2.5 + w * .15], aL: [0, 2.5 - w * .15], mouth: .8, brow: 1, s: 1.3 };
  if (t < A(40)) return { ...lie({ x: -1.0, dy: -.05, rx: -PI / 2 + .6, eye: t > A(39) ? 1.1 : bl, mouth: .55, brow: 1, look: [0, .6] }), aR: [2.7, .5], aL: [2.7, .5], ry: PI / 2 - .5 };
  if (t < A(41) + .0) return lie({ eye: .1, mouth: .2 + .2 * Math.sin(t * 2.6), ry: PI / 2 - .25 });
  if (t < A(42)) return lie({ rx: -.3, x: -1.45, dy: -.28, legs: [-1.3, -1.3], eye: 1.35, mouth: .5, ry: .5 });
  if (t < A(44)) return dv({ vis: false });
  if (t < A(45)) return inR({ x: .6, z: 1.0, aR: [0, 1.6 + w * .3], aL: [0, 1.6 - w * .3], legs: [w * .2, -w * .2], eye: 1.35, mouth: .9, rz: Math.sin(t * 12) * .08 });
  if (t < A(46)) { const k = seg(t, A(45) + .2, A(45) + 1.0); return dv({ x: lerp(-.4, -1.25, eo(k)), y: .1, z: 3.0, ry: -.9, aR: [1.45, -.1], aL: [1.45, -.1], mouth: .4, ang: -.25, s: 1.1 }); }
  if (t < A(48)) return dv({ vis: false });
  if (t < A(49)) return dv({ x: -1.0, y: .1, z: 3.0, ry: -.75, aR: [.5, .5], aL: [2.2, .1], head: [.1, 0, .2], brow: 1.2, s: 1.1 });
  if (t < A(50)) return dv({ x: -1.2, y: .1, z: 3.0, ry: -.9, aR: [1.45 + .3 * hit(t, A(49) + .5, 8), -.1], aL: [1.45, -.1], mouth: .5, s: 1.1 });
  if (t < A(51) - .15) return dv({ x: -1.0, y: .1, z: 3.0, ry: -.2, aR: [0, 2.5 + w * .15], aL: [0, 2.5 - w * .15], mouth: .8, brow: 1, s: 1.1, sq: .05 * Math.sin(t * 10) });
  if (t < A(52)) return inR({ x: .75, z: 1.0, aR: [0, 2.5 + w * .15], aL: [0, 2.5 - w * .15], mouth: .8, brow: 1 });
  if (t < A(53)) return { ...o, x: 5.35, y: SURF + 1.1, z: 1.2, ry: .35, aR: [.1, 2.5 + w * .3], aL: [.3, .4], mouth: .8, brow: 1 };
  if (t < A(54)) return { ...lie({ x: -1.0, dy: -.05, rx: -PI / 2 + .6, mouth: .45, brow: 1 }), aR: [2.7, .5], aL: [2.7, .5], ry: PI / 2 - .6 };
  if (t < A(55) - .1) { const k = seg(t, A(54) + .7, A(54) + 1.0); return { ...lie({ x: -1.0 - k * .35, dy: -.05 - k * .15, rx: -PI / 2 + .6 + k * .6, legs: [-1.2 * k, -1.2 * k], eye: 1 + k * .35, mouth: .3 + k * .5, look: [0, .5] }), ry: PI / 2 - .6, aR: [1.6, .2], aL: [1.6, .2], y: bedLie.y - .05 - k * .15 + Math.sin(t * 45) * .015 * k }; }
  if (t < A(56) - .1) return inR({ x: -.8, z: 1.35, ry: .25 + ss((t - A(55) - .45) / .3) * (PI - .5), aR: [1.3, .1], aL: [1.3, .1], eye: 1.35, mouth: .6 + .3 * Math.sin(t * 30), ang: .5, rz: Math.sin(t * 46) * .02, s: .95 });
  return inR({ x: .75, z: 1.1, aR: [.2, 2.4 + Math.sin(t * 8) * .35], aL: t > A(58) ? [.2, 2.4 - Math.sin(t * 8) * .35] : [.3, .5], mouth: .55 + .25 * Math.sin(t * 13), brow: 1, sq: .03 * Math.sin(t * 8) }); }
// ---------- one frame ----------
function world(t) {
  const n = isNight(t), off = roomOff(t), arch = useArch(t); E.U.t.value = t; E.U.n.value = n; fog.near = t; fog.far = n; camera(t); const above = cam.position.y > SURF;
  E.dome.position.copy(cam.position); E.isl.visible = above; hemi.intensity = lerp(1.9, 1.15, n); hemi.color.set(n > .5 ? '#7fa8e8' : '#d9fbff'); sun.intensity = lerp(3.4, .8, n); sun.color.set(n > .5 ? '#9fc4ff' : '#fff3d6'); const cy = above ? 8 : 2; sun.target.position.set(1, cy, 0); sun.position.set(9, cy + 19, 13); { const sf = now(t, A(55) - .1, A(56) - .1); P.light.intensity = sf ? 70 : lerp(3, 34, n); P.light.distance = sf ? 14 : 11; P.light.position.set(sf ? .2 : .7, F + (sf ? 2.6 : 2.5), sf ? 2.6 : 1.5); } P.lampM.color.set(n > .5 ? '#fff0c0' : '#ffe9b8');
  E.rays.forEach((m, i) => { m.visible = !above; m.rotation.y = Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z) * .6; }); E.plank.position.set(Math.sin(t * .2) * .6, (t * .05) % .5, 0);
  L.update(t); P.room.position.y = off; P.room.rotation.z = now(t, A(4), A(6)) ? Math.sin(t * 2.7) * .07 : now(t, A(6), A(7)) ? Math.sin(t * 7) * .025 : now(t, A(44), A(45)) ? Math.sin(t * 9) * .025 : now(t, A(8) - .05, A(9)) ? Math.sin(t * 1.4) * .03 : 0; P.room.rotation.x = now(t, A(4), A(6)) ? Math.sin(t * 2.1) * .05 : 0;
  // shell
  P.box.visible = !arch || t < A(17) + .6; P.arch.visible = arch; const bulge = t < A(12) ? 0 : t < A(14) ? .05 + .05 * Math.sin(t * 7) : t < A(16) ? .1 + .75 * ss((t - A(14)) / 1.5) : 0;
  for (const k in P.panels) { const m = P.panels[k]; m.material.uniforms.uB.value = bulge * (k === 'f' ? 1 : .6); m.visible = !(k === 'f' && t >= A(16)); m.material.uniforms.uA.value = 1; } P.box.position.y = arch ? ei((t - A(17)) / .6) * 9 : 0;
  P.crack.visible = now(t, A(15) - .45, A(16)); P.crack.geometry.setDrawRange(0, Math.floor(P.crackN * ss((t - A(15) + .45) / (A(16) - A(15) + .35)) / 6) * 6); P.crack.position.z = HD + .04 - bulge * .0;
  P.segs.forEach((g, i) => { const k = t - A(17) - .15 - i * .3; g.visible = k > 0; g.position.y = k < .4 ? 7 * (1 - ei(k / .4)) : 0; g.scale.y = 1; }); P.caps.forEach(c => { c.material.uniforms.uA.value = ss((t - A(17) - 1.4) / .4); });
  // slab fill
  const fl = t < A(9) ? 0 : ss((t - A(9) - .35) / (B(9) - A(9) - .3)) * .68; P.fill.visible = fl > .01; P.fill.scale.y = Math.max(.01, fl);
  P.flood.visible = flood(t) > .02; P.flood.scale.y = flood(t) + .04 * Math.sin(t * 8); P.flood.scale.x = arch ? .93 : 1;
  const inB = now(t, A(29) - .12, A(30) + .2) || now(t, A(40), A(41)) || now(t, A(38) - .1, A(40)) || now(t, A(53), A(55) - .1); P.blanket.visible = !inB; P.blanketUp.visible = inB; P.blanketUp.scale.y = 1 + .02 * Math.sin(t * 2.6); P.blanket.position.set(0, now(t, A(16), A(17)) ? flood(t) * .6 : 0, 0);
  // piles, ropes, zinc
  P.rust.userData.r.value = rust(t); P.piles.forEach((g, i) => { g.visible = pilesOn(t); let y = 0; if (t < A(9)) { y = 1.5; hamT.forEach((h, k) => { if (i === 1 || true) y -= .375 * eo((t - h - (i === 1 ? 0 : .06)) / .1); }); } g.position.y = y; });
  P.ropes.forEach((m, i) => { const { x, z, peg } = m.userData; const early = t < A(4) + .4, snap = t > A(3) + .75 + i * .06; peg.visible = t < A(8) - .05; if (now(t, A(8) - .05, A(9) + .9)) { m.visible = true; line(m, x * 2.5, 1.0 + P.piles[0].position.y, z * 1.7, x * 3, F - 1 + off, z * 2); } else if (early) { m.visible = true; if (!snap) line(m, x * 4, .3, z * 3, x * 3.2, F + off - .8, z * 2.2); else line(m, x * 4, .3, z * 3, x * (4.3 + Math.sin(t * 9 + i) * .3), 1.2 - (t - A(3) - .8) * .6, z * 3.2); } else m.visible = false; });
  P.zinc.forEach((g, i) => { const p = P.piles[i].position; g.visible = t > A(45) + 1.05 + (i === 1 ? 0 : .15); g.position.set(p.x, .55, p.z); g.rotation.y = p.x < 0 ? -.45 : .45; const k = clamp(zincK(t), .001, 1.3), b = g.userData.b; b.scale.set(k, .3 + .7 * k, k); b.position.z = .1 * (1 - k); b.rotation.z = Math.sin(k * 30) * .04 * (1 - k); }); BV.zb.visible = now(t, A(45), A(45) + 1.05);
  if (BV.zb.visible) { const k = eo(seg(t, A(45) + .25, A(45) + 1.05)); BV.zb.position.set(lerp(-1.1, -2.62, k), lerp(1.0, .55, k), lerp(3.5, 2.02, k)); BV.zb.rotation.y = -.45; }
  // door + tower
  const D = P.door; D.visible = now(t, A(20) - .02, DUR + 1); const dk = eio((t - A(26) - .05) / 1.25); D.position.set(lerp(1.55, 4.75, dk), lerp(F + .05, SURF + 1.1, dk) + off * (1 - dk), lerp(HD + .06, .46, dk) + Math.sin(dk * PI) * 2.5); D.rotation.y = dk * PI * 2; P.leaf.rotation.y = t < A(24) ? 0 : t < A(26) ? 1.9 * back((t - A(24) - .25) / .5, 1.2) * (t < A(25) ? .45 : 1) + (t > A(25) ? .25 * Math.sin(t * 20) * hit(t, A(25), 2) : 0) : 1.9 * (1 - ss((t - A(26)) / .3)); if (now(t, A(24), A(26))) P.leaf.rotation.y = -Math.abs(P.leaf.rotation.y) * -1;
  const tw = hasTower(t); P.tower.visible = P.corr.visible = tw; P.rings.forEach((g, i) => { const k = t - A(26) - .1 - i * .17; g.visible = k > 0; g.scale.setScalar(k > 0 ? Math.max(.01, back(k / .3)) : .01); }); P.hut.visible = t > A(26) + 1.05; P.hut.scale.setScalar(Math.max(.01, back((t - A(26) - 1.05) / .4))); P.corr.scale.setScalar(1);
  // pipes
  const pk = t < A(34) ? 0 : eio((t - A(34) - .2) / (B(34) - A(34) - .3)); P.pipes.forEach((p, i) => { p.G.visible = pk > 0; const k = Math.max(.01, clamp(pk * 1.12 - i * .12)); p.G.scale.y = k; p.top.scale.y = 1 / Math.max(.2, k); p.top.position.y = p.h - p.h / Math.max(.2, k) ; if (k > .99) { p.top.scale.y = 1; p.top.position.y = 0; }
    for (let j = 0; j < 14; j++) { const v = t > (i ? A(36) : A(35)) - .1 && t < A(50) || t > A(51) ? 1 : 0; const u = (j / 14 + t * .28) % 1, y = p.d > 0 ? lerp(SURF + 1, F + 2.4, u) : lerp(F + 2.4, SURF + 1, u); v ? put(P.dots[i], j, p.x, y, -.9, 1, p.d > 0 ? PI : 0) : hide(P.dots[i], j); } upd(P.dots[i]); });
  // elephants
  for (let i = 0; i < 12; i++) { const [x, l] = P.eleAt[i], T = eleT(i), k = t - T; if (t < A(6) - .8 || t > A(8) - .05) { hide(P.ele, i); continue; } const y0 = F + 3.05 + l * 1.28 + off, y = k < 0 ? y0 + 11 * (1 - Math.pow(clamp(1 + k / .5), 2)) + (k < -.5 ? 40 : 0) : y0, q = k > 0 ? .3 * hit(t, T, 7) * Math.cos(k * 22) : -.08; put(P.ele, i, x, y, (i % 3 - 1) * .25, 1.02, 0, (i % 2 ? PI : 0) - PI / 2 * .55 * (i % 2 ? -1 : 1), Math.sin(t * 3 + i) * .04, 1.02 * (1 - q)); } upd(P.ele);
  // arrows
  const T5 = now(t, A(5), A(6) - .7), Tp = now(t, A(12) + .3, A(16)), Ta = now(t, A(20), A(23)); P.arrM.color.set(T5 ? '#ffd93b' : Ta && t > A(21) ? '#4be38a' : '#ff5a4d');
  for (let i = 0; i < 24; i++) { const pu = .22 * (.5 + .5 * Math.sin(t * 7 + i * .4)); let ok = false; if (T5 && i < 5) { const k = back((t - A(5) - i * .06) / .3); put(P.arr, i, -2.4 + i * 1.2, F - 1.05 + off - .15 - pu, 1.2, Math.max(.01, 1.7 * k), PI); ok = 1; }
    if (Tp) { const k = Math.max(.01, back((t - A(12) - .3 - i * .05) / .3) * (1 + .5 * ss((t - A(14)) / 1.4))); if (i < 6) { put(P.arr, i, -2.5 + i, F + 3.12 + pu, .8, k); ok = 1; } else if (i < 9) { put(P.arr, i, -3.1 - pu, F + .6 + (i - 6) * .9, 1, k, 0, 0, PI / 2); ok = 1; } else if (i < 12) { put(P.arr, i, 3.1 + pu, F + .6 + (i - 9) * .9, 1, k, 0, 0, -PI / 2); ok = 1; } }
    if (Ta && i < 13) { const a = PI * (i + .5) / 13, [x, y] = P.ell(a, .15 + pu), nx = Math.cos(a) / AX, ny = Math.sin(a) / AY; put(P.arr, i, x, y, 1.2, Math.max(.01, back((t - A(20) - i * .025) / .3)), 0, 0, Math.atan2(ny, nx) - PI / 2); ok = 1; } if (!ok) hide(P.arr, i); } P.arrM.opacity = Ta && t > A(22) ? .45 : .95; upd(P.arr);
  // force flowing down the arch
  const ff = now(t, A(18), A(19)) || now(t, A(21), A(23)); for (let i = 0; i < 60; i++) { if (!ff) { hide(P.flow, i); continue; } const s = i % 2 ? 1 : -1, rb = i % 5, u = ((i / 60 * 6 + t * .75) % 1), a = PI / 2 + s * u * PI / 2, [x, y] = P.ell(a, .12); put(P.flow, i, x, y, -HD + rb * HD / 2, 1.05 - u * .3); } upd(P.flow);
  // haze
  const hz = t < A(30) - .15 || t > A(34) ? 0 : ss((t - A(30)) / 2.6), clr = 0; P.haze.material.opacity = .13 * hz; for (let i = 0; i < 26; i++) { if (hz < .02) { hide(P.haze, i); continue; } const a = hash(i) * 6.28 + t * .25; put(P.haze, i, Math.cos(a) * 1.9 * hash(i + 9), F + .7 + hash(i + 40) * 1.7 + Math.sin(t * .8 + i) * .15, Math.sin(a) * 1.4 * hash(i + 77), .45 + hash(i + 3) * .5); } upd(P.haze);
  bubbles(t, off); shards(t); grains(t, off); jets(t);
  // acrylic sample, sign, animals
  P.acr.visible = now(t, A(19), A(20)); const ak = back((t - A(19) - .05) / .4); P.acr.scale.setScalar(Math.max(.01, ak)); P.acr.position.set(.85, .92, 4.6); P.acr.rotation.y = -.55 + .02 * hit(t % .449, 0, 9);
  P.sign.visible = t > A(56) - .1; const sk = t - A(57) + .1; P.sign.position.set(0, F + 4.75 + (sk < 0 ? 8 : 5 * (1 - back(sk / .5, 1.1))), .4); P.sign.visible = sk > 0;
  animals(t); BV.pose(act(t, off));
  if (above) P.bub.visible = false;
}
function line(m, x0, y0, z0, x1, y1, z1) { const a = V.set(x1 - x0, y1 - y0, z1 - z0), l = a.length(); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.scale.y = l; m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.normalize()); }
function animals(t) { const s = L.shark, m = L.manta; s.visible = true; m.visible = true;
  // default: cruising far behind
  const a = t * .11 + 1; s.position.set(Math.cos(a) * 14, 5.4 + Math.sin(t * .3), -9 + Math.sin(a) * 5); s.rotation.set(0, Math.atan2(-Math.cos(a) * 5, -Math.sin(a) * 14), 0); s.scale.setScalar(1);
  const b = t * .13 + 4; m.position.set(Math.cos(b) * 11, 7.2, -7 + Math.sin(b) * 4); m.rotation.set(0, Math.atan2(-Math.cos(b) * 4, -Math.sin(b) * 11), 0); m.scale.setScalar(.9);
  if (now(t, A(38) - .1, A(40))) { const k = (t - A(38) + .1) / (A(40) - A(38)); m.position.set(lerp(-6, 5, k), F + 4.35 + Math.sin(k * 5) * .15, lerp(1.6, .2, k)); m.rotation.set(.12, .12, -.05); m.scale.setScalar(1.05); }
  if (now(t, A(54), A(55) - .1)) { const k = (t - A(54)) / (A(55) - A(54)); s.position.set(lerp(9.5, 2.35, eo(k)), F + 2.0 + Math.sin(t * 1.5) * .08, 3.3); s.rotation.set(0, PI + .12, 0); s.scale.setScalar(1.2); }
  if (now(t, A(55) - .1, A(56) - .1)) { const k = (t - A(55) + .1) / (A(56) - A(55)); s.position.set(.35 + Math.sin(t * 1.2) * .1, F + 1.45 + Math.sin(t * 2) * .05, lerp(7.4, 5.1, eo(k * 1.4))); s.rotation.set(0, PI / 2 + Math.sin(t * 1.6) * .06, 0); s.scale.setScalar(1.05); }
  if (t >= A(56) - .1) { const k = (t - A(56)) / (DUR - A(56)); s.position.set(lerp(-11, 13, k), F + 3.4, -5.4); s.rotation.set(0, 0, 0); s.scale.setScalar(1.15); } }
function bubbles(t, off) { P.bub.visible = true; let j = 0; const bb = BV.B.position; const N = 420; const up = now(t, A(4) - .15, A(6) - .6);
  for (let i = 0; i < 70; i++) { const u = (hash(i) + t * (.05 + .04 * hash(i + 5))) % 1; put(P.bub, j++, (hash(i + 11) - .5) * 22 + Math.sin(t * 2 + i) * .1, u * SURF, (hash(i + 23) - .5) * 16 - 2, .035 + .07 * hash(i + 31)); }
  const d = act(t, off); for (let i = 0; i < 16; i++) { const u = (t * .55 + i / 16) % 1; d.dive && d.vis !== false ? put(P.bub, j++, d.x + .3 + Math.sin(i * 9 + t * 3) * .14, (d.y || 0) + 1.9 + u * 3.2, d.z, (.04 + .06 * hash(i)) * (1 - u * .3)) : hide(P.bub, j++); }
  for (let i = 0; i < 180; i++) { if (up) { const b = off + F - 1 - ((hash(i) + t * 1.4) % 1) * 5; b > 0 && b < SURF - .1 ? put(P.bub, j++, (hash(i + 3) - .5) * 7, b, (hash(i + 8) - .5) * 5, .06 + .2 * hash(i + 4)) : hide(P.bub, j++); } else if (now(t, A(16), A(17)) || now(t, A(25), A(26))) { const T = t < A(17) ? A(16) : A(25), u = t - T - hash(i) * .8; u > 0 ? put(P.bub, j++, (hash(i + 3) - .5) * 5 + (T === A(25) ? 1 : 0), F + .6 + u * 3 + hash(i + 7), HD + .5 + (hash(i + 8) - .3) * 1.2, .05 + .13 * hash(i + 4)) : hide(P.bub, j++); } else if (now(t, A(8), A(9)) && i < 80) { let u = -1; for (const h of hamT) if (t > h) u = t - h; u >= 0 && u < .7 ? put(P.bub, j++, (i % 2 ? -2.5 : 2.5) + (hash(i) - .5) * (1 + u * 3), .1 + u * 2.2 * hash(i + 2), 1.7 + (hash(i + 6) - .5) * (1 + u * 3), .04 + .08 * hash(i + 4)) : hide(P.bub, j++); } else if (now(t, A(46), A(48)) && i < 26) { const u = (hash(i) + t * .6) % 1; put(P.bub, j++, -2.6 + (hash(i + 3) - .5) * .3, .3 + u * 1.6, 2.1 + (hash(i + 6) - .5) * .2, .012 + .02 * hash(i + 4)); } else hide(P.bub, j++); }
  while (j < N) hide(P.bub, j++); upd(P.bub); }
function shards(t) { const k = t - A(16); for (let i = 0; i < 90; i++) { if (k < 0 || k > 1.5) { hide(P.shard, i); continue; } const vx = (hash(i) - .5) * 5, vy = 1.5 + (hash(i + 5) - .3) * 3.5, vz = (i % 3 ? -1 : .7) * (1 + hash(i + 9) * 2.6), y = F + .4 + hash(i + 2) * 2.4 + vy * k - 4.5 * k * k; put(P.shard, i, (hash(i + 7) - .5) * 5.4 + vx * k * .6, Math.max(F + .1, y), HD + vz * k, .45 + hash(i + 3) * 1.0, k * 7 * hash(i), k * 6, k * 5 * hash(i + 1)); } upd(P.shard); }
function grains(t, off) { const on = now(t, A(9) + .1, B(9) + .25); for (let i = 0; i < 260; i++) { if (!on) { hide(P.grain, i); continue; } const u = (hash(i) + t * 1.5) % 1, s = [-1.9, 1.9][i % 2], y1 = F - .5 + off, y0 = 9.4; put(P.grain, i, s + (hash(i + 5) - .5) * .42, lerp(y0, y1, u), 2.62 + (hash(i + 9) - .5) * .4, .8 + hash(i + 4)); } upd(P.grain); }
function jets(t) { const a = now(t, A(16), A(17)), b = now(t, A(25), A(26)); for (let i = 0; i < 160; i++) { if (!a && !b) { hide(P.jet, i); continue; } const T = a ? A(16) : A(25), u = (hash(i) + (t - T) * 1.9) % 1, k = clamp((t - T) * 3), f = 1 - ss((t - T - .9) / .6); if (f < .02 || (t - T) * 1.9 < hash(i) * .8) { hide(P.jet, i); continue; } const x0 = a ? .5 : 1.55, y0 = a ? F + 1.75 : F + 1.1, sp = a ? 1.5 : .8; put(P.jet, i, x0 + (hash(i + 3) - .5) * sp * (1 + u * 2.4), y0 + (hash(i + 6) - .5) * (a ? 1.4 : 1.7) + u * .3 - u * u * 1.7, HD - u * 3.4, (.1 + .2 * hash(i + 8)) * (1 + u) * f); } upd(P.jet); }
// ---------- 2D layer: subtitles, chips, labels, icons ----------
const oc = document.getElementById('o'); oc.width = W; oc.height = H; const g = oc.getContext('2d');
const proj = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(cam); return [(v.x * .5 + .5) * 1080, (-v.y * .5 + .5) * 1920]; };
function txt(s, x, y, size, o = {}) { g.save(); g.translate(x, y); g.rotate(o.rot || 0); g.scale(o.k ?? 1, o.k ?? 1); g.font = `800 ${size}px Baloo`; if (o.max) { const w = g.measureText(s).width; if (w > o.max) g.font = `800 ${size * o.max / w}px Baloo`; } g.textAlign = o.al || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (o.st !== null) { g.lineWidth = o.lw || size * .24; g.strokeStyle = o.st || '#06283d'; g.strokeText(s, 0, 0); } g.fillStyle = o.c || '#fff'; g.fillText(s, 0, 0); g.restore(); }
function subs(t) { const p = PH.find((q, i) => t >= (i ? q.a - .04 : 0) && t < (i + 1 < PH.length ? Math.min(PH[i + 1].a - .04, q.b + .6) : DUR)) ; if (!p) return; g.font = '800 74px Baloo'; const parts = []; let key = false; for (const wd of p.s.split(' ')) { let w = wd; if (w[0] === '*') { key = true; w = w.slice(1); } const end = w.endsWith('*'); if (end) w = w.slice(0, -1); parts.push([w, key]); if (end) key = false; }
  const sp = g.measureText(' ').width, wd = parts.map(q => g.measureText(q[0]).width), tot = wd.reduce((a, b) => a + b + sp, -sp), nl = Math.ceil(tot / 860); const wOf = (a, b) => { let s = -sp; for (let i = a; i < b; i++) s += wd[i] + sp; return s; }; let best = null; const rec = (a, k, cuts, mx) => { if (k === 1) { const m = Math.max(mx, wOf(a, wd.length)); if (!best || m < best[0]) best = [m, [...cuts, wd.length]]; return; } for (let b = a + 1; b <= wd.length - k + 1; b++) rec(b, k - 1, [...cuts, b], Math.max(mx, wOf(a, b))); }; let n2 = nl; do { best = null; rec(0, n2++, [], 0); } while (best && best[0] > 930 && n2 < 5); const lines = []; let c0 = 0; for (const c of best[1]) { lines.push(Array.from({ length: c - c0 }, (_, i) => c0 + i)); c0 = c; }
  const pop = t < .3 ? 1 : .9 + .1 * back((t - p.a + .04) / .16, 2.5), y0 = 1345 - (lines.length - 1) * 42; lines.forEach((ln, li) => { const w = ln.reduce((a, i) => a + wd[i] + sp, -sp); let q = -w / 2; g.save(); g.translate(540, y0 + li * 84); g.scale(pop, pop); g.font = '800 74px Baloo'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; for (const i of ln) { g.lineWidth = 19; g.strokeStyle = '#06283d'; g.strokeText(parts[i][0], q, 0); q += wd[i] + sp; } q = -w / 2; for (const i of ln) { g.fillStyle = parts[i][1] ? '#ffd93b' : '#fff'; g.fillText(parts[i][0], q, 0); q += wd[i] + sp; } g.restore(); }); }
const CH = [[4, 'NGAMBANG!', 0], [10, 'BALAST', 1], [16, 'KACA PECAH!', 0], [22, 'STRUKTUR LENGKUNG', 1], [25, 'KEBANJIRAN!', 0], [28, 'MENARA AKSES', 1], [32, 'KEHABISAN UDARA SEGAR!', 0], [37, 'VENTILASI', 1], [43, 'TIANG KARATAN!', 0], [50, 'ANODA KORBAN', 1]];
function chip(t) { for (const [i, s, ok] of CH) { const a = A(i) + (ok ? .45 : .1), b = i + 1 < PH.length ? Math.max(A(i + 1), a + 1.5) - .05 : DUR; if (!now(t, a, b)) continue; const k = back((t - a) / .25, 2.2); g.save(); g.translate(540, 262); g.scale(k, k); g.rotate(ok ? 0 : -.03 + .02 * Math.sin(t * 30) * hit(t, a, 4)); g.font = '800 68px Baloo'; const w = Math.min(960, g.measureText(s).width + 170); g.fillStyle = ok ? '#0fa968' : '#e8344a'; g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.roundRect(-w / 2, -60, w, 120, 60); g.stroke(); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 13; g.lineCap = g.lineJoin = 'round'; g.beginPath(); const X = -w / 2 + 66; if (ok) { g.moveTo(X - 21, 1); g.lineTo(X - 5, 18); g.lineTo(X + 23, -18); } else { g.moveTo(X - 17, -17); g.lineTo(X + 17, 17); g.moveTo(X + 17, -17); g.lineTo(X - 17, 17); } g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(s, 40, 6, w - 150); g.restore(); } }
function dim(a, b, s, k, o = {}) { const [x0, y0] = a, [x1, y1] = b, X = lerp(x0, x1, k), Y = lerp(y0, y1, k); for (const [c, w] of [['#06283d', 18], ['#fff', 8]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(X, Y); const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * 20, ny = (x1 - x0) / l * 20; g.moveTo(x0 - nx, y0 - ny); g.lineTo(x0 + nx, y0 + ny); if (k > .95) { g.moveTo(x1 - nx, y1 - ny); g.lineTo(x1 + nx, y1 + ny); } g.stroke(); } if (k > .5) txt(s, (x0 + x1) / 2 + (o.dx || 0), (y0 + y1) / 2 + (o.dy || 0), o.size || 80, { c: '#ffd93b', k: back((k - .5) * 2) }); }
function overlay(t) { g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, 1080, 1920); const v = g.createRadialGradient(540, 900, 620, 540, 960, 1250); v.addColorStop(0, 'rgba(0,20,40,0)'); v.addColorStop(1, 'rgba(0,20,40,.42)'); g.fillStyle = v; g.fillRect(0, 0, 1080, 1920);
  if (t < A(2) - .1) { const k = 1 - ei((t - A(2) + .4) / .3); txt('KAMAR TIDUR', 540, 262, 118, { k }); txt('DI DASAR LAUT', 540, 382, 128, { k, c: '#ffd93b' }); }
  if (now(t, A(5) + .8, A(6) - .7)) txt('60 TON', 540, 300, 170, { c: '#ffd93b', k: back((t - A(5) - .8) / .3) });
  if (now(t, A(6) - .7, A(7))) { let c = 0; for (let i = 0; i < 12; i++) if (t > eleT(i)) c++; if (c) txt(c + ' GAJAH', 540, 300, 150, { c: '#ffd93b', k: 1 + .16 * hit(t, eleT(c - 1), 10) }); }
  if (now(t, A(12) + .15, A(13) + .1)) { const x = 1.6; dim(proj(x, SURF, 1), proj(x, F + 3.1, 1), '5 meter', eo((t - A(12) - .15) / .7), { dx: -190 }); }
  if (now(t, A(13) + .1, A(14))) { txt('5 TON', 540, 262, 150, { c: '#ff6b5e', k: back((t - A(13) - .1) / .3) }); txt('tiap 1 meter persegi', 540, 372, 66, { k: back((t - A(13) - .35) / .3) }); }
  if (now(t, A(19) + .7, A(20))) { const rr = P.acr.rotation.y, c = Math.cos(rr), s = Math.sin(rr), f = (x, z) => proj(P.acr.position.x + c * x + s * z, P.acr.position.y + 1.0, P.acr.position.z - s * x + c * z); dim(f(.0, -.13), f(.0, .13), '12 cm', eo((t - A(19) - .7) / .3), { dy: -95, size: 104 }); }
  if (now(t, A(29), A(30) - .15)) for (let i = 0; i < 3; i++) { const u = ((t - A(29)) * .6 + i / 3) % 1, [x, y] = proj(-2.2, F + 1.5, -.6); txt('Z', x + 40 + u * 150 + Math.sin(u * 7) * 20, y - 40 - u * 260, 60 + u * 60, { c: `rgba(255,255,255,${1 - u})`, st: null }); }
  if (now(t, A(32) - .1, A(34))) { const [x, y] = proj(BV.B.position.x, BV.B.position.y + 1.95, BV.B.position.z); for (let i = 0; i < 4; i++) { const a = t * 4 + i * PI / 2; star(x + Math.cos(a) * 130, y + Math.sin(a) * 34, 26, '#ffd93b'); } }
  if (now(t, A(35), A(37) - .05)) { const a = proj(-1.75, 8.75, -.9), b = proj(-.85, 6.0, -.9); txt('SEGAR', a[0] - 175, a[1], 74, { c: '#8fe0ff', k: back((t - A(35)) / .3) }); if (t > A(36)) txt('KOTOR', b[0] + 175, b[1], 74, { c: '#ffb08a', k: back((t - A(36)) / .3) }); }
  if (now(t, A(41), A(42))) txt('KREEEK...', 640, 420, 130, { c: '#fff', rot: -.09 + Math.sin(t * 40) * .02, k: back((t - A(41)) / .2) });
  if (now(t, A(42), A(43) + .3)) txt('HARI KE-' + Math.max(1, Math.round(1 + Math.pow(clamp((t - A(42)) / (A(43) - A(42) + .1)), 2) * 364)), 540, 262, 104, { c: '#ffd93b' });
  if (now(t, A(46) + .1, A(48))) { const z = proj(-2.68, .55, 2.05), b = proj(-2.45, 1.0, 1.9); txt('SENG', z[0] - 235, z[1], 82, { c: '#dfeaf2', k: back((t - A(46) - .1) / .3) }); if (t > A(47)) txt('BAJA AMAN', b[0] + 290, b[1] + 130, 74, { c: '#7df0b0', k: back((t - A(47)) / .3) }); }
  if (now(t, A(52) + .5, A(53))) { txt('BENERAN ADA!', 540, 262, 110, { k: back((t - A(52) - .5) / .3) }); if (t > B(52) - 1.0) txt('di Maladewa', 540, 372, 92, { c: '#ffd93b', k: back((t - B(52) + 1.0) / .3) }); }
  if (now(t, A(55), A(56) - .1)) txt('BERANI?', 540, 300, 170, { c: '#ffd93b', k: back((t - A(55)) / .25) + .03 * Math.sin(t * 9) });
  if (t > A(58)) ['like', 'komen', 'share', 'subscribe'].forEach((s, i) => { const d = B(58) - A(58), T = A(58) + d * [.27, .40, .55, .72][i], k = back((t - T) / .28, 2.4); if (t > T) icon(i, 180 + i * 240, 225, k, s); });
  chip(t); subs(t); const fl = Math.max(.8 * hit(t, A(16), 9), .5 * hit(t, A(4) + 1.22, 6)); if (fl > .02) { g.fillStyle = `rgba(255,255,255,${fl})`; g.fillRect(0, 0, 1080, 1920); } }
function star(x, y, s, c) { g.fillStyle = c; g.strokeStyle = '#06283d'; g.lineWidth = 7; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, q = i % 2 ? s * .45 : s; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.stroke(); g.fill(); }
function icon(i, x, y, k, s) { g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = ['#ff4d6d', '#2f8cff', '#12b886', '#ff9f1c'][i]; g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 88, 0, 7); g.fill(); g.stroke(); g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = g.lineCap = 'round'; g.beginPath();
  if (i === 0) { g.roundRect(-46, -8, 22, 52, 6); g.fill(); g.beginPath(); g.moveTo(-16, -6); g.lineTo(4, -48); g.quadraticCurveTo(22, -48, 18, -26); g.lineTo(13, -10); g.lineTo(38, -10); g.quadraticCurveTo(52, -8, 48, 8); g.lineTo(38, 38); g.quadraticCurveTo(34, 44, 26, 44); g.lineTo(-16, 44); g.closePath(); g.fill(); }
  if (i === 1) { g.roundRect(-48, -42, 96, 68, 22); g.fill(); g.beginPath(); g.moveTo(-22, 20); g.lineTo(-28, 50); g.lineTo(6, 22); g.fill(); g.fillStyle = '#2f8cff'; for (const q of [-24, 0, 24]) { g.beginPath(); g.arc(q, -8, 7, 0, 7); g.fill(); } }
  if (i === 2) { g.moveTo(8, -46); g.lineTo(52, -6); g.lineTo(8, 34); g.lineTo(8, 12); g.quadraticCurveTo(-30, 10, -48, 40); g.quadraticCurveTo(-44, -20, 8, -24); g.closePath(); g.fill(); }
  if (i === 3) { g.rotate(Math.sin(k * 20) * .1); g.moveTo(-40, 26); g.quadraticCurveTo(-28, 12, -28, -10); g.quadraticCurveTo(-26, -40, 0, -42); g.quadraticCurveTo(26, -40, 28, -10); g.quadraticCurveTo(28, 12, 40, 26); g.closePath(); g.fill(); g.beginPath(); g.arc(0, 36, 12, 0, 7); g.fill(); g.beginPath(); g.arc(0, -46, 8, 0, 7); g.fill(); }
  g.restore(); txt(s, x, y + 132, 52, { k }); }
const qs = new URLSearchParams(location.search), T0 = +(qs.get('t0') || 0), T1 = +(qs.get('t1') || DUR); window.DUR = T1 - T0; window.render = t => { t += T0; t = Math.min(t, DUR - .001); world(t); r.render(scene, cam); overlay(t); };
await Promise.all([document.fonts.load('800 74px Baloo', 'Aa'), document.fonts.load('700 74px Baloo', 'Aa')]); P.drawSign(); window.render(0); window.READY = true;
