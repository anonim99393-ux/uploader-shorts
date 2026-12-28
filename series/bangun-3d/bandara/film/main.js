import { P as PH, L, DUR } from './data3.js';
import { THREE, beaver, mesh, paint, vmat, basic, at } from './kit.js';
import { hud } from './hud.js';
import { air, kota, dasar, gundukan, tetrapod, tembok, pulau, terminal, dongkrak, pesawat, jembatan, rumah2, spons, awan } from './laut.js';
import { clamp, lerp, ss, eo, back, hash, vnoise } from '/core/lib.js';
const W = innerWidth, H = innerHeight, PI = Math.PI, now = (t, a, b) => t >= a && t < b, hit = (t, a, k = 5) => t < a ? 0 : Math.exp(-(t - a) * k), sg = (t, a, b) => clamp((t - a) / (b - a));
const w = (l, s) => { for (const p of PH) if (p.l === l) { const j = p.s.toLowerCase().indexOf(s.toLowerCase()); if (j >= 0) return p.a + (p.b - p.a) * j / p.s.length; } console.error('at?', l, s); return L[l][0]; }, S = i => i < L.length ? L[i][0] - .12 : DUR;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('g'), antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W / H, .1, 300); scene.background = new THREE.Color('#8fd3f7'); scene.fog = new THREE.Fog('#8fd3f7', 26, 52);
const hemi = new THREE.HemisphereLight('#ffffff', '#9cc4d8', 1.75), sun = new THREE.DirectionalLight('#fff3dc', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 12, bottom: -7, near: 1, far: 60 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; sun.position.set(7, 12, 12); sun.target.position.set(0, .5, 0); scene.add(hemi, sun, sun.target);
const WX = 8.4, DZ = 4.8;
const AW = awan(scene), KT = kota(scene), DS = dasar(scene), GD = gundukan(scene), TB = tembok(scene, WX, DZ), PL = pulau(scene, WX - .9, DZ - .9), TM = terminal(PL), PS = pesawat(scene), JB = jembatan(scene), RM = rumah2(scene), SP = spons(scene), DJ = dongkrak(scene), T1 = tetrapod(scene, 1.7), AR = air(scene), BV = beaver(scene);
const raft = mesh([at(paint(new THREE.BoxGeometry(1.7, .28, 1.4), '#c98f5a'), 0, 0, 0), at(paint(new THREE.BoxGeometry(1.72, .06, .12), '#8a5a34'), 0, .15, .4), at(paint(new THREE.BoxGeometry(1.72, .06, .12), '#8a5a34'), 0, .15, -.4)]); scene.add(raft);
const D = new THREE.Object3D(), inst = (g, m, n) => { const x = new THREE.InstancedMesh(g, m, n); x.frustumCulled = false; scene.add(x); return x; }, tnh = inst(new THREE.DodecahedronGeometry(.2), new THREE.MeshStandardMaterial({ color: '#a8784a', roughness: .9 }), 90);
const GN = [0, 1, 2].map(i => { const m = mesh([at(paint(new THREE.ConeGeometry(1.5, 2.7, 8), '#5f9a5a'), 0, 1.35, 0), at(paint(new THREE.ConeGeometry(.45, .8, 8), '#ffffff'), 0, 2.32, 0)], vmat({ flatShading: true })); scene.add(m); return m; });
const T = { gim: w(0, 'Gimana') - .1, ten: w(0, 'dibangun') - .1, omb: w(1, 'Ombaknya') - .1, gag: w(1, 'Gagal') - .1, bet: w(2, 'sama') - .1, mec: w(2, 'buat') - .1, tig: w(3, '3') - .1, kok: w(4, 'Eh') - .1, lem: w(4, 'Dasar') - .1, rum: w(5, 'Setinggi') - .1, tur: w(6, 'Turun') - .1, don: w(6, 'Dongkrak') - .1, gan: w(6, 'terus') - .1, kan: w(7, 'Namanya') - .1, buk: w(7, 'Dibukanya') - .1, pel: w(8, 'tapi') - .1, pes: w(8, 'Dan') - .1 };
const CH = [[T.gag, S(2), 'GAGAL!', 0], [T.mec, S(3), 'OMBAKNYA PECAH', 1], [T.lem, S(5), 'DASARNYA LEMBEK', 0], [T.gan, S(7), 'RATA LAGI!', 1], [T.pes, S(9), 'TETAP JALAN', 1]];
const { txt, subs, chip, icon, begin, g, proj, dim } = hud(PH, DUR, cam, CH);
const fl = (t, a = .1) => Math.sin(t * 1.7) * a;
// island top height: fills in line 3, then sinks
const py = t => t < S(3) ? -3 : t < S(4) ? lerp(-3, 1.0, ss((t - S(3) - .3) / 3)) : t < T.kok ? 1.0 : t < S(6) ? lerp(1.0, .28, ss((t - T.kok) / 5)) : t < S(8) ? .7 : lerp(.7, .55, sg(t, S(8), S(9)));
const isl = t => t >= S(3) && !now(t, S(6), S(7));
const SH = [[0, [2.2, 5.2, 17, 0, 3.2, -1], [1.0, 5.0, 16, 0, 3.2, -1]], [T.gim, [-1.6, 4.2, 14.6, 0, 2.4, 0], [-.6, 4.0, 14, 0, 2.4, 0]],
  [S(1), [2.0, 4.4, 14.6, 0, 1.9, 0], [1.0, 4.2, 14.0, 0, 1.9, 0]], [T.omb, [-1.8, 4.2, 14.4, 0, 1.9, 0], [-.8, 4.2, 14, 0, 1.9, 0]], [S(2), [3.4, 6.4, 15.8, 0, 1.4, 0], [2.0, 6.0, 15.2, 0, 1.4, 0]], [T.bet, [.8, 3.4, 11.0, 0, 2.6, 2], [.2, 3.2, 10.4, 0, 2.6, 2]], [T.mec, [-3.4, 5.6, 15.6, 0, 1.4, 0], [-2.4, 5.4, 15.0, 0, 1.4, 0]],
  [S(3), [2.6, 7.6, 15.6, 0, 1.4, 0], [1.4, 7.2, 15.2, 0, 1.6, 0]], [S(4), [-2.4, 5.0, 15.4, 0, 1.8, 0], [-1.4, 4.8, 15, 0, 1.6, 0]], [T.lem, [1.0, 1.4, 16.4, 0, -.4, 0], [.4, 1.2, 15.8, 0, -.4, 0]],
  [S(5), [2.6, 4.0, 15.6, 0, 1.6, 0], [1.6, 3.8, 15.2, 0, 1.5, 0]], [T.rum, [-1.6, 4.2, 15.0, 0, 2.2, 0], [-.6, 4.0, 14.6, 0, 2.2, 0]], [S(6), [2.4, 3.4, 13.4, 0, 1.9, 0], [1.4, 3.2, 12.6, 0, 1.9, 0]], [T.don, [-1.4, 3.0, 12.4, 0, 1.8, 0], [-.6, 2.8, 11.8, 0, 1.8, 0]],
  [S(7), [5.0, 8.4, 17.6, 0, 1.4, -1], [2.0, 7.4, 16.4, 0, 1.6, -1]], [S(8), [-2.8, 4.6, 16, 0, 2.0, 0], [-1.4, 4.4, 15.4, 0, 2.2, 0]], [T.pes, [1.8, 3.6, 16.4, 0, 3.0, 0], [.8, 3.6, 16, 0, 3.2, 0]], [S(9), [-1.6, 4.4, 14.6, 0, 2.6, 0], [-.6, 4.2, 14, 0, 2.6, 0]], [S(10), [1.4, 4.6, 15.2, 0, 3.4, 0], [0, 4.4, 14.8, 0, 3.4, 0]]];
const shk = t => .3 * hit(t, T.gag, 6) + (now(t, T.omb, T.gag) ? .05 : 0);
function camera(t) { let i = SH.length - 1; while (SH[i][0] > t) i--; const s = SH[i], e = i + 1 < SH.length ? SH[i + 1][0] : DUR, u = (t - s[0]) / (e - s[0]), k = u * .5 + ss(u) * .5, c = s[1].map((a, j) => lerp(a, s[2][j], k)), q = shk(t); c[0] += q * (vnoise(t * 21) - .5); c[1] += q * (vnoise(t * 23 + 9) - .5); cam.position.set(c[0], c[1] + .4, c[2] * 1.06); cam.lookAt(c[3], c[4] + .4, c[5]); cam.setViewOffset(1080, 1920, 0, 120, 1080, 1920); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
function act(t) { const q = Math.sin(t * 9), y = py(t), o = { sq: 0, eye: ((t * .37 + .5) % 1) < .035 ? .1 : 1, mouth: .25, s: 1.3 }, br = { x: -2.05, y: .3 + fl(t), z: 3.6, rz: fl(t, .05), raft: 1 }, wave = { aR: [.3, 2.4 + q * .25], aL: [.3, 2.4 - q * .25], mouth: .8, brow: 1.2 };
  if (t < T.gim) return { ...o, x: 0, y: .42, z: 4.6, aR: [.5, 1.6], aL: [.5, 1.6], look: [Math.sin(t * 3), .8], head: [-.15, Math.sin(t * 1.6) * .3, 0], eye: 1.2, mouth: .5 };
  if (t < S(1)) return { ...o, ...br, x: 0, s: 1.7, aR: [2.0, -.4], aL: [.3, .8], look: [.4, .9], head: [-.1, 0, .14], brow: 1.3 };
  if (t < T.omb) return { ...o, ...br, ry: .5, aR: [1.4 + .5 * q, .2], aL: [1.4 + .5 * q, .2], mouth: .5 };
  if (t < S(2)) return { ...o, ...br, ry: .5, eye: 1.35, mouth: .9, aR: [.2, 2.4 + q * .3], aL: [.2, 2.4 - q * .3], y: .4 + fl(t * 2, .22), rz: fl(t * 2, .16) };
  if (now(t, T.bet, T.mec)) return { ...o, ...br, x: -1.35, z: 4.2, ry: .6, aR: [2.0, .3], aL: [.3, .5], look: [.8, .3] };
  if (t < S(3)) return { ...o, ...br, x: -1.9, z: 4.4, ry: .4, ...(t > T.mec ? wave : { aR: [1.2, .5], aL: [1.2, .5] }) };
  if (t < S(4)) return { ...o, ...br, x: -1.95, z: 4.4, ry: .4, aR: [.4, 1.2 + q * .4], aL: [.4, 1.2 - q * .4], look: [.7, .5], mouth: .6 };
  if (t < T.kok) return { ...o, x: -2.3, y: y + .3, z: 1.4, ...wave };
  if (t < T.lem) return { ...o, x: -2.3, y: y + .3, z: 1.4, eye: 1.35, look: [0, -.9], head: [.2, 0, 0], mouth: .7, aR: [.5, 1.3], aL: [.5, 1.3] };
  if (t < T.rum) return { ...o, x: -2.3, y: y + .3, z: 1.4, eye: 1.35, aR: [.2, 2.5 + q * .4], aL: [.2, 2.5 - q * .4], mouth: .9 };
  if (t < S(6)) return { ...o, x: 2.1, y: y + .3, z: 1.2, ry: -.4, aR: [.3, .5], aL: [2.0, .4], look: [-.8, .7], mouth: .5 };
  if (t < S(7)) { const p = now(t, T.don, T.gan) ? Math.sin(t * 8) * .5 : 0; return { ...o, x: -2.2, y: .3, z: 1.5, ry: .6, aR: [1.2 + p, .2], aL: [1.2 + p, .2], sq: p * .08, look: [.8, 0], mouth: .4, ...(t > T.gan + .9 ? wave : {}) }; }
  if (t < S(8)) return { ...o, x: -2.4, y: y + .3, z: 1.7, s: 1.15, ...wave };
  if (t < S(9)) return { ...o, x: -2.4, y: y + .3, z: 1.7, s: 1.2, look: t > T.pes ? [.6, 1] : [0, -.4], head: t > T.pes ? [-.25, .2, 0] : [0, 0, 0], aR: t > T.pes ? [.3, 2.5 + q * .2] : [.6, -.3], aL: [.6, -.3], mouth: .4 };
  if (t < S(10)) return { ...o, x: 0, y: y + .3, z: 1.8, s: 1.55, aR: [.4, 1.4 + q * .1], aL: [.4, 1.4 - q * .1], mouth: .3 + .25 * Math.abs(q), brow: 1.2 };
  return { ...o, x: 0, y: y + .3, z: 1.8, s: 1.5, aR: [.3, 2.5 + q * .25], aL: [.3, 2.5 - q * .25], mouth: .55 + .25 * Math.sin(t * 13), brow: 1 }; }
const off = (m, i) => { D.scale.setScalar(.0001); D.position.set(0, -500, 0); D.updateMatrix(); m.setMatrixAt(i, D.matrix); };
function frame(t) { camera(t); const y = py(t), is = isl(t), kt = t < T.gim, dj = now(t, S(6), S(7)), cut = now(t, T.lem, S(5)); AW.position.x = Math.sin(t * .1) * 1.5;
  KT.visible = kt; DS.visible = !kt && !dj && !cut; AR.visible = !dj; AR.set(kt ? -.5 : 0, t, now(t, T.omb, S(2)) ? 2.6 : 1); AR.material.opacity = cut ? .2 : .86; if (kt) AR.set(-.9, t);
  GD.visible = now(t, S(1), S(2)); if (GD.visible) { const up = ss((t - S(1) - .5) / 2), dn = ss((t - T.omb - .2) / 1.6), k = up * (1 - dn); GD.position.set(.6, -4.1, 0); GD.scale.set(2.2 + k * .9 + dn * 1.2, Math.max(.05, 5.6 * k), 2.0 + k * .4 + dn); }
  for (let i = 0; i < 90; i++) { const a = now(t, S(1) + .3, T.omb), b = now(t, S(3) + .2, S(4) - .3); if ((a && i < 40) || b) { const q = (t * 1.3 + hash(i)) % 1, sx = b ? (hash(i + 3) - .5) * 6 : .6 + (hash(i + 3) - .5) * 1.4; D.position.set(sx, 7 - q * q * 7, (hash(i + 7) - .5) * (b ? 3 : 1.2)); D.rotation.set(t * 3 + i, i, 0); D.scale.setScalar(.7 + hash(i) * 1.1); D.updateMatrix(); tnh.setMatrixAt(i, D.matrix); } else off(tnh, i); } tnh.instanceMatrix.needsUpdate = true;
  TB.visible = t >= S(2) && !dj; TB.items.forEach(m => { const i = m.userData.i, k = clamp((t - S(2) - .3 - i * .035) / .4); m.position.y = lerp(7, .25, k * k); m.visible = k > 0; m.rotation.y = hash(i) * 6; }); TB.children[TB.children.length - 1].position.y = -3 + 3 * ss((t - S(2)) / 1.4) + .3;
  T1.visible = now(t, T.bet, T.mec); if (T1.visible) { T1.position.set(1.0, 2.7 + fl(t), 3.6); T1.rotation.set(.1, t * .9, 0); }
  PL.visible = is; PL.position.y = y; PL.t.visible = true; PL.r.visible = t > S(4); TM.visible = t >= T.kok - .4 || t >= S(4) + .2; TM.position.set(.2, .32, -.8); TM.scale.setScalar(Math.max(.01, t < S(5) ? back(sg(t, S(4) + .2, S(4) + .6)) : 1));
  GN.forEach((m, i) => { m.visible = now(t, T.tig, S(4)); const k = back(sg(t, T.tig + i * .15, T.tig + i * .15 + .3)), s = 1 - .55 * sg(t, T.tig + .8, S(4)); m.position.set(-3.6 + i * 3.6, .4, -8.2); m.scale.set(1.7 * k, Math.max(.01, 1.7 * k * s), 1.7 * k); });
  SP.visible = cut; if (cut) { const q = ss((t - T.lem) / 2.2); SP.position.set(0, -2.6 - q * .35, .5); SP.scale.set(1 + q * .06, 1 - q * .4, 1); }
  RM.visible = now(t, T.rum, S(6)); if (RM.visible) { const k = back(sg(t, T.rum, T.rum + .35)); RM.position.set(-2.5, y + .1, 1.7); RM.scale.setScalar(Math.max(.01, 1.05 * k)); }
  DJ.visible = dj; if (dj) { const sink = .5 * ss((t - T.tur + .3) / .7), lift = ss((t - T.don - .1) / .9), pl = sg(t, T.gan, T.gan + .7); DJ.position.set(.5, 0, 0); DJ.lantai.position.y = -sink; const ky = -sink + lift * .62 * 1 - (t > T.gan + .9 ? 0 : 0); DJ.kol.position.y = ky; DJ.jak.forEach(j => { j.position.y = -sink; const h = .3 + (ky + sink) * 1; j.p.scale.y = .35 + (ky + sink) * 1.0; j.visible = t > T.don - .3; }); DJ.pel.forEach((m, i) => { const k = clamp((pl - i * .16) / .25); m.visible = k > 0; m.position.set(lerp(3.5, 0, k), -sink + .07 + i * .12, 0); }); }
  JB.visible = t >= S(7); JB.position.set(1.8, .3, -15.4); PS.visible = now(t, S(7), S(10)) || t >= S(10); if (PS.visible) { if (t < S(8)) { PS.position.set(1.6, y + .62, 1.25); PS.rotation.set(0, 0, 0); PS.scale.setScalar(.62); } else if (t < T.pes) { PS.position.set(-1.8 + 0, y + .62, 1.25); PS.scale.setScalar(.62); PS.rotation.set(0, 0, 0); } else { const u = (t - T.pes) / (S(9) - T.pes), k = t >= S(9) ? ((t - S(9)) * .16) % 1 : 0; if (t < S(9)) { PS.position.set(-3.2 + u * u * 9.5, y + .62 + Math.max(0, u - .35) * 7.5, 1.25); PS.rotation.set(0, 0, u > .3 ? .38 : 0); PS.scale.setScalar(.72); } else { PS.position.set(-9 + k * 18, 7.4 + fl(t), -5); PS.rotation.set(0, 0, .06); PS.scale.setScalar(.95); } } }
  const o = act(t); raft.visible = !!o.raft; raft.position.set(o.x || 0, (o.y || 0) - .16, o.z || 0); raft.rotation.set(0, o.ry || 0, o.rz || 0); BV.pose(o); BV.zb.visible = false; }
const pop = (t, a) => back((t - a) / .25), Y = '#ffd93b';
function over(t) { begin();
  if (t < T.gim) { txt('KOTANYA PENUH', 540, 180, 118); txt('GUNUNG DI MANA-MANA', 540, 300, 88, { c: Y, max: 960 }); } else if (t < S(1)) { txt('BANDARA', 540, 180, 130); txt('DI TENGAH LAUT?', 540, 310, 116, { c: Y, max: 960, k: pop(t, T.ten) }); }
  if (now(t, S(1), T.omb)) txt('TUANG TANAH', 540, 235, 126, { k: pop(t, S(1)) }); if (now(t, T.omb, T.gag)) txt('KENA OMBAK...', 540, 235, 116, { c: Y, k: pop(t, T.omb) });
  if (now(t, S(2), T.bet)) txt('BIKIN TEMBOK', 540, 235, 122, { k: pop(t, S(2)) }); if (now(t, T.bet, T.mec)) { txt('TETRAPOD', 540, 180, 126, { c: Y, k: pop(t, T.bet) }); txt('beton kaki empat', 540, 300, 76); }
  if (now(t, S(3), T.tig)) txt('DIISI TANAH', 540, 235, 126, { k: pop(t, S(3)) }); if (now(t, T.tig, S(4))) txt('3 GUNUNG DIKERUK!', 540, 235, 106, { c: Y, max: 960, k: pop(t, T.tig) });
  if (now(t, S(4), T.kok)) txt('PULAU JADI!', 540, 235, 136, { k: pop(t, S(4)) }); if (now(t, T.kok, T.lem)) txt('KOK TURUN?!', 540, 235, 136, { c: Y, k: pop(t, T.kok) });
  if (now(t, S(5), S(6))) { txt('AMBLAS 8 METER+', 540, 180, 110, { c: '#ff8a7a', max: 960, k: pop(t, S(5)) }); if (t > T.rum) txt('= RUMAH 2 LANTAI', 540, 300, 92, { k: pop(t, T.rum) }); }
  if (now(t, S(6), T.don)) txt('TIANG BISA DISETEL', 540, 235, 104, { max: 960, k: pop(t, S(6)) }); if (now(t, T.don, T.gan)) txt('DONGKRAK!', 540, 235, 140, { c: Y, k: pop(t, T.don) });
  if (now(t, S(7), S(8))) { txt(t < T.kan ? 'BENERAN ADA!' : 'BANDARA KANSAI', 540, 180, 114, { max: 960, k: pop(t, t < T.kan ? S(7) : T.kan) }); if (t > T.kan) txt(t < T.buk ? 'JEPANG' : 'DIBUKA 1994', 540, 305, 108, { c: Y, k: pop(t, t < T.buk ? T.kan + .4 : T.buk) }); }
  if (now(t, S(8), T.pes)) { txt('MASIH TURUN', 540, 180, 116); if (t > T.pel) txt('MAKIN PELAN', 540, 305, 110, { c: Y, k: pop(t, T.pel) }); } if (now(t, S(9), S(10))) { txt('BERANI MENDARAT', 540, 180, 104, { max: 960 }); txt('DI SANA?', 540, 305, 130, { c: Y }); }
  if (t >= S(10)) { txt('GABUT PRODUKTIF', 540, 160, 112, { c: Y, max: 980 }); ['Like', 'Komen', 'Share', 'Follow', 'Subscribe'].forEach((s, i) => { const k = back((t - S(10) - i * .08) / .3), a = w(10, s) - .08; if (k > 0) icon(i, 540 + (i - 2) * 200, 360, .88 * k * (1 + .25 * hit(t, a, 6)), s); }); }
  chip(t); subs(t); }
window.DUR = DUR; window.render = t => { frame(t); r.render(scene, cam); over(t); };
document.fonts.load('800 80px Baloo').then(() => { window.render(0); window.READY = true; });
