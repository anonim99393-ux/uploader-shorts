import { P as PH, L, DUR } from './data3.js';
import { THREE, beaver } from './kit.js';
import { hud } from './hud.js';
import * as A from './pisa.js';
import { clamp, lerp, ss, eo, back, hash, vnoise } from '/core/lib.js';
const W = innerWidth, H = innerHeight, PI = Math.PI, now = (t, a, b) => t >= a && t < b, hit = (t, a, k = 5) => t < a ? 0 : Math.exp(-(t - a) * k), sg = (t, a, b) => clamp((t - a) / (b - a)), win = (t, a, b, f = .3) => clamp((t - a) / f) * clamp((b - t) / f);
const w = (l, s) => { for (const p of PH) if (p.l === l) { const j = p.s.toLowerCase().indexOf(s.toLowerCase()); if (j >= 0) return p.a + (p.b - p.a) * j / p.s.length; } console.error('at?', l, s); return L[l][0]; }, S = i => i < L.length ? L[i][0] - .12 : DUR;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('g'), antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W / H, .1, 300);
{ const c = document.createElement('canvas'); c.width = 4; c.height = 512; const x = c.getContext('2d'), q = x.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#4fb4ea'); q.addColorStop(.6, '#bfe8f8'); q.addColorStop(1, '#fdf3d6'); x.fillStyle = q; x.fillRect(0, 0, 4, 512); const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; scene.background = T; }
const hemi = new THREE.HemisphereLight('#eaf6ff', '#a8c48a', 1.8), sun = new THREE.DirectionalLight('#fff3da', 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 13, bottom: -6, near: 1, far: 60 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; sun.position.set(-6, 14, 12); scene.add(hemi, sun, sun.target);
const DN = A.dunia(scene), MN = A.menara(scene), TB = A.timbal(scene), BO = A.bor(scene), PG = A.pagar(scene), BV = beaver(scene);
const T = { lem: w(1, 'Tanah') - .1, mir: w(1, 'jadi') - .1, lan: w(2, 'Lantai') - .1, ben: w(2, 'Hasilnya') - .1, sem: w(3, 'Tahun') - .1, bah: w(3, 'ditutup') - .1, tar: w(4, 'taruh') - .1, tah: w(4, 'Miringnya') - .1, jel: w(4, 'Tapi') - .1, jan: w(5, 'Jangan') - .1, ker: w(6, 'tanahnya') - .1, tin: w(6, 'Tapi') - .1, tur: w(7, 'Tanahnya') - .1, buk: w(8, 'Tahun') - .1, tet: w(9, 'Dan') - .1, ban: w(10, 'Bangunan') - .1 };
const CH = [[T.ben + .15, S(3), 'MALAH BENGKOK!', 0], [T.bah, S(4), 'DITUTUP. BAHAYA!', 0], [T.jel, S(5), 'JELEK BANGET', 0], [T.jan, S(6), 'NGGAK ADA YANG FOTO', 0], [T.buk, S(9), '2001: DIBUKA LAGI', 1], [T.tet, S(10), 'TETEP MIRING', 1]];
const { txt, subs, chip, icon, begin, g, proj, dim } = hud(PH, DUR, cam, CH), Y = '#ffd93b';
const LA = [[0, .17], [S(1) - .01, .17], [S(1), 0], [T.mir, .01], [S(2), .07], [S(3), .08], [S(4), .15], [S(5) - .01, .145], [S(5), .145], [S(5) + .9, 0], [S(6) - .01, 0], [S(6), .145], [T.tur, .14], [S(8), .115], [S(8) + .9, .095], [99, .095]];
const lean = t => { let i = 0; while (i < LA.length - 2 && LA[i + 1][0] <= t) i++; const [a, x] = LA[i], [b, y] = LA[i + 1]; return lerp(x, y, ss(sg(t, a, b))) + (t < S(1) ? Math.sin(t * 5) * .035 : now(t, S(3), S(4)) ? Math.sin(t * 7) * .008 : 0); };
const SH = [[0, [-1.6, 3.2, 17.5, .2, 3.3, 0], [-.6, 3.0, 16.5, .2, 3.3, 0]], [S(1), [1.8, 2.0, 15.5, .2, 1.6, 0], [1.0, 1.8, 14.6, .2, 1.5, 0]], [S(2), [-2.4, 3.8, 18, .2, 3.3, 0], [-1.2, 3.6, 17.4, .2, 3.4, 0]], [S(3), [1.6, 3.2, 18, .2, 3.2, 0], [0, 2.9, 17.4, .2, 3.2, 0]], [S(4), [-3.6, 2.8, 15, -1.15, 2.2, 0], [-2.6, 2.6, 14.4, -1.15, 2.2, 0]], [S(5), [1.4, 3.0, 18, .1, 3.3, 0], [.4, 2.9, 17.4, .1, 3.3, 0]], [S(6), [-2.8, 1.6, 15.2, -1.25, 1.3, 0], [-1.8, 1.4, 14.6, -1.25, 1.2, 0]], [S(7), [-1.8, 1.8, 15.4, -1.15, 1.4, 0], [-.9, 2.2, 16.2, -.9, 1.8, 0]], [S(8), [1.4, 3.4, 18, .2, 3.3, 0], [.2, 3.1, 17.4, .2, 3.3, 0]], [S(9), [0, 3.0, 17.4, .2, 3.2, 0], [0, 2.9, 16.8, .2, 3.2, 0]], [S(10), [-1.6, 3.0, 17.6, .1, 3.2, 0], [0, 2.9, 17, .1, 3.2, 0]], [S(11), [0, 3.0, 17.6, .1, 3.5, 0], [0, 3.0, 17, .1, 3.5, 0]]];
function camera(t) { let i = SH.length - 1; while (SH[i][0] > t) i--; const s = SH[i], e = i + 1 < SH.length ? SH[i + 1][0] : DUR, u = (t - s[0]) / (e - s[0]), k = u * .5 + ss(u) * .5, c = s[1].map((a, j) => lerp(a, s[2][j], k)); cam.position.set(c[0], c[1], c[2] * 1.02); cam.lookAt(c[3], c[4], c[5]); cam.setViewOffset(1080, 1920, 0, 130, 1080, 1920); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
function act(t) { const q = Math.sin(t * 9), o = { eye: ((t * .37 + .5) % 1) < .035 ? .1 : 1, mouth: .25, s: 1.35, y: 0, z: .6 }, wave = { aR: [.3, 2.4 + q * .25], aL: [.3, 2.4 - q * .25], mouth: .8, brow: 1.2 }, kaget = { eye: 1.35, mouth: .8, aR: [.4, 2.3 + q * .3], aL: [.4, 2.3 - q * .3], ang: .3, brow: .6 };
  if (t < S(1)) return { ...o, x: -2.5, ry: .4, ...kaget };
  if (t < S(2)) return { ...o, x: -2.6, ry: .5, aR: [1.5, .3], look: [.6, t > T.lem ? -.5 : .3], mouth: .5 };
  if (t < T.ben) return { ...o, x: -2.6, ry: .5, mallet: true, aR: [1.5 + q * .5, .1], aL: [.3, .5] };
  if (t < S(3)) return { ...o, x: -2.6, ry: .4, ...kaget };
  if (t < S(4)) return { ...o, x: -2.9, ry: .4, ...(t > T.sem ? kaget : { look: [.5, .8], head: [-.2, 0, .1], mouth: .4 }) };
  if (t < S(5)) return { ...o, x: -3.45, ry: .5, s: 1.1, z: .9, aR: [1.4, .3], aL: [.5, .6], mouth: .4, ...(t > T.jel ? { ang: .35, brow: -.3, aR: [.5, .3], aL: [.5, .3] } : {}) };
  if (t < T.jan) return { ...o, x: -2.5, ry: .3, aR: [1.5, .2], aL: [1.5, .2], mouth: .5 };
  if (t < S(6)) return { ...o, x: -2.5, ry: .1, ang: .35, brow: -.3, mouth: .15, aR: [.5, .3], aL: [.5, .3], head: [0, q * .25, 0] };
  if (t < S(8)) return { ...o, x: -3.75, ry: .5, s: 1.0, z: .2, aR: [1.4 + q * .2, .2], aL: [1.4 - q * .2, .2], mouth: .5, look: [.5, -.4] };
  if (t < S(9)) return { ...o, x: -2.6, ry: .3, ...wave };
  if (t < S(11)) return { ...o, x: 2.55, z: 1.2, ry: -.9, aR: [1.65, .15], aL: [1.65, .15], mouth: .5 + .2 * Math.abs(q), brow: 1.1, rz: .08 };
  return { ...o, x: -1.9, z: 1.6, s: 1.5, ry: .15, ...wave }; }
function frame(t) { camera(t); const a = lean(t), b1 = t < S(1) ? .05 : t < S(2) ? 0 : t < S(3) ? .1 * ss(sg(t, T.lan, S(3))) : .1; let n = 8, k = 1;
  if (now(t, S(1), S(2))) n = 3; else if (now(t, S(2), S(3))) { const u = sg(t, T.lan, T.ben) * 5; n = 3 + Math.min(5, Math.floor(u) + 1); k = u >= 5 ? 1 : back(u % 1 / .6); }
  MN.set(a, now(t, S(5), S(6)) ? .1 * (1 - ss(sg(t, S(5), S(5) + .9))) : b1, n, k); MN.G.position.set(.1, .05 - Math.max(0, a) * .5, 0);
  TB.forEach((m, i) => { m.visible = now(t, T.tar, S(5)); if (!m.visible) return; const [x, y, z] = m.userData.p, u = sg(t, T.tar + i * .11, T.tar + i * .11 + .3); m.visible = u > 0; m.position.set(x, y + (1 - ei3(u)) * 5, z); });
  const dr = now(t, T.ker, S(8)); BO.A.forEach((p, i) => { p.visible = dr; if (!dr) return; const u = eo(sg(t, T.ker + i * .2, T.ker + 1.1 + i * .2)), q = lerp(-3.2, 0, u) + (t > S(7) ? .12 * Math.sin(t * 5 + i) : 0); p.position.set(-2.35 + q * .81 - i * .25, -.55 - q * .58 - i * .12 + .15, 1.5 + i * .12); p.rotation.y = 0; p.children[0].rotation.y = t * 9; });
  BO.B.forEach((m, i) => { m.visible = now(t, S(7) - .4, S(8)); if (!m.visible) return; const u = (t * .7 + i / 12) % 1, j = i % 3; if (u < .6) m.position.set(lerp(-1.1, -3.9, u / .6) - j * .25, lerp(-1.3, .6, u / .6) - j * .1, 1.72 + j * .12); else { const v = (u - .6) / .4; m.position.set(-3.9 - v * 1.1, .6 + v * 1.2 - v * v * 2.2, 1.7); } });
  PG.visible = now(t, T.bah, S(4)); if (PG.visible) { PG.position.set(.6, 0, 1.35); PG.scale.setScalar(Math.max(.01, 1.15 * back(sg(t, T.bah, T.bah + .3)))); }
  BV.pose(act(t)); BV.zb.visible = false; }
const ei3 = x => x * x * x;
const pop = (t, a) => back((t - a) / .25), J = (t, a, b, s, y, z, o = {}) => { if (now(t, a, b)) txt(s, 540, y, z, { max: 960, k: a < .1 ? 1 : pop(t, a), ...o }); };
function panah(x0, y, x1, c) { const d = Math.sign(x1 - x0); for (const [q, l] of [['#06283d', 46], [c, 26]]) { g.strokeStyle = g.fillStyle = q; g.lineWidth = l; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1 - d * 40, y); g.stroke(); const e = l > 40 ? 12 : 0; g.beginPath(); g.moveTo(x1 + d * (14 + e), y); g.lineTo(x1 - d * (46 + e * .6), y - 46 - e); g.lineTo(x1 - d * (46 + e * .6), y + 46 + e); g.fill(); } }
function over(t) { begin();
  J(t, 0, S(1), 'MENARA HAMPIR', 180, 122); J(t, 0, S(1), 'ROBOH!', 320, 190, { c: Y });
  J(t, S(1), T.lem, 'MENARA PISA', 235, 140, { c: Y }); J(t, T.lem, T.mir, 'TANAH LEMBEK', 235, 130); J(t, T.mir, S(2), 'MIRING DARI AWAL', 235, 112, { c: '#ff9a8a' }); if (now(t, T.lem, S(2))) { const p = proj(1.9, -.95, 1.5); txt('LEMBEK', p[0], p[1], 62, { k: pop(t, T.lem) }); const q = proj(-1.9, -.95, 1.5); txt('KERAS', q[0], q[1], 62, { k: pop(t, T.lem + .3) }); }
  J(t, S(2), T.lan, 'DIAKALIN', 235, 140, { c: Y }); J(t, T.lan, T.ben, 'LEBIH TINGGI SEBELAH', 235, 100);
  J(t, S(3), T.sem, 'TAMBAH MIRING', 235, 126, { c: '#ff9a8a' }); J(t, T.sem, T.bah, '1990', 235, 200, { c: Y });
  J(t, S(4), T.tar, 'CARA 1', 235, 150, { c: Y }); J(t, T.tar, T.tah, 'RATUSAN TON TIMBAL', 235, 104); J(t, T.tah, T.jel, 'MIRINGNYA KETAHAN', 235, 106, { c: '#8df0a8' });
  J(t, S(5), T.jan, 'DILURUSIN AJA?', 235, 124);
  J(t, S(6), T.ker, 'SOLUSI GILA', 235, 140, { c: Y }); J(t, T.ker, T.tin, 'TANAHNYA DIKERUK!', 235, 108); J(t, T.tin, S(7), 'DARI SISI TINGGI', 235, 112, { c: Y }); if (now(t, T.tin, S(7))) { const p = proj(-3.0, 1.9, 1); g.save(); g.translate(p[0] + 90, p[1] + 14 * Math.sin(t * 8)); g.rotate(PI / 2); panah(-90, 0, 90, Y); g.restore(); }
  J(t, S(7), T.tur, 'DIKIT-DIKIT', 235, 140); J(t, T.tur, S(8), 'MENARANYA BALIK', 235, 116, { c: Y });
  J(t, S(8), T.buk, 'TEGAK 40 SENTI!', 235, 124, { c: Y }); if (now(t, S(8), T.buk + 1)) { const p = proj(1.9, 7.3, 0); panah(p[0] + 90, p[1], p[0] - 90, '#8df0a8'); }
  J(t, S(9), T.tet, 'AMAN 200 TAHUN', 235, 122, { c: Y });
  J(t, S(10), T.ban, 'GAYA FOTO LU?', 180, 120, { c: Y }); J(t, S(10), T.ban, 'tulis di komen', 300, 84); J(t, T.ban, S(11), 'BEDAH APA LAGI?', 235, 116, { c: Y });
  if (t >= S(11)) { txt('GABUT PRODUKTIF', 540, 160, 112, { c: Y, max: 980 }); ['Like', 'Komen', 'Share', 'Follow', 'Subscribe'].forEach((s, i) => { const k = back((t - S(11) - i * .08) / .3), a = w(11, s) - .08; if (k > 0) icon(i, 540 + (i - 2) * 200, 360, .88 * k * (1 + .25 * hit(t, a, 6)), s); }); }
  chip(t); subs(t); }
window.DUR = DUR; window.render = t => { frame(t); r.render(scene, cam); over(t); };
document.fonts.load('800 80px Baloo').then(() => { window.render(0); window.READY = true; });
