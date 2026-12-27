import { P as PH, L, DUR } from './data3.js';
import { THREE, beaver, basic } from './kit.js';
import { hud } from './hud.js';
import { rumah, air, tanah, latar, awan, karung, tiang, drum, beton, pandu, cincin, selang, kapal, belanda } from './kampung.js';
import { clamp, lerp, ss, eo, back, hash, vnoise } from '/core/lib.js';
const W = innerWidth, H = innerHeight, PI = Math.PI, now = (t, a, b) => t >= a && t < b, hit = (t, a, k = 5) => t < a ? 0 : Math.exp(-(t - a) * k), sg = (t, a, b) => clamp((t - a) / (b - a));
const w = (l, s) => { for (const p of PH) if (p.l === l) { const j = p.s.toLowerCase().indexOf(s.toLowerCase()); if (j >= 0) return p.a + (p.b - p.a) * j / p.s.length; } console.error('at?', l, s); return L[l][0]; }, S = i => i < L.length ? L[i][0] - .12 : DUR;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('g'), antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W / H, .1, 300), sky = [new THREE.Color('#8fd3f7'), new THREE.Color('#a3b9ca')]; scene.background = new THREE.Color(); scene.fog = new THREE.Fog('#8fd3f7', 22, 46);
const hemi = new THREE.HemisphereLight('#ffffff', '#9ab58a', 1.7), sun = new THREE.DirectionalLight('#fff3dc', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 12, bottom: -5, near: 1, far: 60 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; sun.position.set(6, 11, 12); sun.target.position.set(0, 1.5, 0); scene.add(hemi, sun, sun.target);
tanah(scene); const LT = latar(scene), AW = awan(scene), HS = new THREE.Group(); scene.add(HS); rumah(HS); const KR = karung(scene), TG = tiang(HS), DR = drum(HS), BT = beton(HS), PD = pandu(scene), CN = cincin(HS), P1 = selang(scene, '#ff5a4a', .1), P2 = selang(scene, '#ffd34d', .055), KP = kapal(scene), NL = belanda(scene), AR = air(scene), BV = beaver(scene);
const D = new THREE.Object3D(), inst = (g, m, n) => { const x = new THREE.InstancedMesh(g, m, n); x.frustumCulled = false; scene.add(x); return x; }, rain = inst(new THREE.CapsuleGeometry(.018, .55, 2, 5), basic('#dff2ff', .6), 260), bocor = inst(new THREE.SphereGeometry(.09, 10, 8), new THREE.MeshStandardMaterial({ color: '#6fc0d4', roughness: .2 }), 60);
const T = { gim: w(0, 'Gimana') - .1, nga: w(0, 'bisa') - .1, kar: w(1, 'tumpuk') - .1, nye: w(1, 'Airnya') - .1, gag: w(1, 'Gagal') - .1, tia: w(2, 'rumahnya') - .1, ama: w(2, 'Aman') - .1, sam: w(2, 'Sampai') - .1, dru: w(3, 'taruh') - .1, nai: w(3, 'Airnya') - .1, has: w(3, 'Berhasil') - .1, han: w(4, 'Rumahnya') - .1, ike: w(5, 'Rumahnya') - .1, cum: w(5, 'jadi') - .1, bet: w(6, 'kotak') - .1, tap: w(6, 'tapi') - .1, kap: w(6, 'Sama') - .1, len: w(7, 'dibikin') - .1, jad: w(7, 'Jadi') - .1, ngg: w(7, 'nggak') - .1, ban: w(8, 'Banjir') - .1, bel: w(9, 'di Belanda') - .1, tig: w(9, '32') - .1 };
const CH = [[T.gag, S(2), 'GAGAL!', 0], [T.ama, T.sam, 'AMAN!', 1], [T.sam + .5, S(3), 'KELELEP LAGI!', 0], [T.has, S(4), 'BERHASIL!', 1], [T.han, S(5), 'HANYUT!', 0], [T.cum, S(6), 'CUMA NAIK-TURUN', 1], [T.ngg, S(8), 'NGGAK PUTUS', 1]];
const { txt, subs, chip, icon, begin, g } = hud(PH, DUR, cam, CH);
// water level over time
const WL = [[0, .75], [T.gim, 1.0], [S(1) - .05, 1.5], [S(1), -.3], [T.kar + .6, -.3], [T.nye, .95], [S(2) - .05, 1.15], [S(2), -.5], [T.tia + .9, -.4], [T.ama, 1.1], [T.sam, 1.2], [S(3) - .05, 3.1], [S(3), -.5], [T.nai, -.5], [T.has + .2, 1.7], [S(4), 1.75], [S(5) - .05, 1.8], [S(5), 1.0], [T.cum, 1.1], [T.cum + 1.0, 2.6], [S(6) - .05, 1.0], [S(6), .9], [T.tap, .95], [S(7) - .05, 1.5], [S(7), -.5], [T.jad - .2, -.5], [S(8) - .4, 2.2], [S(8), -.5], [T.ban - .1, -.5], [S(9) - .1, 2.2], [S(9), .9], [S(10) - .05, 1.0], [S(10), 1.0], [DUR, 1.2]];
const wl = t => { let i = 0; while (i < WL.length - 1 && WL[i + 1][0] <= t) i++; const a = WL[i], b = WL[Math.min(i + 1, WL.length - 1)]; return a === b ? a[1] : lerp(a[1], b[1], ss((t - a[0]) / (b[0] - a[0]))); };
const bob = t => Math.sin(t * 2.1) * .07, apung = (t, lo = 1.0) => { const y = wl(t); return y > lo - .75 ? Math.max(lo, y + .3 + bob(t)) : lo; };
const hy = t => t < T.nga ? .12 : t < S(1) ? Math.max(.12, lerp(.12, wl(t) - .1 + bob(t), ss((t - T.nga) / .5))) : t < S(2) ? .12 : t < S(3) ? lerp(.12, 2.1, back(sg(t, T.tia, T.tia + .5), 1.2)) : t < S(4) ? (t < T.dru ? .12 : lerp(.12, 1.0, back(sg(t, T.dru, T.dru + .4))) + Math.max(0, apung(t) - 1.0)) : t < S(9) ? apung(t) : apung(t);
const SH = [[0, [3.2, 4.2, 13.4, 0, 2.4, 0], [2.0, 4.0, 12.8, 0, 2.5, 0]], [T.gim, [-2.4, 4.4, 13.0, 0, 2.8, 0], [-1.2, 4.4, 12.6, 0, 3.0, 0]],
  [S(1), [1.6, 4.6, 13.6, 0, 1.9, 0], [.8, 4.2, 13.0, 0, 1.9, 0]], [T.nye, [-3.0, 5.6, 12.8, 0, 2.3, .4], [-2.2, 5.4, 12.2, 0, 2.3, .4]], [S(2), [2.8, 3.6, 14.4, 0, 2.9, 0], [1.6, 3.6, 14.0, 0, 3.0, 0]], [T.sam, [-1.6, 4.6, 14.4, 0, 3.4, 0], [-.6, 4.8, 14.0, 0, 3.6, 0]],
  [S(3), [2.4, 3.2, 13.8, 0, 2.4, 0], [1.4, 3.2, 13.4, 0, 2.4, 0]], [T.nai, [-2.0, 3.6, 14.2, 0, 2.8, 0], [-1.0, 3.8, 14.0, 0, 3.1, 0]], [S(4), [0, 4.4, 14.6, .2, 3.2, 0], [.8, 4.4, 15.2, 1.0, 3.2, 0]],
  [S(5), [3.0, 4.2, 14.8, 0, 3.2, 0], [2.0, 4.0, 14.4, 0, 3.2, 0]], [T.cum, [-2.0, 4.4, 14.8, 0, 3.5, 0], [-1.2, 4.4, 14.6, 0, 3.5, 0]], [S(6), [2.2, 3.4, 14.2, 0, 3.0, 0], [1.4, 3.2, 13.4, 0, 2.9, 0]], [T.kap, [-1.0, 4.0, 15.0, .2, 2.9, 0], [0, 4.0, 14.8, .2, 2.9, 0]],
  [S(7), [2.0, 3.2, 14.0, 0, 2.6, 0], [1.4, 3.0, 13.2, 0, 2.5, 0]], [T.jad, [3.0, 3.6, 13.4, .3, 2.6, 0], [2.4, 3.8, 13.4, .3, 3.0, 0]], [S(8), [-2.2, 3.6, 13.8, 0, 2.6, 0], [-1.6, 3.6, 13.6, 0, 2.6, 0]], [T.ban, [-1.6, 3.6, 13.6, 0, 2.6, 0], [-.8, 4.0, 13.8, 0, 3.3, 0]],
  [S(9), [-7.5, 5.2, 13.5, -3.6, 2.6, 0], [4.5, 5.6, 15, 1.4, 2.8, 0]], [S(10), [1.6, 4.0, 13.8, 0, 3.0, 0], [.6, 4.0, 13.4, 0, 3.0, 0]], [S(11), [-1.4, 4.2, 14.2, 0, 3.6, 0], [0, 4.2, 13.8, 0, 3.6, 0]]];
const shk = t => (now(t, T.sam + .4, S(3)) ? .08 : 0) + .3 * hit(t, T.gag, 6) + (now(t, T.han, S(5)) ? .08 : 0);
function camera(t) { let i = SH.length - 1; while (SH[i][0] > t) i--; const s = SH[i], e = i + 1 < SH.length ? SH[i + 1][0] : DUR, u = (t - s[0]) / (e - s[0]), k = u * .5 + ss(u) * .5, c = s[1].map((a, j) => lerp(a, s[2][j], k)), q = shk(t); c[0] += q * (vnoise(t * 21) - .5); c[1] += q * (vnoise(t * 23 + 9) - .5); const up = t < S(9) || t >= S(10) ? .3 + Math.max(0, hy(t) - .9) * .45 : .3; cam.position.set(c[0], c[1] + up, c[2] * 1.2); cam.lookAt(c[3], c[4] + up, c[5]); cam.setViewOffset(1080, 1920, 0, 120, 1080, 1920); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
const hx = t => now(t, S(4), S(5)) ? 1.2 * Math.pow(Math.max(0, t - S(4)), 1.6) * .55 : 0;
function act(t) { const q = Math.sin(t * 9), y = hy(t), top = y + 3.85, o = { sq: 0, eye: ((t * .37 + .5) % 1) < .035 ? .1 : 1, mouth: .25, s: 1.3 }, pan = { eye: 1.35, mouth: .9, aR: [.2, 2.5 + q * .4], aL: [.2, 2.5 - q * .4], legs: [-1.2, -1.2] };
  if (t < T.gim) return { ...o, ...pan, x: 0, y: top - .3, z: .5 };
  if (t < S(1)) return { ...o, x: 0, y: top - .3, z: .5, legs: [-1.2, -1.2], aR: [2.1, -.4], aL: [.4, .5], look: [.4, .8], head: [-.1, 0, .14], brow: 1.3, ...(t > T.nga + .4 ? { aR: [.3, 2.4 + q * .2], aL: [.3, 2.4 - q * .2], mouth: .8 } : {}) };
  if (t < T.nye) return { ...o, x: -1.9, y: .22, z: 3.6, ry: .4, aR: [1.3 + .5 * Math.sin(t * 7), .2], aL: [1.3 - .5 * Math.sin(t * 7), .2], sq: .05 * Math.sin(t * 14), look: [.6, -.3], mouth: .3 };
  if (t < S(2)) return { ...o, ...pan, x: 0, y: top - .3, z: .5, look: [0, -.8], legs: [-1.2, -1.2] };
  if (t < T.ama) return { ...o, x: -2.55, y: .22, z: 2.2, ry: .5, aR: [2.2, .5], aL: [.3, .4], look: [.6, .7], brow: 1 };
  if (t < T.sam) return { ...o, x: 0, y: top - .3, z: .5, legs: [-1.2, -1.2], aR: [.3, 2.4 + q * .2], aL: [.8, -.4], mouth: .7, brow: 1 };
  if (t < S(3)) return { ...o, ...pan, x: 0, y: top - .3, z: .5, look: [0, -.8] };
  if (t < T.nai) return { ...o, x: -2.6, y: .22, z: 2.2, ry: .5, aR: [1.8, .5], aL: [.3, 2.2], mouth: .7, brow: 1.2 };
  if (t < S(4)) return { ...o, x: 0, y: top - .3, z: .5, legs: [-1.2, -1.2], aR: [.3, 2.4 + q * .25], aL: [.3, 2.4 - q * .25], mouth: .85, brow: 1.2 };
  if (t < S(5)) return { ...o, ...pan, x: hx(t), y: top - .3, z: .5, ry: hx(t) * .15, look: [t < T.han ? Math.sin(t * 5) : 0, -.4] };
  if (t < T.cum) return { ...o, x: 0, y: top - .3, z: .5, legs: [-1.2, -1.2], aR: [.4, 1.5], aL: [.4, 1.5], mouth: .4, brow: 1, look: [Math.sin(t * 2), -.2] };
  if (t < S(6)) return { ...o, x: 0, y: top - .3, z: .5, legs: [-1.2, -1.2], aR: [.3, 2.4 + q * .2], aL: [.3, 2.4 - q * .2], mouth: .8, brow: 1.2 };
  if (t < S(7)) return { ...o, x: 0, y: top - .3, z: .5, legs: [-1.2, -1.2], aR: [.7, .8], aL: [2.0, .2], look: t > T.kap ? [.9, -.3] : [0, -.7], mouth: .4, brow: 1 };
  if (t < T.jad) return { ...o, x: -2.4, y: .22, z: 2.2, ry: .6, aR: [1.5, .4], aL: [.3, .4], look: [.8, 0], mouth: .5 };
  if (t < S(8)) return { ...o, x: 0, y: top - .3, z: .5, legs: [-1.2, -1.2], aR: [.3, 2.3 + q * .2], aL: [.6, -.3], mouth: .7, brow: 1 };
  if (t < T.ban) return { ...o, x: 2.2, y: .22, z: 2.4, ry: -.4, aR: [.8, -.45], aL: [.8, -.45], mouth: .2, eye: .6 };
  if (t < S(9)) return { ...o, x: 0, y: top - .3, z: .5, legs: [-1.2, -1.2], aR: [.8, -.45], aL: [.8, -.45], mouth: .2, eye: .6 };
  if (t < S(10)) return { ...o, vis: false };
  if (t < S(11)) return { ...o, x: 0, y: top - .3, z: .5, legs: [-1.2, -1.2], aR: [.4, 1.4 + q * .1], aL: [.4, 1.4 - q * .1], mouth: .3 + .25 * Math.abs(Math.sin(t * 9)), brow: 1.2 };
  return { ...o, x: 0, y: top - .3, z: .5, legs: [-1.2, -1.2], aR: [.3, 2.5 + q * .25], aL: [.3, 2.5 - q * .25], mouth: .55 + .25 * Math.sin(t * 13), brow: 1 }; }
const off = (m, i) => { D.scale.setScalar(.0001); D.position.set(0, -500, 0); D.updateMatrix(); m.setMatrixAt(i, D.matrix); };
const act2 = t => { const o = act(t); if (o.legs && o.legs[0] < -1) o.s = 1.05; return o; };
function frame(t) { camera(t); const lv = wl(t), y = hy(t), nl = now(t, S(9), S(10)), wet = nl || t >= S(10) ? 0 : clamp((lv + .3) / .9), c = sky[0].clone().lerp(sky[1], wet); scene.background.copy(c); scene.fog.color.copy(c); hemi.intensity = lerp(1.7, 1.75, wet); sun.intensity = lerp(2.3, 1.7, wet);
  AW.position.x = Math.sin(t * .1) * 1.5; LT.visible = !nl; NL.visible = nl; HS.visible = !nl; HS.position.set(hx(t), y, 0); const fl = lv > y - 1.1 && t > S(3) || now(t, T.nga, S(1)); HS.rotation.set(fl ? Math.sin(t * 1.7) * .02 : 0, hx(t) * .16, fl ? Math.sin(t * 1.9) * .025 : 0);
  KR.visible = now(t, T.kar, S(2)); if (KR.visible) { const k = back(sg(t, T.kar, T.kar + .4)); KR.scale.set(1, Math.max(.01, k), 1); } TG.visible = now(t, T.tia, S(3)); DR.visible = now(t, T.dru, T.bet); BT.visible = t >= T.bet; const cut = now(t, T.bet, T.kap); BT.f.visible = !cut; BT.in.visible = false; PD.visible = t >= S(5) && !nl; if (PD.visible) PD.scale.y = Math.max(.01, t < S(6) ? back(sg(t, S(5) + .1, S(5) + .5), 1.2) : 1); CN.visible = t >= T.ike - .2;
  const pp = now(t, S(7), S(9)); P1.visible = P2.visible = pp; if (pp) { P1.set(1.15, -.1, 1.75, y); P2.set(.55, -.1, 1.85, y); }
  KP.visible = now(t, T.kap, S(7)); if (KP.visible) { KP.position.set(lerp(-4.6, 3.2, (t - T.kap) / (S(7) - T.kap)), lv + .15 + bob(t + 1), 4.2); KP.rotation.z = Math.sin(t * 2) * .05; KP.scale.setScalar(.62); }
  if (nl) { NL.h.forEach((h, i) => { h.position.y = lv + .32 + Math.sin(t * 1.8 + i) * .06; h.rotation.z = Math.sin(t * 1.6 + i * 2) * .015; }); NL.k.rotation.z = t * .9; }
  AR.set(lv, t, nl ? .6 : 1); AR.material.color.set(nl || t >= S(10) ? '#3f9fd0' : '#b08d5c'); AR.material.opacity = cut ? .5 : .86;
  for (let i = 0; i < 260; i++) { if (wet > .4 && i < 260 * wet) { D.position.set((hash(i) - .5) * 14, 11 - ((t * 15 + hash(i + 9) * 14) % 14), -4 + hash(i + 3) * 11); D.rotation.set(0, 0, .12); D.scale.setScalar(1); D.updateMatrix(); rain.setMatrixAt(i, D.matrix); } else off(rain, i); } rain.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < 60; i++) { if (now(t, T.nye + .3, S(2))) { const q = (t * 1.5 + hash(i)) % 1, s = i % 5; D.position.set(-1.9 + s * .95, .35 + q * .5 - q * q * .6, 2.0 - q * .75); D.scale.setScalar(.7 + hash(i)); D.rotation.set(0, 0, 0); D.updateMatrix(); bocor.setMatrixAt(i, D.matrix); } else off(bocor, i); } bocor.instanceMatrix.needsUpdate = true;
  BV.pose(act2(t)); BV.zb.visible = false; }
const pop = (t, a) => back((t - a) / .25), Y = '#ffd93b';
function over(t) { begin();
  if (t < T.gim) { txt('TIAP TAHUN', 540, 180, 118); txt('KEBANJIRAN?!', 540, 305, 124, { c: Y, max: 960 }); } else if (t < S(1)) { txt('GIMANA KALAU', 540, 180, 104); txt('RUMAHNYA NGAMBANG?', 540, 300, 100, { c: Y, max: 980, k: pop(t, T.gim) }); }
  if (now(t, S(1), T.nye)) txt('KARUNG PASIR', 540, 235, 120, { k: pop(t, S(1)) }); if (now(t, T.nye, T.gag)) txt('BOCOR DARI BAWAH', 540, 235, 100, { c: Y, max: 960, k: pop(t, T.nye) });
  if (now(t, S(2), T.ama)) txt('PAKAI TIANG', 540, 235, 124, { k: pop(t, S(2)) }); if (now(t, S(3), T.dru)) txt('IDE GILA', 540, 235, 140, { c: Y, k: pop(t, S(3)) }); if (now(t, T.dru, T.has)) txt('DI ATAS DRUM', 540, 235, 124, { k: pop(t, T.dru) }); if (now(t, S(4), T.han)) txt('EH...', 540, 235, 150, { c: Y });
  if (now(t, S(5), T.cum)) txt('TIANG PEMANDU', 540, 235, 116, { k: pop(t, S(5)) }); if (now(t, S(6), T.tap)) { txt('KOTAK BETON', 540, 180, 114); if (t > T.bet) txt('KOSONG', 540, 305, 124, { c: Y, k: pop(t, T.bet + .3) }); } if (now(t, T.tap, T.kap)) txt('TETAP NGAMBANG', 540, 235, 108, { c: Y, k: pop(t, T.tap) }); if (now(t, T.kap, S(7))) txt('KAYAK KAPAL', 540, 235, 122, { k: pop(t, T.kap) });
  if (now(t, S(7), T.ngg)) txt('PIPA & KABEL LENTUR', 540, 235, 98, { max: 960, k: pop(t, S(7)) }); if (now(t, S(8), T.ban)) txt('KERING: DUDUK', 540, 235, 112, { k: pop(t, S(8)) }); if (now(t, T.ban, S(9))) txt('BANJIR: NGAMBANG', 540, 235, 104, { c: Y, max: 960, k: pop(t, T.ban) });
  if (now(t, S(9), S(10))) { txt('BENERAN ADA!', 540, 180, 116); if (t > T.bel) txt(t < T.tig ? 'DI BELANDA' : '32 RUMAH', 540, 305, 120, { c: Y, k: pop(t, t < T.tig ? T.bel : T.tig) }); } if (now(t, S(10), S(11))) { txt('LU MAU TINGGAL', 540, 180, 108); txt('DI SINI?', 540, 305, 130, { c: Y }); }
  if (t >= S(11)) { txt('GABUT PRODUKTIF', 540, 160, 112, { c: Y, max: 980 }); ['Like', 'Komen', 'Share', 'Follow', 'Subscribe'].forEach((s, i) => { const k = back((t - S(11) - i * .08) / .3), a = w(11, s) - .08; if (k > 0) icon(i, 540 + (i - 2) * 200, 360, .88 * k * (1 + .25 * hit(t, a, 6)), s); }); }
  chip(t); subs(t); }
window.DUR = DUR; window.render = t => { frame(t); r.render(scene, cam); over(t); };
document.fonts.load('800 80px Baloo').then(() => { window.render(0); window.READY = true; });
