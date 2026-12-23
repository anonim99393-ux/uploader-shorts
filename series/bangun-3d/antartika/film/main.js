import { THREE, beaver, basic, mesh, cyl, box, sph, rbox, at as gat, paint, vmat } from './kit.js';
import { world, cottage, tube, module as mod, penguin, dozer, snowM } from './ice.js';
import { hud } from './hud.js';
import { DUR, P as PH, L } from './data3.js';
import { clamp, lerp, ss, eo, ei, back, hash, vnoise } from '/core/lib.js';
const W = innerWidth, H = innerHeight, PI = Math.PI, A = i => PH[i].a, B = i => PH[i].b, now = (t, a, b) => t >= a && t < b, hit = (t, a, k = 5) => t < a ? 0 : Math.exp(-(t - a) * k), sg = (t, a, b) => clamp((t - a) / (b - a));
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('g'), antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W / H, .1, 900); scene.fog = new THREE.Fog('#d5ecf8', 45, 190);
const hemi = new THREE.HemisphereLight('#d9efff', '#b9d2ea', 1.5), sun = new THREE.DirectionalLight('#fff1d6', 2.7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -13, near: 1, far: 100 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; scene.add(hemi, sun, sun.target);
const E = world(scene), H0 = cottage(scene), T0 = tube(scene), DZ = dozer(scene), BV = beaver(scene), PG = [0, 1, 2, 3, 4].map(() => penguin(scene));
const M = [mod(scene), mod(scene, '#e0402f', { L: 6.2, h: 1.95 }), mod(scene, '#1f6fd6'), mod(scene, '#1f6fd6'), mod(scene, '#1f6fd6')];
const rope = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1, 8), vmat({ vertexColors: false, color: '#3a2a20' })); scene.add(rope);
const drift = new THREE.Mesh(paint(new THREE.SphereGeometry(1, 40, 24), '#f6fbff'), snowM()); drift.castShadow = drift.receiveShadow = true; scene.add(drift);
const pole = mesh([cyl(.07, .07, 5, '#e8413a', 12, 0, 2.5, 0), ...[0, 1, 2, 3, 4].map(i => cyl(.075, .075, .5, '#ffffff', 12, 0, .5 + i, 0)), box(1.0, .6, .05, '#ffb703', .52, 4.7, 0)]); scene.add(pole);
const crackG = new THREE.Group(); scene.add(crackG); { const s = new THREE.Shape(), top = [], bot = []; for (let i = 0; i <= 40; i++) { const x = -60 + i * 3, y = (hash(i) - .5) * 2.4, w = .5 + 1.1 * hash(i + 9); top.push([x, y + w]); bot.push([x, y - w * .6]); } [...top, ...bot.reverse()].forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); const q = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#0d4f86' })); q.position.y = .16; crackG.add(q); }
const cup = mesh([cyl(.13, .1, .22, '#e8413a', 16), cyl(.115, .115, .02, '#5a3218', 16, 0, .105, 0)]); scene.add(cup);
const dummy = new THREE.Object3D(), put = (m, i, x, y, z, s = 1, rz = 0, sx = s) => { dummy.position.set(x, y, z); dummy.rotation.set(0, 0, rz); dummy.scale.set(sx, s, s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };
const CH = [[A(12), B(12) + .2, 'TERKUBUR!', 0], [A(14) + .1, B(14), 'TABUNG BAJA', 1], [A(16), B(16) + .2, 'REMUK!', 0], [A(19) + .3, B(21) + .2, 'KAKI HIDROLIK', 1], [A(23) + .5, A(24) - .1, 'SALJU NUMPUK!', 0], [A(24) + .5, B(26) + .1, 'BADAN RAMPING', 1], [A(29), B(30), 'ESNYA JALAN!', 0], [A(31) + .4, B(31) + .2, 'PATAH!', 0], [A(33), B(33) + .1, 'SKI RAKSASA', 1], [A(38), A(41) - .1, 'HALLEY VI', 1]];
const h2 = hud(PH, DUR, cam, CH), { g, txt, subs, chip, dim, icon, proj, begin } = h2;
// ---------- state over time
const SNOW = t => t < A(3) - .1 ? 3.5 * ss((t - A(2) + .1) / 2.2) : t < A(13) - .1 ? (t < A(8) ? 0 : lerp(0, 2.2, ss((t - A(8)) / 2.6)) + 11 * ss((t - A(11) + .1) / 2.2)) : lerp(4, 13, ss((t - A(15)) / 1.0)); // cut / plain level
const CUT = t => now(t, A(8) - .12, A(17) - .12);
const SH = [ // t0, [cam xyz, target xyz] -> ...
  [0, [3.4, 3.2, 14.6, 0, 2.2, 0], [2.2, 2.9, 13.4, 0, 2.3, 0]], [A(1), [1.6, 1.9, 7.4, .7, 1.5, 2.4], [1.0, 1.8, 6.6, .7, 1.5, 2.4]], [A(2) - .1, [3.0, 5.2, 15.2, 0, 3.0, 0], [1.4, 6.0, 14.0, 0, 3.9, 0]],
  [A(3) - .12, [-3.4, 3.2, 14.8, 0, 1.9, 0], [-1.6, 3.0, 14.2, 0, 2.1, 0]], [A(6), [4.4, 2.6, 13.4, .2, 2.0, 0], [2.6, 2.4, 12.4, .2, 2.1, 0]],
  [A(8) - .12, [1.6, 3.4, 16.4, 0, 2.2, 0], [1.0, 3.6, 17.0, 0, 2.6, 0]], [A(11) - .1, [1.0, 4.2, 18.0, 0, 3.2, 0], [0, 8.4, 34.0, 0, 6.2, 0]],
  [A(13) - .12, [2.6, 3.4, 16.8, 0, 2.2, 0], [1.4, 3.0, 15.0, 0, 2.1, 0]], [A(15) - .1, [.8, 6.4, 27, 0, 5.4, 0], [0, 5.4, 21, 0, 3.6, 0]], [A(16) + .1, [0, 3.2, 15.4, 0, 2.2, 0], [0, 2.8, 13.6, 0, 2.0, 0]],
  [A(17) - .12, [4.8, 1.7, 14.4, 0, 2.6, 0], [2.6, 1.6, 14.0, 0, 2.9, 0]], [A(20) - .1, [-4.6, 2.8, 18.0, 0, 3.6, 0], [-3.4, 4.2, 19.6, 0, 5.0, 0]],
  [A(22) - .12, [-4.6, 2.6, 15.6, .6, 2.3, 0], [-3.2, 2.4, 15.0, .9, 2.2, 0]], [A(24) - .1, [4.2, 1.8, 14.6, 0, 2.6, 0], [3.0, 1.9, 14.0, 0, 2.6, 0]], [A(25) - .05, [-3.4, 1.0, 13.0, 0, 2.0, 0], [-1.8, 1.0, 12.4, 0, 2.0, 0]],
  [A(27) - .12, [2.6, 3.0, 14.0, -5, 2.5, 0], [2.0, 3.0, 13.4, -5, 2.5, 0]], [A(28) - .1, [19, 8, 25, 1, -1.6, 0], [21, 8.6, 27, 2, -2, 0]], [A(31) - .1, [16, 7.4, 25, 3, -1.6, 0], [19, 9, 29, 5, -2.2, 0]],
  [A(32) - .12, [2.4, .95, 7.6, 1.1, .8, 1], [1.4, .9, 6.6, 1.3, .7, 1]], [A(34) - .1, [6.6, 3.6, 21.5, 3.1, 1.9, 0], [8.8, 3.3, 21.0, 7.4, 1.9, 0]],
  [A(36) - .12, [1.2, 2.2, 8.4, .4, 1.7, 0], [.8, 2.1, 7.8, .4, 1.7, 0]], [A(37) - .1, [21.5, 4.6, 11.5, 6, 2.0, 0], [22.5, 5.6, 14.0, 6, 2.0, 0]], [A(39) - .1, [-21, 7.5, 13, -3, 1.6, -1], [-22, 9, 16, -3, 1.6, -1]], [A(42) - .1, [-9, 17, 14, -5, 0, -8], [-7, 17, 12, -4, 0, -9]],
  [A(43) - .12, [-6, 2.4, 25, -.4, 3.4, 0], [1, 2.6, 26, 5.6, 3.6, 0]], [A(46) - .12, [2.6, 5.6, 9.6, .1, 5.2, 0], [1.4, 5.2, 8.8, .1, 5.4, 0]], [A(50) - .12, [1.2, 2.6, 13.6, 0, 1.9, 0], [0, 2.4, 12.8, 0, 1.9, 0]]];
const shk = t => Math.max(.5 * hit(t, A(4) + .35, 6), .35 * hit(t, A(4) + .75, 6), .8 * hit(t, A(16) + .35, 3), .7 * hit(t, A(16) + 1.0, 3), 1.6 * hit(t, A(31) + .35, 2.4), now(t, A(11), A(12) + 1) ? .05 : 0);
function camera(t) { let i = SH.length - 1; while (SH[i][0] > t) i--; const s = SH[i], e = i + 1 < SH.length ? SH[i + 1][0] : DUR, u = (t - s[0]) / (e - s[0]), k = u * .5 + ss(u) * .5, c = s[1].map((a, j) => lerp(a, s[2][j], k)), q = shk(t); c[0] += q * (vnoise(t * 21) - .5); c[1] += q * (vnoise(t * 23 + 9) - .5); cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); cam.setViewOffset(1080, 1920, 0, 120, 1080, 1920); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return i; }
const hop = (t, f, h) => Math.abs(Math.sin(t * f)) * h, HF = t => now(t, A(17), A(22) - .12) ? (t < A(20) ? lerp(.55, 1.9, back(sg(t, A(18), A(18) + .8), 1.1)) : 1.9) : 1.9; // clearance under the hull
const RISE = t => now(t, A(20), A(22) - .12) ? 1.7 * ss((t - A(20) - .1) / 1.6) : 0;
const beav = t => { const w = Math.sin(t * 9), o = { sq: Math.sin(t * 2.4) * .012, eye: ((t * .37 + .5) % 1) < .035 ? .1 : 1, mouth: .2 }, wave = [.3, 2.5 + w * .25];
  if (t < A(1)) return { ...o, x: 1.0, z: 3.4, y: 0, ry: .1, aR: wave, aL: [.2, .5], mouth: .7, brow: 1 };
  if (t < A(2) - .1) return { ...o, x: .7 + Math.sin(t * 46) * .02, z: 3.4, aR: [1.2, -.7], aL: [1.2, -.7], eye: .9, ang: .4, mouth: .3 + .2 * Math.sin(t * 40), head: [0, 0, Math.sin(t * 44) * .03] };
  if (t < A(3) - .12) { const s = SNOW(t), k = ss((t - A(2)) / .6); return { ...o, x: lerp(1.0, .1, k), z: lerp(3.4, .6, k), y: lerp(0, 4.2, k) + Math.sin(k * PI) * 1.2, aR: [0, 2.5 + w * .5], aL: [0, 2.5 - w * .5], eye: 1.35, mouth: 1, look: [0, -1], s: 1.05 }; }
  if (t < A(6)) { const p = Math.sin(t * 15); return { ...o, x: 3.0, z: 2.6, ry: -.7, mallet: true, aR: [1.3 + p * .7, .1], aL: [.6, .3], mouth: .4, sq: .04 * p }; }
  if (t < A(8) - .12) return { ...o, x: 2.6, z: 3.2, y: t > A(7) ? hop(t, 5, .4) : 0, ry: -.15, aR: [.2, 2.4 + w * .2], aL: [.2, 2.4 - w * .2], mouth: .8, brow: 1 };
  if (t < A(13) - .12) return { ...o, x: .5, z: .8, y: .14, ry: 0, head: [-.35, Math.sin(t * 2) * .3, 0], look: [0, 1], aR: t > A(11) ? [2.8, .2] : [.3, .3], aL: t > A(11) ? [2.8, .2] : [.3, .3], eye: 1.25, mouth: t > A(12) ? .9 : .25, s: .95 };
  if (t < A(17) - .12) { const sq = now(t, A(16), A(17)) ? 1 : 0; return { ...o, x: .5, z: .8, y: .14, head: [sq ? .1 : -.3, 0, 0], look: [0, 1], aR: sq ? [2.9, .1] : [.2, 2.2 + w * .2], aL: sq ? [2.9, .1] : [.5, -.4], eye: sq ? 1.35 : 1, mouth: sq ? 1 : .6, s: .95, sq: sq * .10 * ss((t - A(16)) / 1.2) }; }
  if (t < A(20) - .1) return { ...o, x: 2.6, z: 4.0, ry: -.2, head: [-.3, -.2, 0], look: [-.3, 1], aR: [2.3, .5], aL: [2.3, .5], y: hop(t, 5, .2), mouth: .7, brow: 1 };
  if (t < A(22) - .12) return { ...o, x: 0, z: .9, y: RISE(t) + 1.9 + 2 * 1.35 + .1, aR: wave, aL: [.2, 2.5 - w * .25], mouth: .8, brow: 1 };
  if (t < A(24) - .1) { const k = t - A(22); return { ...o, x: -2.6, z: 4.2, ry: .9, rz: .12 + Math.sin(t * 13) * .03, head: [.1, 0, .1], aR: [1.3, .6], aL: [1.4, .3], eye: .6, ang: .4, mouth: .5 }; }
  if (t < A(27) - .12) return { ...o, x: 2.4, z: 3.8, ry: -.4, aR: wave, aL: [.3, .4], mouth: .6, brow: 1, y: t > A(26) ? hop(t, 5, .3) : 0 };
  if (t < A(28) - .1) return { ...o, x: -3.4, z: 3.6, ry: .3, aR: [.2, 2.5], aL: [.2, 2.5], mouth: t > A(27) + .5 ? .1 : .8, eye: t > A(27) + .5 ? 1.3 : 1, look: [0, -1], head: [t > A(27) + .5 ? .25 : 0, 0, 0] };
  if (t < A(32) - .12) return { ...o, x: -2.3, z: 4.4, y: t > A(31) ? hop(t, 9, .4) : 0, ry: .9, aR: [0, 2.6 + w * .4], aL: [0, 2.6 - w * .4], eye: 1.35, mouth: 1, s: 1.3 };
  if (t < A(34) - .1) { const p = Math.sin(t * 15); return { ...o, x: 3.7, z: 2.4, ry: -1.2, mallet: true, aR: [1.2 + p * .6, .1], aL: [.8, .2], mouth: .4, s: .85 }; }
  if (t < A(36) - .12) return { ...o, x: dzx(t) - .55, y: 1.35 + hop(t, 9, .03), z: 0, ry: PI / 2 - .5, aR: [1.3, .2], aL: [.1, 2.4 + w * .2], mouth: .7, brow: 1, s: .95 };
  if (t < A(37) - .1) return { ...o, x: .4, z: 3.4, ry: 0, aR: [.5, 1.3], aL: [.5, 1.3], head: [0, 0, Math.sin(t * 6) * .15], brow: 1.4, mouth: .5 };
  if (t < A(43) - .12) return { ...o, x: 14.4, z: 4.2, ry: .7, aR: wave, aL: [.3, .4], mouth: .7, brow: 1, s: 1.2 };
  if (t < A(46) - .12) return { ...o, x: dzx(t) - .55, y: 1.35 + hop(t, 9, .03), z: 0, ry: PI / 2 - .8, aR: [1.3, .2], aL: [.1, 2.5 + w * .25], mouth: .7, brow: 1, s: .95 };
  if (t < A(50) - .12) return { ...o, x: 0, y: 4.72, z: 1.0, ry: .25, legs: [-1.4, -1.4], aR: [1.35, -.35], aL: [1.35, -.35], head: [-.18, .1, .06], look: [.4, .7], brow: 1.2, mouth: t > A(47) ? .4 + .2 * Math.sin(t * 11) : .3, s: 1.15 };
  return { ...o, x: 0, z: 2.6, y: hop(t, 4, .15), aR: wave, aL: [.2, 2.5 - w * .25], mouth: .55 + .25 * Math.sin(t * 13), brow: 1, s: 1.15 }; };
const stx = t => now(t, A(34) - .1, A(36) - .12) ? (t - A(34)) * 1.5 - .6 : now(t, A(43) - .12, A(46) - .12) ? (t - A(43)) * 1.6 - 4 : 0, dzx = t => stx(t) + 6.8;
function frame(t) {
  const si = camera(t), cut = CUT(t), sea = now(t, A(28) - .1, A(32) - .12), dusk = now(t, A(43) - .12, A(46) - .12) ? 1 : 0, nt = now(t, A(46) - .12, A(50) - .12) ? 1 : 0, S = SNOW(t), hook = t < A(3) - .12;
  E.U.t.value = t; E.U.n.value = nt; E.U.w.value = dusk; E.dome.position.copy(cam.position);
  scene.fog.color.set(nt ? '#0d2540' : dusk ? '#ffb98a' : '#d5ecf8'); hemi.intensity = nt ? 1.7 : dusk ? 1.0 : 1.5; hemi.color.set(nt ? '#b4e2ea' : dusk ? '#ffd0b8' : '#d9efff'); hemi.groundColor.set(nt ? '#16324f' : dusk ? '#8d7bb0' : '#b9d2ea'); sun.color.set(nt ? '#9fd9ff' : dusk ? '#ff9c5a' : '#fff1d6'); sun.intensity = nt ? 1.7 : dusk ? 3 : 2.7;
  const c = sea ? [2, 0, 0] : si >= SH.findIndex(q => q[0] >= A(34) - .2) && t < A(36) - .12 || dusk ? [stx(t) + 3, 1, 0] : [0, 1.5, 0]; sun.target.position.set(...c); sun.position.set(c[0] + (dusk ? -26 : cut ? 8 : 14), c[1] + (dusk ? 9 : cut ? 26 : 25), c[2] + (cut ? 26 : 21));
  E.plain.visible = !cut && !sea; E.plain.position.y = hook ? S : RISE(t); E.mt.visible = !sea; E.mt.position.y = 0;
  E.cut.forEach(m => m.visible = false); const tub = now(t, A(13) - .12, A(17) - .12), crush = tub ? .30 * ss((t - A(16)) / 1.1) : 0; if (cut) tub ? E.setCut(S, 7.6, 6.6, 4.4) : E.setCut(S, 6.6, 5.0, 3.9);
  // cottage
  const cot = t < A(17) - .12, b1 = now(t, A(3) - .12, A(6)); H0.visible = cot; const bp = (a, d = .35) => b1 ? back(sg(t, a, a + d), 1.6) : 1; H0.position.set(0, tub ? .15 : 0, 0); H0.scale.set(1, 1 - crush * .5, 1); H0.children[0].scale.y = Math.max(.01, bp(A(3) + .15)); H0.front.visible = !cut; H0.front.scale.y = Math.max(.01, bp(A(4) + .1)); H0.roof.visible = !tub && (!b1 || t > A(4) + .3); H0.roof.position.y = b1 ? 7 * (1 - eo(sg(t, A(4) + .3, A(4) + .75))) : 0; H0.fur.visible = cut; H0.light.intensity = cut ? 14 + 3 * Math.sin(t * 9) * (S > 8 ? 1 : 0) : 0;
  T0.visible = tub; if (tub) { const k = back(sg(t, A(14) - .1, A(14) + .5), 1.2), jt = t > A(16) ? Math.sin(t * 60) * .03 * (1 - sg(t, A(16) + 1.2, A(16) + 1.6)) : 0; T0.position.set(jt, 3.1 - crush * 2.2 + 9 * (1 - k), 0); T0.scale.set(1 + crush * .28, 1 - crush, .86); }
  // modules
  const st = t >= A(17) - .12, row = now(t, A(37) - .1, A(46) - .12), y0 = RISE(t); M.forEach((m, i) => m.visible = st && (row || i === 0)); const boxy = now(t, A(22) - .12, A(24) + .25), mor = back(sg(t, A(24) + .2, A(24) + .7), 1.4), ski = t >= A(33) ? back(sg(t, A(33) - .05, A(33) + .45), 1.5) : t >= A(36) ? 1 : 0;
  if (st) { const seaY = 0, H = sea ? 1.9 : HF(t); M[0].position.set(sea ? -7.5 : stx(t), y0 + seaY, sea ? -1 : 0); M[0].rotation.z = sea && t > A(31) ? Math.sin(t * 5) * .015 * (1) : 0; const lf = now(t, A(20), A(22)) ? [0, 1, 2, 3].map(i => .45 * Math.max(0, Math.sin(t * 9 + i * PI / 2)) * (1 - ss((t - A(21) - .4) / .4))) : null; M[0].set(H, { boxy, ski: t < A(33) - .05 ? 0 : ski, lift: lf }); M[0].slim.scale.set(1, boxy ? 1 : now(t, A(24), A(25)) ? mor : 1, 1); M[0].wm.color.set(nt ? '#ffc766' : '#fff0b8');
    if (row) { [[1, 6.2], [2, 12.4], [3, -5.9], [4, -11.8]].forEach(([i, x]) => { M[i].position.set(stx(t) + x - (dusk ? 5 : 0), 0, dusk ? 0 : 0); M[i].set(1.9, { ski: 1 }); M[i].wm.color.set('#fff0b8'); }); if (dusk) { M[0].position.x = stx(t); [[1, -6.2], [2, -12.4], [3, -18.4], [4, -24.4]].forEach(([i, x]) => M[i].position.x = stx(t) + x); } } }
  // drift behind the boxy hull
  const dk = now(t, A(23) - .1, A(24) + .6) ? ss((t - A(23)) / 1.6) * (1 - ss((t - A(24) - .1) / .5)) : 0; drift.visible = dk > .02; drift.position.set(1.4, -.2, 0); drift.scale.set(4.6 * (.6 + .4 * dk), 2.9 * dk, 3.4);
  pole.visible = now(t, A(17) - .12, A(22) - .12); pole.position.set(-2.2, 0, 3.0);
  // sea
  E.shelf.visible = sea; if (sea) { const a = E.sea.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) a[i + 1] = Math.sin(a[i] * .22 + t * 1.2) * .35 + Math.cos(E.seaP[i + 2] * .26 + t) * .35; E.sea.geometry.attributes.position.needsUpdate = true; E.sea.geometry.computeVertexNormals(); const mv = (t - A(28)) * .35, br = sg(t, A(31) + .35, A(32)); E.shelf.position.x = mv - 1; const bt = Math.max(0, t - A(31) - .35); E.berg.position.set(7.5 + bt * 3.0, -5.25 - Math.sin(Math.min(bt, 1.2) * 2) * 1.1, 0); E.berg.rotation.z = -.16 * ss(bt / 1.0) + (bt ? Math.sin(t * 2) * .02 : 0); M[0].position.x += mv; }
  crackG.visible = now(t, A(37) - .1, A(43) - .12); crackG.position.set(0, .05, -13); crackG.scale.set(1, 1, .6 + 1.2 * ss((t - A(41)) / 1.6));
  // dozer + rope
  DZ.visible = now(t, A(34) - .1, A(36) - .12) || !!dusk; if (DZ.visible) { DZ.position.set(dzx(t), .04 + hop(t, 14, .03), 0); DZ.tr.forEach(w => w.rotation.z = -t * 5); const a = [stx(t) + 1.77 + .9, .35, 1.0], b = [dzx(t) - 1.3, .9, 0], v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(); rope.visible = true; rope.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); rope.scale.y = l; rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); } else rope.visible = false;
  // penguins
  PG.forEach(p => p.visible = false); const f = i => .25 + .5 * Math.abs(Math.sin(t * 8 + i)), pp = (i, x, z, ry = 0, y = 0, h = .15) => PG[i].pose(x, y + hop(t + i * .37, 6, h), z, ry, f(i), Math.sin(t * 6 + i) * .06);
  if (t < A(2) - .1) { pp(0, -2.3, 3.8, .3); pp(1, -1.6, 4.5, .1); pp(2, 2.9, 3.6, -.4); } else if (hook) { pp(0, -2.5, 3.8, .3, S, .3); pp(1, 2.8, 3.8, -.3, S, .3); }
  if (now(t, A(3) - .12, A(8) - .12)) { pp(0, -2.6, 3.6, .4); pp(1, -3.3, 2.8, .7); } if (now(t, A(11), A(13) - .12)) pp(0, 1.4, -.5, 0, S); if (now(t, A(15) - .1, A(16) + .1)) pp(0, 1.4, 0, 0, S);
  if (now(t, A(17), A(22) - .12)) pp(0, -3.2, 3.6, .5, y0); if (sea) { PG[1].pose(E.shelf.position.x + E.berg.position.x + 1 + 0, 0 + (E.berg.position.y + 5.25) + hop(t, 7, .3), 6, .5, 1.4); PG[1].scale.setScalar(1.8); } else PG[1].scale.setScalar(1); if (now(t, A(34), A(36) - .12) || dusk) for (let i = 0; i < 3; i++) pp(i, stx(t) - (dusk ? -4.4 : 3.6) - i * .9, 3.2 + (i % 2) * .5, PI / 2, 0, .2); if (now(t, A(37), A(39) - .1)) { pp(0, 14.0, 4.6, .8); pp(2, 13.2, 5.4, .8); } if (t >= A(50) - .12) { pp(0, -1.9, 2.8, .25); pp(1, -2.6, 1.6, .3); pp(2, 1.9, 2.8, -.25); pp(3, 2.6, 1.6, -.3);  } if (nt) PG[3].pose(1.3, 4.72, 1.0, .1, .15);
  if (t >= A(50) - .12) M[0].position.z = -8;
  // flakes, wind
  const big = cut ? 1 : 1; for (let i = 0; i < 420; i++) { const R = 24, sp = 1.6 + hash(i + 3) * 1.6, fast = hook && t > A(2) - .1 || cut ? 2.2 : 1, y = ((hash(i + 1) * 16 - t * sp * fast) % 16 + 16) % 16, x = ((hash(i) * R + t * (.6 + (now(t, A(22) - .1, A(27)) ? 6 : 0)) + Math.sin(t + i)) % R + R) % R - R / 2 + cam.position.x * .6, z = hash(i + 2) * 16 - 8 + Math.min(4, cam.position.z * .3); const bad = cut && y + 0 < S && z < 2.4; put(E.fl, i, x, (cut ? S * .0 : 0) + y, z, bad || sea && i % 2 ? .001 : .6 + hash(i + 5) * 1.0); } E.fl.instanceMatrix.needsUpdate = true;
  const wind = now(t, A(23) - .1, A(27) - .12); E.wi.visible = wind; if (wind) { for (let i = 0; i < 60; i++) { const u = ((t * 1.1 + hash(i)) % 1), x = lerp(-9, 9, u), z = 1.9 - hash(i + 4) * 3.6; let y = .25 + hash(i + 8) * 5.4; if (!boxy) { if (y > 1.3 && y < 3.3) y = y < 2.4 ? 1.4 : 5.2; const dip = Math.exp(-(x * x) / 14); if (y < 1.6) y = lerp(y, y * .75, dip); } const stop = boxy && y > 1.6 && y < 4.4 && x > -3.2; put(E.wi, i, x, y, boxy ? 2.6 + z * .4 : y < 1.6 ? z : 2.4, stop ? .001 : Math.sin(u * PI) + .01, 0, Math.sin(u * PI) * 1.2 + .01); } E.wi.instanceMatrix.needsUpdate = true; }
  cup.visible = !!nt; cup.position.set(.12, 5.62, 1.72);
  const bp2 = beav(t); if (sea) bp2.x += E.shelf.position.x + 1 - 1; BV.pose(bp2); BV.zb.visible = false;
}
function over(t) { begin();
  if (t < A(1)) { txt('RUMAH DI ANTARTIKA', 540, 190, 98, { c: '#fff', max: 980 }); txt('masalahnya bukan dingin', 540, 300, 70, { c: '#ffd93b', max: 940 }); }
  else if (t < A(2) - .1) { txt('BRRRR...', 540, 230, 150, { c: '#9fe2ff', k: back((t - A(1)) / .25), rot: Math.sin(t * 40) * .01 }); }
  else if (t < A(3) - .12) txt('DITELAN SALJU!', 540, 230, 128, { c: '#ff5a5a', k: back((t - A(2)) / .25), max: 980 });
  if (now(t, A(6), A(8) - .12)) txt('TAHUN 1', 540, 230, 140, { c: '#fff', k: back((t - A(6)) / .25) });
  if (now(t, A(11) - .1, A(12))) { const y = 1 + Math.round(9 * ss((t - A(11)) / 1.4)); txt('TAHUN ' + y, 540, 230, 140, { c: '#ffd93b' }); }
  if (now(t, A(12) - .3, A(13) - .12)) { const S = SNOW(t), a = proj(4.6, 0, 2.2), b = proj(4.6, S, 2.2); dim(a, b, '12–15 M', ss((t - A(12) + .3) / .8), { dx: -10, dy: 0, size: 84 }); }
  if (now(t, A(36) - .12, A(37) - .1)) txt('NGACO?', 540, 230, 150, { c: '#ffd93b', k: back((t - A(36)) / .25) });
  if (now(t, A(41) - .15, A(43) - .12)) { txt('PINDAH 23 KM', 540, 230, 124, { c: '#ffd93b', k: back((t - A(41) + .15) / .25), max: 960 }); txt('tahun 2017', 540, 340, 68, { k: back((t - A(41)) / .3) }); }
  if (now(t, A(43) - .1, A(46) - .12)) txt('RUMAH YANG BISA PERGI', 540, 220, 92, { c: '#fff', k: back((t - A(44)) / .3), max: 980 });
  if (now(t, A(46) - .12, A(50) - .12)) { txt('BERANI TINGGAL', 540, 190, 110, { c: '#fff', max: 960 }); txt('DI SINI SEMUSIM?', 540, 305, 110, { c: '#ffd93b', max: 960 }); }
  if (t >= A(50) - .12) { txt('GABUT PRODUKTIF', 540, 170, 112, { c: '#ffd93b', max: 980 }); ['Like', 'Komen', 'Share', 'Subscribe'].forEach((s, i) => { const k = back((t - A(50) - i * .1) / .35), a = [A(50) + .75, A(50) + 1.05, A(50) + 1.4, A(51) + .3][i]; if (k > 0) icon(i, 540 + (i - 1.5) * 238, 390, k * (1 + .25 * hit(t, a, 6)), s); }); }
  chip(t); subs(t); }
window.DUR = DUR; window.render = t => { frame(t); r.render(scene, cam); over(t); };
Promise.all([document.fonts.load('800 80px Baloo')]).then(() => { window.render(0); window.READY = true; });
