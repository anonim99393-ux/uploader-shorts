import { THREE, beaver } from './kit.js';
import { env } from './moon.js';
import { house, F, R, RY, R2 } from './house.js';
import { hud } from './hud.js';
import { DUR, P as PH } from './data.js';
import { clamp, lerp, seg, ss, eio, eo, ei, back, hash, vnoise } from '/core/lib.js';
const W = innerWidth, H = innerHeight, PI = Math.PI, A = i => PH[i].a, B = i => PH[i].b, now = (t, a, b) => t >= a && t < b, hit = (t, a, k = 5) => t < a ? 0 : Math.exp(-(t - a) * k);
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('g'), antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W / H, .1, 900);
const hemi = new THREE.HemisphereLight('#a9bdf2', '#8a7f78', 1), sun = new THREE.DirectionalLight('#fff4e0', 3.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -11, near: 1, far: 90 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .035; scene.add(hemi, sun, sun.target);
const E = env(scene), P = house(scene), BV = beaver(scene), SC = { body: '#f3f6f9', limb: '#cfd7df', belly: '#e3e9ee', foot: '#aeb8c2' }, SU = [beaver(scene, SC), beaver(scene, SC)];
SU.forEach(s => { const v = new THREE.Mesh(new THREE.SphereGeometry(.655, 28, 20), new THREE.MeshStandardMaterial({ color: '#ffc23d', metalness: .15, roughness: .12, emissive: '#7a4a08' })); v.position.set(0, .16, .02); v.castShadow = true; s.head.add(v); s.visor = v; const b = new THREE.Mesh(new THREE.BoxGeometry(.62, .8, .3), new THREE.MeshStandardMaterial({ color: '#dfe5ea' })); b.position.set(0, .8, -.5); b.castShadow = true; s.body.add(b); });
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), Eu = new THREE.Euler();
const put = (m, i, x, y, z, s, rx = 0, ry = 0, rz = 0, sy = s, sz = s) => m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(Eu.set(rx, ry, rz)), S.set(s, sy, sz))), hide = (m, i) => put(m, i, 0, -900, 0, .0001), upd = m => m.instanceMatrix.needsUpdate = true;
const CH = [[4, 'MELEDAK!', 0], [15, 'MODUL TIUP', 1], [21, 'BOLONG!', 0], [25, 'REGOLIT', 1], [29, 'UDARA ABIS!', 0], [35, 'AIRLOCK', 1], [43, 'PUNCAK CAHAYA ABADI', 1], [51, 'KARET PINTU RUSAK!', 0], [56, 'SUITPORT', 1]];
const h2 = hud(PH, DUR, cam, CH), { g, txt, subs, chip, dim, star, icon, proj, begin } = h2;
// ---------- timing ----------
const BOOM = A(4) + .06, POP = A(12) + .1, HITB = A(20) + .04, PEAK = A(40) - .02, OUT = A(28) - .05, GRAV = .81;
const mets = [.1, .42, .75, 1.1, 1.45, 1.85].map((d, i) => [A(23) + d, [-2.6 + i * 1.05, 3.9 - Math.abs(i - 2.5) * .28, 1.0 - (i % 2) * .8]]);
const infl = t => t < POP ? .05 : 1 - Math.exp(-(t - POP) * 3.4) * Math.cos((t - POP) * 7) * .95 + (now(t, A(13), A(15)) ? .035 * Math.sin(t * 9) : 0);
const moundK = t => t < A(22) + .25 ? 0 : ss((t - A(22) - .25) / (B(22) - A(22) - .4));
const night = t => t < A(36) || t >= PEAK ? 0 : ss((t - A(36) - .2) / 1.0);
const SH = [
  [0, [3.9, 3.0, 14.4, .1, 1.75, 0], [2.2, 2.6, 12.8, .1, 1.8, 0]],
  [A(2), [-2.8, 2.7, 11.4, .1, 1.85, 0], [-2.0, 2.5, 10.2, .1, 1.9, 0]],
  [A(4), [2.2, 3.0, 15.5, 0, 2.3, 0], [3.4, 4.4, 18.6, 0, 3.0, 0]],
  [A(6), [3.0, 2.5, 9.6, 0, 1.25, 0], [1.8, 2.3, 9.0, 0, 1.45, 0]],
  [A(8), [2.2, 2.4, 11.2, 0, 1.9, 0], [1.4, 2.2, 10.6, 0, 1.9, 0]],
  [A(9), [1.8, 3.4, 22.5, 0, 2.2, 0], [.6, 3.2, 21.0, 0, 2.2, 0]],
  [A(10), [-2.6, 3.4, 14.6, 0, 1.3, 0], [1.2, 3.1, 14.6, 0, 1.6, 0]],
  [A(13), [2.8, 3.1, 15.0, 0, 2.0, 0], [1.4, 2.8, 13.8, 0, 1.9, 0]],
  [A(16), [1.4, 2.5, 11.8, 0, 1.75, 0], [.9, 2.4, 10.8, 0, 1.75, 0]],
  [A(18), [-3.0, 1.5, 15.0, .2, 3.4, 0], [-2.2, 1.5, 14.0, .2, 2.9, 0]],
  [A(20), [1.7, 2.7, 9.2, -.4, 1.6, -.2], [1.0, 2.6, 8.0, -.5, 1.55, -.3]],
  [A(22), [-5.0, 4.2, 16.0, 0, 2.1, 0], [2.4, 3.8, 15.6, 0, 2.1, 0]],
  [A(23), [3.0, 4.4, 17.0, 0, 2.5, 0], [1.6, 4.0, 15.8, 0, 2.4, 0]],
  [A(26), [3.6, 2.8, 13.6, 1.5, 1.7, 0], [9.6, 2.8, 11.4, 3.9, 1.5, 0]],
  [A(28) - .1, [9.6, 2.9, 12.4, 5.0, 1.7, 0], [11.0, 3.4, 14.6, 6.6, 2.1, 1]],
  [A(30), [8.4, 2.9, 10.6, 4.9, 1.45, 0], [7.6, 2.7, 9.6, 5.0, 1.4, 0]],
  [A(34), [9.6, 2.9, 12.0, 6.5, 1.55, .3], [9.8, 2.8, 11.4, 7.0, 1.7, .4]],
  [A(36), [-4.8, 4.0, 17.6, -1.2, 2.2, 0], [-3.4, 3.7, 16.4, -1.2, 2.2, 0]],
  [A(38), [-9.8, 2.5, 9.0, -5.9, 1.0, 1], [-9.0, 2.3, 8.4, -5.9, 1.0, 1]],
  [A(39), [1.5, 2.5, 9.4, -.6, 1.6, -.3], [.8, 2.4, 8.4, -.7, 1.55, -.3]],
  [PEAK, [-20, 5.0, 34, -17, .2, 0], [-8, 7.0, 33, -8, 2.0, 0]],
  [A(42), [1.4, 5.6, 25.5, .8, 2.2, 0], [-1.0, 5.2, 23.5, .8, 2.2, 0]],
  [A(44), [1.6, 2.6, 10.6, 0, 1.95, 0], [1.0, 2.5, 9.8, 0, 2.0, 0]],
  [A(46), [10.8, 2.9, 10.8, 5.6, 1.4, 0], [10.2, 2.7, 10.0, 5.6, 1.4, 0]],
  [A(48), [11.2, 2.1, 9.2, 7.4, 1.15, 1.2], [10.4, 1.7, 7.8, 7.5, 1.05, 1.4]],
  [A(50), [.9, 400.4, 9.0, 0, 400.2, 0], [-.5, 400.8, 7.2, 0, 400.1, 0]],
  [A(51), [2.0, 401.2, 12.6, 0, 399.5, 0], [.8, 400.6, 10.8, 0, 399.6, 0]],
  [A(52), [12.6, 3.0, 9.4, 6.5, 1.4, 0], [11.4, 2.7, 8.6, 6.6, 1.4, 0]],
  [A(54), [9.4, 2.4, 9.4, 6.4, 1.4, .4], [9.2, 2.3, 8.6, 6.6, 1.4, .6]],
  [A(56), [12.4, 2.9, 11.6, 7.4, 1.4, .6], [11.8, 2.8, 11.2, 8.0, 1.5, 1]],
  [A(57), [9.5, 5.6, 21.5, 1.4, 2.4, 0], [3.0, 5.2, 24.0, 1.2, 2.5, 0]],
  [A(58), [-1.4, 4.2, 21.5, -4.2, 1.9, -3], [-3.2, 4.6, 22.0, -4.5, 2.0, -3]],
  [A(59), [2.6, 6.0, 10.6, .25, 6.0, 0], [1.7, 5.9, 9.8, .25, 6.05, 0]],
  [A(62) - .05, [.8, 5.7, 6.4, 0, 5.35, 0], [.4, 5.6, 5.6, 0, 5.4, 0]],
  [A(63) - .1, [2.0, 3.5, 17.6, 0, 3.3, 0], [0, 3.4, 16.2, 0, 3.45, 0]]];
window.SHOTS = SH.map(s => s[0]);
function shake(t) { let s = Math.max(1.3 * hit(t, BOOM, 3), .5 * hit(t, HITB, 5), .6 * hit(t, OUT, 3), .35 * hit(t, POP, 4)); for (const [T] of mets) s = Math.max(s, .13 * hit(t, T, 8)); for (const d of [.42, .95]) s = Math.max(s, .3 * hit(t, A(8) + d, 7)); if (now(t, A(47), A(48))) s = Math.max(s, .05); return s; }
function camera(t) { let i = SH.length - 1; while (SH[i][0] > t) i--; const s = SH[i], e = i + 1 < SH.length ? SH[i + 1][0] : DUR, u = (t - s[0]) / (e - s[0]), k = u * .55 + ss(u) * .45, c = SH[i][0] === PEAK ? [hx(t) + 3.0, hy(hx(t)) + 7.5, 37 - k * 3, hx(t) + 4.6, hy(hx(t)) + .6, 0] : s[1].map((a, j) => lerp(a, s[2][j], k)), sh = shake(t); c[0] += sh * (vnoise(t * 21) - .5); c[1] += sh * (vnoise(t * 23 + 9) - .5); cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return i; }
// habitat while it is hauled up the slope
const hx = t => t < PEAK || t >= A(42) ? 0 : lerp(-31, -13.5, (t - PEAK) / (A(42) - PEAK)), hy = x => x === 0 ? 0 : (E.peak(x - 3, 0) + E.peak(x + 5, 0)) / 2 + .25, slope = x => x === 0 ? 0 : Math.atan2(E.peak(x + 5, 0) - E.peak(x - 3, 0), 8);
const hop = (t, f, h) => Math.abs(Math.sin(t * f)) * h;
const inR = q => ({ ...q, y: (q.y ?? 0) + F + .05 });
const lie = q => ({ x: -.72, y: F + .72 + (q.dy || 0), z: -.75, rx: -PI / 2 + .12, ry: PI / 2, s: 1.05, ...q });
const TY = t => .75 + (t < A(8) + .42 ? 1.1 * ss((t - A(6) - .2) / 1.2) + .1 * Math.sin(t * 6) : (t < A(8) + .95 ? 1.0 - .75 * eo((t - A(8) - .42) / .25) : .25 - .55 * eo((t - A(8) - .95) / .2)));
function act(t) { const w = Math.sin(t * 9), o = { sq: Math.sin(t * 2.4) * .012, eye: ((t * .37 + .5) % 1) < .035 ? .1 : 1 }, dv = q => ({ ...o, dive: 1, ...q }), I = q => ({ ...o, ...inR(q) }), L = q => ({ ...o, ...lie(q) });
  if (t < A(2)) return I({ x: .9, z: 1.0, ry: .12, aR: [.3, 2.5 + w * .25], aL: [.2, .5], mouth: .7, brow: 1 });
  if (t < BOOM) { const k = ss((t - A(3)) / 1.6); return I({ x: .7, z: 1.0, dive: 1, ry: -.1, aR: [1.4, -.2], aL: [1.4, -.2], eye: 1 + .4 * k, mouth: .1 + .6 * k, look: [Math.sin(t * 6), .6], rz: Math.sin(t * 40) * .02 * k }); }
  if (t < A(6)) { const k = t - BOOM; return dv({ x: .7 + k * 1.0, y: F + 1.2 + 3.2 * k - .42 * k * k, z: 1 + k * 2.1, rx: k * 1.6, rz: k * 1.1, ry: .3, aR: [0, 2.4 + w * .4], aL: [0, 2.4 - w * .4], legs: [w * .5, -w * .5], eye: 1.35, mouth: 1.1 }); }
  if (t < A(8)) return dv({ x: Math.sin(t * 3) * .08, y: TY(t) + .1, z: 0, ry: .25, aR: [0, 1.6 + w * .35], aL: [0, 1.6 - w * .35], rz: Math.sin(t * 7) * .10, eye: 1.3, mouth: .8, s: 1.05 });
  if (t < A(9)) return dv({ x: -1.75, y: .05 + hop(t, 5, .15), z: .5, ry: .7, aR: [.2, 2.3 + w * .15], aL: [.2, 2.3 - w * .15], head: [-.35, 0, 0], eye: 1.25, mouth: .8 });
  if (t < A(10)) return dv({ x: 0, y: .05, z: 5.4, ry: 0, aR: [.5, 1.2 + ss((t - A(9)) * 4) * .3], aL: [.5, 1.2], head: [0, 0, Math.sin(t * 5) * .14], brow: 1.4, mouth: .15, s: 1.5 });
  if (t < POP) return dv({ x: -1.7, y: .05, z: 4.3, ry: .9, aR: [1.2 + .5 * Math.sin(t * 8), .3], aL: [1.2 + .5 * Math.sin(t * 8), .3], sq: .06 * Math.sin(t * 8), mouth: .3, s: 1.1 });
  if (t < A(13)) { const p = Math.sin(t * 16); return dv({ x: -1.7, y: .05, z: 4.3, ry: .9, aR: [1.2 + .5 * p, .1], aL: [1.2 + .5 * p, .1], sq: .08 + .08 * p, ang: -.3, mouth: .4, s: 1.1 }); }
  if (t < A(16)) return I({ x: .8, z: 1.0, y: t > A(15) ? hop(t, 4.5, .35) : 0, aR: [.3, 2.4 + w * .12], aL: t > A(15) ? [.3, 2.4 - w * .12] : [.5, -.4], mouth: .7, brow: 1 });
  if (t < A(18)) return L({ rx: -PI / 2 + .6, x: .15, dy: -.05, aR: [2.7, .5], aL: [2.7, .5], ry: PI / 2 - .5, mouth: .4, brow: 1 });
  if (t < HITB) return L({ rx: -PI / 2 + .6, x: .15, dy: -.05, eye: 1.2, look: [0, 1], ry: PI / 2 - .5, aR: [2.2, .5], aL: [2.2, .5], mouth: .3 });
  if (t < A(22)) { const k = t - HITB; return I({ x: -.6 + eo(k / .6) * 1.7, y: .7 + 2.0 * k - 1.35 * k * k > 0 ? .7 + 2.0 * k - 1.35 * k * k : 0, z: .6, rz: Math.sin(k * 5) * .3 * Math.exp(-k), ry: -.4, aR: [0, 2.6 + w * .2], aL: [0, 2.6 - w * .2], eye: 1.4, mouth: 1.1, dive: 1 }); }
  if (t < A(23)) { const p = Math.sin(t * 7); return dv({ x: 3.5 - (t - A(22)) * .12, y: .05 + hop(t, 3.5, .2), z: 3.4, ry: -2.4 + p * .5, aR: [1.4 + p * .8, .2], aL: [1.2 + p * .8, -.1], mouth: .4, s: 1.15 }); }
  if (t < A(25)) return I({ x: .8, z: 1.0, head: [-.3, Math.sin(t * 3) * .4, 0], aR: [2.2, .2], aL: [2.2, .2], eye: 1.15, mouth: .3, look: [0, 1] });
  if (t < A(26)) return I({ x: .8, z: 1.0, y: hop(t, 4.5, .3), aR: [0, 2.5 + w * .15], aL: [0, 2.5 - w * .15], mouth: .8, brow: 1 });
  if (t < A(27)) { const k = ss((t - A(26)) / 1.5); return I({ x: lerp(.8, 3.2, k), z: lerp(1.2, .1, k), y: hop(t, 6, .2), ry: PI / 2 - .2, aR: [w * .6, .2], aL: [-w * .6, .2], mouth: .5, s: .95 }); }
  if (t < OUT) return I({ x: 3.25, z: .1, ry: PI / 2, aR: [1.5, .1], aL: [1.5, .1], s: .95 });
  if (t < A(30)) { const k = t - OUT; return dv({ x: 3.4 + k * 3.0, y: F + .3 + 2.0 * k - .55 * k * k, z: .1 + k * 1.1, rx: k * 2.4, ry: 1.2, rz: k * 1.5, aR: [0, 2.6 + w * .3], aL: [0, 2.6 - w * .3], eye: 1.4, mouth: 1.1, s: .95 }); }
  if (t < A(31)) return dv({ x: 5.4, y: 0.02 + hop(t, 5, .15), z: 2.6, ry: .2, aR: [0, 2.3 + w * .15], aL: [.4, .5], mouth: .6, brow: 1, s: 1.0 });
  if (t < A(34)) { const k = ss((t - A(31) + .1) / .9); return dv({ x: lerp(3.0, 5.3, k), y: F + .02 + hop(t, 6, .12) * (1 - k), z: 0, ry: lerp(PI / 2, .35, ss((k - .8) * 5)), aR: t > A(33) ? [.3, 1.0] : [w * .5 * (1 - k), .2], aL: [.2, .3], look: [Math.sin(t * 4), 0], mouth: .15, s: .9 }); }
  if (t < A(35)) { const k = ss((t - A(34) - .7) / 1.0); return dv({ x: lerp(5.3, 7.7, k), y: lerp(F, .05, k) + Math.sin(k * PI) * .5, z: .1, ry: PI / 2 - .3, aR: [w * .5, .2], aL: [-w * .5, .2], mouth: .5, s: .9 }); }
  if (t < A(36)) return dv({ x: 7.9, y: .05 + hop(t, 4, .6), z: .4, ry: .5, aR: [0, 2.5 + w * .15], aL: [0, 2.5 - w * .15], mouth: .8, brow: 1, s: .95 });
  if (t < A(38)) return I({ x: .8, z: 1.0, head: [-.2, -.3, 0], look: [-.6, 1], aR: [.3, .4], aL: [.3, .4], mouth: .2, brow: 1.4 });
  if (t < A(39)) return dv({ x: -4.0, y: .05, z: 3.6, ry: -.9, aR: [1.4, .4], aL: [.3, 1.2], head: [0, 0, .2 * Math.sin(t * 5)], brow: 1.5, mouth: .3 });
  if (t < PEAK) return { ...I({ x: -.2, z: .5, ry: .1 }), x: -.2 + Math.sin(t * 50) * .02, aR: [1.3, -.55], aL: [1.3, -.55], eye: .8, ang: .5, mouth: .35 + .2 * Math.sin(t * 40), sq: .05 };
  if (t < A(42)) { const x = hx(t) + 10.5, l = hop(t, 5, .5); return dv({ x, y: E.peak(x, 0) + .1 + l, z: 0, ry: PI / 2, rx: .3, aR: [1.9 + .3 * w, .1], aL: [1.9 - .3 * w, .1], legs: [w * .6, -w * .6], ang: -.3, mouth: .4, s: 1.9 }); }
  if (t < A(44)) return dv({ x: -2.9, y: .05 + (t > A(43) ? hop(t, 3.4, .9) : 0), z: 5.4, ry: t > A(43) ? .1 : .5 + (t - A(42)) * 1.2, aR: [.2, 2.4 + w * .15], aL: t > A(43) ? [.2, 2.4 - w * .15] : [.3, .4], mouth: .7, brow: 1, s: 1.3 });
  if (t < A(46)) { const T = A(45) + .05, k = t - T, D = 2.1, y = k > 0 ? 1.62 * 4 * (k / D) * (1 - k / D) : 0; return I({ x: .8, z: .9, y: Math.max(0, y), sq: k > -.25 && k < 0 ? .16 : k > D && k < D + .2 ? .12 : 0, ry: k > 0 ? Math.sin(k * 1.5) * .4 : 0, aR: [.2, 2.5 + w * .2], aL: [.2, 2.5 - w * .2], legs: k > 0 && k < D ? [.5, -.4] : [0, 0], mouth: .9, brow: 1, eye: k > .85 && k < 1.3 ? .1 : 1 }); }
  if (t < A(47)) { const k = ss((t - A(46)) / 1.3); return dv({ x: lerp(9.6, 5.5, k), y: lerp(.05, F, k) + hop(t, 6, .22) * (1 - k * .8), z: lerp(1.6, 0, k), ry: -PI / 2 + .3, aR: [w * .6, .2], aL: [-w * .6, .2], mouth: .3, s: .92 }); }
  if (t < A(48)) return dv({ x: 5.55 + Math.sin(t * 30) * .02, y: F, z: -.2, ry: PI / 2 - .25, rx: .25, aR: [1.6, .1], aL: [1.6, .1], legs: [-.4, .3], ang: -.5, eye: .7, mouth: .5, s: .92 });
  if (t < A(50)) { const k = t - A(48); return dv({ x: 7.6, y: .05 + hop(t, 7, .06), z: 1.6, ry: .75, aR: [.9 + .5 * Math.sin(t * 13), -.3], aL: [.6 + .5 * Math.sin(t * 13 + 2), -.3], head: [.3, 0, .1 * Math.sin(t * 6)], look: [0, -1], brow: 1.3, mouth: .3, s: 1.0 }); }
  if (t < A(52)) return { vis: false };
  if (t < A(54)) return dv({ x: 7.0, y: .05, z: 3.9, ry: 1.5, aL: [.2, .5], aR: [1.0, 1.5 + w * .12], mouth: .6, brow: 1, s: .95 });
  if (t < A(54) + .95) { const k = ss((t - A(54)) / .85); return { ...o, x: lerp(4.7, 6.25, k), y: F + hop(t, 7, .1), z: lerp(.1, .88, k), ry: PI / 2, aR: [1.4 * k, .2], aL: [1.4 * k, .2], mouth: .5, s: .88 * (1 - .25 * ss((k - .75) * 4)) }; }
  if (t < A(57)) return { vis: false };
  if (t < A(58)) return dv({ x: 2.4, y: .05 + hop(t, 3.4, .8), z: 5.6, ry: .1, aR: [0, 2.5 + w * .15], aL: [0, 2.5 - w * .15], mouth: .8, brow: 1, s: 1.3 });
  if (t < A(59)) return dv({ x: -3.0, y: .05, z: 5.0, ry: -.5, head: [-.3, 0, 0], aR: [.2, .4], aL: [.2, 2.3 + w * .2], mouth: .6, brow: 1, s: 1.3 });
  if (t < A(62) - .05) return dv({ x: 0, y: F + 4.0, z: .5, ry: .25, legs: [-1.4, -1.4], aR: [.9, -.2], aL: [.9, -.2], head: [-.12, .15, .12], look: [.5, .8], brow: 1.4, mouth: t > A(60) ? .35 + .15 * Math.sin(t * 6) : .1, s: 1.15 });
  if (t < A(63) - .1) return dv({ x: 0, y: F + 4.0, z: .5, ry: .05, legs: [-1.4, -1.4], aR: [1.2, -.4], aL: [1.2, -.4], head: [.05, 0, Math.sin(t * 2) * .1], brow: 1.6, eye: 1.25, mouth: .12, s: 1.15 });
  return I({ x: .75, z: 1.1, aR: [.2, 2.4 + Math.sin(t * 8) * .35], aL: t > A(65) ? [.2, 2.4 - Math.sin(t * 8) * .35] : [.3, .5], mouth: .55 + .25 * Math.sin(t * 13), brow: 1, sq: .03 * Math.sin(t * 8) }); }
// ---------- one frame ----------
const sv = new THREE.Vector3();
function world(t) {
  const si = camera(t), pk = t >= PEAK, macro = now(t, A(50), A(52)), n = night(t), x0 = hx(t);
  // sun
  let az = .68, el = .62; if (pk) { el = .2; az = .62; if (now(t, A(42), A(44))) az = .62 + eio((t - A(42)) / (A(44) - A(42) - .5)) * PI * 2; if (now(t, A(59), A(63) - .1)) az = .9; } if (macro) { el = .7; az = .5; }
  sv.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); const c = macro ? [0, 400, 0] : now(t, PEAK, A(42)) ? [x0 + 5, hy(x0), 0] : cam.position.x > 7 && t < A(57) ? [5.5, 1, 0] : [0, 1.5, 0]; sun.target.position.set(...c); sun.position.set(c[0], c[1], c[2]).addScaledVector(sv, 40); sun.intensity = lerp(pk ? 4.7 : 3.9, .12, n); sun.color.set(pk ? '#ffe6bf' : '#fff6e6'); hemi.intensity = lerp(pk ? 1.25 : 1.05, .55, n); const cta = t >= A(63) - .1; if (cta) { sun.intensity = 2.2; }
  const ndc = { 0: [-.66, .47], 1: [-.62, .55], 9: [.52, .36], 20: [-.52, .62], 21: [-.52, .62], 13: [.45, .5], 14: [.5, .55], 15: [.42, .52], 16: [.5, .56], 17: [.5, .55] }[si], ed = ndc ? new THREE.Vector3(ndc[0], ndc[1], .5).unproject(cam).sub(cam.position).normalize().toArray() : null;
  E.set(t, cam, { earth: ed ? ed : t >= A(59) && t < A(63) - .1 ? [-.17, .075, -1] : pk ? [-.20, .20, -1] : si === 9 ? [.16, .42, -1] : cam.position.x > 7 ? [-1.0, .16, -1] : [-.17, .16, -1], er: t >= A(59) && t < A(63) - .1 ? .135 : .085, sunv: sv, sunOn: n < .6 && !macro, peak: pk, macro });
  P.light.intensity = lerp(pk ? 14 : 7, 38, n) * (cta ? 2 : 1); if (now(t, A(39), PEAK)) P.light.intensity = 12 + 5 * (vnoise(t * 17) > .5);
  // habitat transform
  P.hab.position.set(x0, hy(x0), 0); P.hab.rotation.z = slope(x0); const domeOn = t >= A(10), old = t < A(6) || now(t, A(9), A(10)); P.hab.visible = !macro && (domeOn || old); P.old.visible = old;
  // ordinary house
  const boom = t - BOOM, ex = boom > 0 && t < A(6), pre = now(t, A(3), BOOM) ? ss((t - A(3)) / (BOOM - A(3))) : now(t, A(9), A(10)) ? .45 + .2 * Math.sin(t * 9) : 0, dirs = [[0, 0, 0], [-1, .35, .1], [1, .35, .1], [.1, .4, -1], [-.7, 1.1, .1], [.7, 1.1, -.1], [.5, 1.5, -.3], [.05, .5, .7], [-.2, 1.0, .75], [.2, .9, -.8]];
  P.parts.forEach((p, i) => { const q = p.userData.p, d = dirs[i], j = Math.sin(t * 43 + i) * .025 * pre; p.position.set(q.x + d[0] * pre * .28 + j, q.y + d[1] * pre * .16, q.z + d[2] * pre * .28); p.rotation.set(0, 0, 0); if (ex && i) { const v = 4.6 + hash(i) * 1.5; p.position.x += d[0] * v * boom; p.position.z += d[2] * v * boom * .8; p.position.y = Math.max(.15, q.y + d[1] * v * .75 * boom - GRAV * boom * boom); const s = p.position.y > .16 ? boom : 2; p.rotation.set(s * (hash(i + 4) - .5) * 3, s * (hash(i + 7) - .5) * 2, s * (hash(i + 2) - .5) * 3.4); } });
  P.pane.visible = old && !ex; P.pane.material.uniforms.uB.value = -.75 * pre; 
  const furOn = old || (domeOn && infl(t) > .85); [P.rug, P.bed, P.chair, P.plant, P.lamp].forEach((f, i) => { const q = f.userData.p; f.visible = furOn; f.position.copy(q); f.rotation.set(0, 0, 0); let s = 1; if (domeOn && t < A(16)) s = back((t - POP - .55 - i * .1) / .3); f.scale.setScalar(Math.max(.01, s)); if (ex) { const v = 1.2 + hash(i + 20) * 1.4; f.position.set(q.x * (1 + boom * v * .8), Math.max(0, 1.7 * v * boom - GRAV * boom * boom), q.z + (q.z + .4) * boom * v * .7); if (f.position.y > .01) f.rotation.set(boom * v * .7, boom, boom * v * .5 * (i % 2 ? 1 : -1)); } if (now(t, HITB, A(22)) && f === P.bed) f.position.y = hit(t, HITB, 4) * .3 * Math.abs(Math.sin((t - HITB) * 9)); });
  P.floor.visible = domeOn; const inB = now(t, A(16), HITB); P.blanket.visible = !inB; P.blanketUp.visible = inB; P.hole.visible = now(t, HITB, A(22));
  // dome, mound, airlock
  const k = infl(t); P.dome.visible = domeOn; P.dome.scale.set(1 + (t < POP ? 0 : .04 * (1 - k)), Math.max(.03, k), 1); P.front.visible = k > .5; P.light.visible = !macro;
  const mk = moundK(t); P.mound.visible = domeOn && mk > .01; P.mound.scale.set(.86 + .14 * mk, Math.max(.01, mk), .86 + .14 * mk);
  const L = t >= A(26); P.lock.visible = L && t !== 0; const lk = t >= A(30); P.lock.children.forEach(ch => { ch.visible = true; }); const b0 = back((t - A(30)) / .45); P.lock.children[0].visible = P.lock.children[1].visible = lk; if (lk) { P.lock.children[0].scale.set(1, Math.max(.01, b0), 1); P.lock.children[1].scale.setScalar(1); }
  const suitp = t >= A(52); P.plate.visible = suitp; P.plate.scale.setScalar(Math.max(.01, back((t - A(52)) / .35))); P.dOut.visible = lk && !suitp; P.led.forEach((m, i) => { m.visible = lk; const g2 = i === 0 ? now(t, A(31), A(32)) : now(t, A(34) + .35, A(36)); m.material.color.set(suitp || (g2) ? '#3dff8a' : '#ff3b3b'); });
  P.dIn.rotation.y = now(t, A(27) + .1, A(30)) ? 1.9 * back((t - A(27) - .1) / .5, 1.1) : now(t, A(30), A(32)) ? 1.9 : now(t, A(32), A(35)) ? 1.9 * (1 - eo((t - A(32)) / .3)) : suitp ? 1.9 : 0;
  P.dOut.rotation.y = now(t, A(34) + .35, A(36)) ? 1.9 * back((t - A(34) - .35) / .5, 1.1) : now(t, A(46), A(47)) ? 1.9 : now(t, A(47), A(50)) ? .55 + .08 * Math.sin(t * 17) * (t < A(48) ? 1 : 0) : 0;
  // solar + rope
  const lit = pk ? 1 : 1 - n; P.solM.emissive.set('#2f7bff'); P.solM.emissiveIntensity = .55 * lit; P.solar.forEach(g2 => { g2.visible = !macro && t >= A(36) && !now(t, PEAK, A(42)); });
  P.lampM.color.set(now(t, A(39), PEAK) && vnoise(t * 17) <= .5 ? '#6b5a3a' : '#fff0c0');
  P.rope.visible = now(t, PEAK, A(42)); if (P.rope.visible) { const bx = x0 + 10.5, by = E.peak(bx, 0) + 2.0, ax = x0 + 6.4, ay = hy(x0) + 1.2 + 6.4 * Math.sin(slope(x0)); const v = V.set(bx - ax, by - ay, 0), l = v.length(); P.rope.position.set((ax + bx) / 2, (ay + by) / 2, 0); P.rope.scale.y = l; P.rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); }
  // square metre + elephants
  P.tile.visible = now(t, A(6), A(9)); P.tile.position.set(0, TY(t), 0); P.tile.rotation.z = Math.sin(t * 7) * .06 * (t < A(8) + .9 ? 1 : .2);
  P.ele.forEach((e, i) => { e.visible = false; e.rotation.set(0, 0, 0); e.scale.setScalar(1.15); if (now(t, A(8), A(9)) && i < 2) { const T = A(8) + [.42, .95][i], q = t - T, y = TY(t) + .08 + i * 1.5; e.visible = q > -.45; e.position.set(-.1, q < 0 ? y + 9 * (1 - Math.pow(1 + q / .45, 2)) : y, 0); e.rotation.y = i ? PI + .5 : -.45; const z = .28 * hit(t, T, 7) * Math.cos(q * 20); e.scale.set(1.15 * (1 + z * .4), 1.15 * (1 - z), 1.15 * (1 + z * .4)); } if (now(t, A(9), A(10))) { e.visible = true; const l = i % 2 ? 1 : -1, z = i < 2 ? 1.0 : -1.1; e.position.set(l * (4.75 + .12 * Math.sin(t * 9 + i)), .04 + hop(t, 8, .06), z); e.rotation.set(0, l > 0 ? PI : 0, l > 0 ? -.12 : -.12); } });
  // arrows
  const ta = now(t, A(6) + .5, A(9)), th = now(t, A(3) + .3, BOOM) || now(t, A(9), A(10)), td = now(t, A(13), A(16)); P.arrM.color.set(td ? '#4be38a' : '#ff5a4d'); P.arrM.opacity = td && t > A(15) ? .5 : .95;
  for (let i = 0; i < 26; i++) { const pu = .2 * (.5 + .5 * Math.sin(t * 8 + i * .5)); let ok = 0; if (ta && i < 5) { const [x, z] = [[0, .0], [-.55, .5], [.55, .5], [-.55, -.5], [.55, -.5]][i], top = TY(t) - .12; put(P.arr, i, x, top - .95 - pu * .5, z, Math.max(.01, .95 * back((t - A(6) - .5 - i * .06) / .3))); ok = 1; }
    if (th && i < 10) { const s = i % 2 ? 1 : -1, row = i >> 1, q = row < 3 ? [s * (2.0 + pu), F + .7 + row * .75, 1.2, -s * PI / 2] : [s * (row === 3 ? .7 : 1.9), F + 2.3 + pu - (row === 3 ? 0 : .3), 1.2, 0]; put(P.arr, i, q[0], q[1], q[2], .85, 0, 0, q[3]); ok = 1; }
    if (td && i < 13) { const a = PI * (i + .5) / 13; put(P.arr, i, Math.cos(a) * (R + .15 + pu), F + Math.sin(a) * (R * RY + .15 + pu), .9, Math.max(.01, .95 * back((t - A(13) - i * .025) / .3)), 0, 0, a - PI / 2); ok = 1; } if (!ok) hide(P.arr, i); } upd(P.arr);
  particles(t);
  // macro
  P.macro.visible = macro; const sl = t >= A(51); P.cry.forEach((m, i) => { m.visible = !sl; const u = m.userData; m.position.set(u.p[0] + Math.sin(t * .5 + i) * .15, u.p[1] - .5 + Math.cos(t * .6 + i) * .15, u.p[2]); m.scale.setScalar(u.s); m.rotation.set(t * .5 + u.r, t * .4 + i, 0); }); P.seal.visible = sl; if (sl) { const w = ss((t - A(51)) / 1.7), a = P.rub.geometry.attributes.position, b = P.rub0; for (let i = 0; i < a.count; i++) { const x = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2], an = Math.atan2(y, x), q = Math.max(0, vnoise(an * 9 + 30) - .42) * 1.5 * w; const rr = Math.hypot(x, y), f = 1 - (rr > 2.05 ? q * .16 : -q * .05); a.setXYZ(i, x * f, y * f, z * (1 - q * .9)); } a.needsUpdate = true; P.rub.geometry.computeVertexNormals(); for (let i = 0; i < 70; i++) { const an = hash(i) * 6.283 + t * (1.2 + hash(i + 3)), rr = 2.05 + (hash(i + 9) - .5) * .5; put(P.grit, i, Math.cos(an) * rr, Math.sin(an) * rr, .16 + hash(i + 5) * .16, .05 + .09 * hash(i + 2), t * 6 + i, t * 5, i); } upd(P.grit); P.seal.position.y = .1; P.seal.rotation.z = Math.sin(t * 24) * .012; }
  // suits
  SU.forEach((s, i) => { const v = suitp && t < A(57), z = i ? -.88 : .88, inn = i === 0 && t > A(54) + .95, wv = Math.sin(t * 9), kb = back((t - A(52) - .3 - i * .25) / .35); s.visor.visible = !inn; let q = { vis: v && kb > 0, dive: 1, x: 7.2, y: F - .1, z, ry: PI / 2 - .12, aR: [.15, .35], aL: [.15, .35], s: .98 * Math.max(.01, kb), eye: 1 }; if (inn) { q = { ...q, aR: [.2, 2.4 + wv * .2], mouth: .7, brow: 1, head: [0, -.35, 0] }; if (t > A(56)) { const k = t - A(56); q = { ...q, x: 7.2 + k * 1.15, z: .88 + k * .55, y: Math.max(.05, F - .1 - k * .3) + hop(k, 3.2, .75), ry: PI / 2 - .7, aL: [.2, 2.4 - wv * .2] }; } } s.pose(q); s.zb.visible = false; });
  // lander, small domes, bakso, sign
  P.kids.forEach((g2, i) => { g2.visible = pk && !macro && t >= A(57); }); const sh = now(t, A(58), DUR + 1), sy = t < A(58) ? 30 : 13 * Math.pow(1 - clamp((t - A(58)) / 2.2), 1.7); P.ship.visible = sh; P.ship.position.set(-8.6, .1 + sy, -3.2); P.fire.visible = sy > .02; P.fire.scale.set(1, .8 + .3 * Math.sin(t * 60), 1);
  const bk = now(t, A(60) - .05, A(62) - .05), bs = Math.max(.01, back((t - A(60) - .25) / .35)); P.bak.visible = P.cld.visible = bk; P.bak.scale.setScalar(bs * .82); P.bak.position.set(1.42, 7.35 + Math.sin(t * 2) * .06, .6); P.bak.rotation.set(.42, t * .5, 0); P.cld.scale.setScalar(bs * .62); P.cld.position.set(1.42, 7.75, 0); P.cb.forEach((m, i) => { m.visible = bk && t > A(60) + i * .06; m.position.set(.72 - i * .0 - (2 - i) * .0 + [.32, .1, -.05][i], [6.75, 6.45, 6.25][i], .4); });
  const sk = t - A(64) + .1; P.sign.visible = sk > 0; P.sign.position.set(0, F + 6.05 + (sk < 0 ? 8 : 5 * (1 - back(sk / .5, 1.1))), .4);
  BV.pose(act(t)); BV.zb.visible = false;
}
function particles(t) { // puffs, dirt, air dots, feathers, meteors, rays, dust
  let j = 0; const pf = (x, y, z, s) => { if (j < 260) put(P.puff, j++, x, y, z, s); };
  let k = t - BOOM; if (k > 0 && k < 1.3) for (let i = 0; i < 120; i++) { const a = hash(i) * 6.283, e = hash(i + 50) * 1.5, v = 5 + 6 * hash(i + 9), d = v * (1 - Math.exp(-k * 2.2)) / 1.5; pf(Math.cos(a) * Math.cos(e) * d * 1.3, F + 1.2 + Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d, (.25 + .4 * hash(i + 3)) * (1 + k) * (1 - ss(k / 1.3))); }
  if (now(t, HITB, A(22))) for (let i = 0; i < 40; i++) { const u = (hash(i) + t * 1.8) % 1; pf(-1.35 - u * 1.3 + (hash(i + 3) - .5) * u, F + 3.05 + u * 2.6, .7 + (hash(i + 5) - .5) * u, .05 + .22 * u * (1 - u * .6)); }
  k = t - OUT; if (k > 0 && k < 2.4) for (let i = 0; i < 150; i++) { const u = (hash(i) + k * 1.5) % 1; if (k * 1.5 < hash(i) * .6) continue; pf(4.3 + u * 7, F + 1 + (hash(i + 3) - .5) * (1 + u * 3), (hash(i + 7) - .5) * (1 + u * 3), (.12 + .3 * u) * (1 - ss((k - 1.2) / 1.2))); }
  for (const [T, p] of mets) { k = t - T; if (k > 0 && k < .6) for (let i = 0; i < 9; i++) pf(p[0] + (hash(i) - .5) * 1.6 * k * 2, p[1] + k * 1.6 * hash(i + 4), p[2] + (hash(i + 8) - .5) * k * 2, .2 * (1 - k / .6)); }
  if (t > A(58) + 1.0 && t < A(58) + 3.2) { k = t - A(58) - 1.0; for (let i = 0; i < 90; i++) { const a = hash(i) * 6.283, u = (hash(i + 2) + k * .8) % 1; pf(-8.6 + Math.cos(a) * u * 5, .25 + u * .7 * hash(i + 6), -3.2 + Math.sin(a) * u * 5, (.2 + .4 * u) * (1 - ss((k - 1.2) / 1))); } }
  if (now(t, A(33), A(34))) for (let i = 0; i < 24; i++) { const u = (hash(i) + t * 1.4) % 1; pf(5.35 + (hash(i + 2) - .5) * .4, F + 2.3 + u * 1.6, (hash(i + 4) - .5) * .4, .06 + .12 * u); }
  while (j < 260) hide(P.puff, j++); upd(P.puff);
  // falling regolith while the mound grows; kicked dust while hauling
  const dg = now(t, A(22) + .1, B(22) + .2), hl = now(t, PEAK, A(42)); for (let i = 0; i < 300; i++) { if (dg) { const u = (hash(i) + t * 1.1) % 1, a = hash(i + 3) * 6.283, rr = 1 + 3 * hash(i + 6), g0 = F + Math.sqrt(Math.max(0, 17 - rr * rr)) * moundK(t); put(P.dirt, i, Math.cos(a) * rr, lerp(10.5, g0, u * u), -Math.abs(Math.sin(a) * rr) + .9, .06 + .13 * hash(i + 9), t * 5 + i, i); } else if (hl && i < 90) { const u = (hash(i) + t * .9) % 1, x = hx(t) + 1 + (hash(i + 3) - .5) * 9; put(P.dirt, i, x - u * 2, E.peak(x, 0) + .1 + Math.sin(u * PI) * 1.2 * hash(i + 5), 2.5 + hash(i + 7) * 2, .07 + .12 * hash(i + 8), i, t * 3); } else hide(P.dirt, i); } upd(P.dirt);
  // air
  for (let i = 0; i < 90; i++) { const jt = (q, s) => Math.sin(t * (2 + hash(i + q) * 3) + i * q) * s; if (now(t, A(2) + .6, BOOM)) { const f = clamp((t - A(2) - .6) / (BOOM - A(2) - .9)); if (hash(i + 60) < f) { put(P.air, i, (hash(i) - .5) * 5.4 + jt(1, .2), F + .4 + hash(i + 20) * 2.1 + jt(2, .2), (hash(i + 40) - .5) * 3.4 + jt(3, .2), 1); continue; } } if (now(t, A(31), A(34)) && i < 46) { const gone = t > A(33) ? (t - A(33)) / (A(34) - A(33) - .1) : 0; if (hash(i + 60) > gone) { put(P.air, i, 5.35 + (hash(i) - .5) * 1.8 + jt(1, .1), F + 1 + (hash(i + 20) - .5) * 1.7 + jt(2, .1), (hash(i + 40) - .5) * 1.6, 1); continue; } } hide(P.air, i); } upd(P.air);
  k = t - HITB; for (let i = 0; i < 60; i++) { if (k < 0 || t > A(22)) { hide(P.fea, i); continue; } const v = 1 + hash(i + 3) * 1.6; put(P.fea, i, -.45 + (hash(i) - .5) * 3.2 * (1 - Math.exp(-k * 1.6)) + Math.sin(t * 2 + i) * .1, Math.max(F + .1, F + .8 + v * k * 1.2 - .42 * k * k), -.6 + (hash(i + 5) - .3) * 2.2 * (1 - Math.exp(-k * 1.6)), .05, t * 2 + i, i, t, .02, .13); } upd(P.fea);
  P.met.forEach((m, i) => { m.visible = false; let a, b, u; if (i === 0 && now(t, A(18), HITB + .03)) { a = [-3.3, 10.4, -3]; b = [-.45, F + .75, -.6]; const q = (t - A(18) - .2) / (HITB - A(18) - .2); u = q < 0 ? -1 : q * .42 + Math.pow(q, 9) * .58; } else if (i > 0) { const [T, p] = mets[i - 1]; const q = (t - T + .3) / .3; if (q > 0 && q < 1) { a = [p[0] - 7, p[1] + 10, p[2] - 3]; b = p; u = q; } } if (a && u >= 0) { m.visible = true; m.position.set(...a.map((q, j2) => lerp(q, b[j2], u))); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2]).normalize()); m.scale.setScalar(i ? 1 : 1.9); } });
  for (let i = 0; i < 60; i++) { if (!now(t, A(24), A(26))) { hide(P.ray, i); continue; } const l = i % 5, s = (i / 5 | 0), u = ((s / 12) + t * .7) % 1, a = .75 + l * .42, e = [Math.cos(a) * 4.35, F + Math.sin(a) * 4.35], q = 5.5 * (1 - u); put(P.ray, i, e[0] + .55 * q + Math.sin(q * 5) * .13, e[1] + .83 * q, .6, .9 * Math.min(1, u * 6), 0, 0, -.58 + Math.cos(q * 5) * .5, .34); } upd(P.ray);
  // clinging dust
  const bb = act(t); for (let i = 0; i < 220; i++) { let ok = 0; if (now(t, A(46), A(50)) && bb.vis !== false) { const d = t > A(48) ? 220 : 70; if (i < d) { if (i % 3 === 0) { const u = (hash(i) + t * .6) % 1; put(P.dust, i, bb.x + (hash(i + 2) - .5) * 1.5, Math.max(.05, bb.y + 1.3 * (1 - u * u)), (bb.z || 0) + (hash(i + 4) - .5) * 1.4, .035 + .03 * hash(i), t * 3 + i, i); } else { const a = hash(i + 1) * 6.283, y = .15 + hash(i + 7) * 1.0, rr = .47 * Math.sqrt(Math.max(.1, 1 - ((y - .65) / .72) ** 2)); put(P.dust, i, bb.x + Math.cos(a) * rr, bb.y + y, (bb.z || 0) + Math.sin(a) * rr, .035 + .035 * hash(i + 5), i, i * 2); } ok = 1; } } else if (now(t, A(55), A(57)) && i < 90) { const u = (hash(i) + t * .5) % 1, x = 7.3 + (hash(i + 2)) * 1.6; put(P.dust, i, x + u * .5, .1 + Math.sin(u * PI) * 1.7 * hash(i + 3), (hash(i + 4) - .4) * 3.2, .05 + .04 * hash(i), t * 4 + i, i); ok = 1; } if (!ok) hide(P.dust, i); } upd(P.dust); }
// ---------- 2D ----------
function overlay(t) { begin(); const v = g.createRadialGradient(540, 900, 640, 540, 960, 1260); v.addColorStop(0, 'rgba(3,4,20,0)'); v.addColorStop(1, 'rgba(3,4,20,.45)'); g.fillStyle = v; g.fillRect(0, 0, 1080, 1920);
  if (t < A(2) - .1) { const k = 1 - ei((t - A(2) + .4) / .3); txt('BIKIN RUMAH', 540, 232, 112, { k, st: '#160d38' }); txt('DI BULAN', 540, 356, 142, { k, c: '#ffd93b', st: '#160d38' }); }
  if (now(t, A(7) + .5, A(8))) { txt('10 TON', 540, 262, 160, { c: '#ff6b5e', k: back((t - A(7) - .5) / .3) }); txt('tiap 1 meter persegi', 540, 376, 66, { k: back((t - A(7) - .75) / .3) }); }
  if (now(t, A(8) + .42, A(9))) txt(t > A(8) + .95 ? '2 GAJAH' : '1 GAJAH', 540, 262, 150, { c: '#ffd93b', k: 1 + .16 * hit(t, t > A(8) + .95 ? A(8) + .95 : A(8) + .42, 10) });
  if (now(t, A(19), HITB)) { txt('20x', 540, 262, 190, { c: '#ffd93b', k: back((t - A(19)) / .25) }); txt('kecepatan peluru', 540, 392, 74, { k: back((t - A(19) - .25) / .3) }); }
  if (now(t, B(22) - .5, A(23) + .1)) { const c = .707; dim(proj(-R * c, F + R * c, 1.9), proj(-(R2 + .1) * c, F + (R2 + .1) * c, 1.9), '±3 meter', eo((t - B(22) + .5) / .4), { dx: 150, dy: -120 }); }
  if (now(t, A(37), A(38))) txt('HARI KE-' + Math.round(1 + 13 * clamp((t - A(37)) / (B(37) - A(37)))), 540, 262, 120, { c: '#ffd93b' });
  if (now(t, A(39) + .2, PEAK)) txt('-' + Math.round(170 * eo((t - A(39) - .2) / 1.4)) + '°C', 540, 280, 190, { c: '#9be4ff' });
  if (now(t, A(45), A(46))) { txt('GRAVITASI', 540, 232, 92, { k: back((t - A(45)) / .3) }); txt('CUMA 1/6 BUMI', 540, 336, 104, { c: '#ffd93b', k: back((t - A(45) - .15) / .3) }); }
  if (now(t, A(45) + .95, A(45) + 1.6)) { const [x, y] = proj(.8, F + 3.7, .9); for (let i = 0; i < 4; i++) { const a = t * 5 + i * PI / 2; star(x + Math.cos(a) * 120, y + Math.sin(a) * 34, 26, '#ffd93b'); } }
  if (now(t, A(47) + .2, A(48))) txt('NGGAK MAU NUTUP!', 540, 262, 88, { c: '#ff6b5e', k: back((t - A(47) - .2) / .25), rot: Math.sin(t * 30) * .01 });
  if (now(t, A(50) + .1, A(51))) { txt('DEBU BULAN', 540, 232, 122, { c: '#ffd93b', k: back((t - A(50) - .1) / .3) }); txt('(diperbesar)', 540, 336, 66, { k: back((t - A(50) - .3) / .3) }); }
  if (now(t, A(58) + .4, A(59))) { txt('BENERAN DISIAPIN!', 540, 232, 100, { k: back((t - A(58) - .4) / .3) }); if (t > A(58) + 1.5) txt('kutub selatan Bulan', 540, 336, 84, { c: '#ffd93b', k: back((t - A(58) - 1.5) / .3) }); }
  if (now(t, A(61), A(62) - .05)) txt('± 384.400 KM', 540, 250, 116, { c: '#ffd93b', k: back((t - A(61)) / .3) });
  if (now(t, A(62), A(63) - .1)) txt('BETAH?', 540, 280, 180, { c: '#ffd93b', k: back((t - A(62)) / .25) + .03 * Math.sin(t * 9) });
  if (t > A(65)) ['like', 'komen', 'share', 'subscribe'].forEach((s, i) => { const d = B(65) - A(65), T = A(65) + d * [.27, .40, .55, .72][i], k = back((t - T) / .28, 2.4); if (t > T) icon(i, 180 + i * 240, 225, k, s); });
  chip(t); subs(t); const fl = Math.max(.85 * hit(t, BOOM, 8), .55 * hit(t, HITB, 9)); if (fl > .02) { g.fillStyle = `rgba(255,255,255,${fl})`; g.fillRect(0, 0, 1080, 1920); } }
const qs = new URLSearchParams(location.search), T0 = +(qs.get('t0') || 0), T1 = +(qs.get('t1') || DUR); window.DUR = T1 - T0; window.render = t => { t = Math.min(t + T0, DUR - .001); world(t); r.render(scene, cam); overlay(t); };
await Promise.all([document.fonts.load('800 74px Baloo', 'Aa'), document.fonts.load('700 74px Baloo', 'Aa')]); P.drawSign(); window.render(0); window.READY = true;
