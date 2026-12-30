import { P as PH, L, DUR } from './data3.js';
import { THREE, beaver, mesh, paint, vmat, basic, at } from './kit.js';
import { hud } from './hud.js';
import * as A from './api.js';
import { clamp, lerp, ss, eo, back, hash, vnoise } from '/core/lib.js';
const W = innerWidth, H = innerHeight, PI = Math.PI, now = (t, a, b) => t >= a && t < b, hit = (t, a, k = 5) => t < a ? 0 : Math.exp(-(t - a) * k), sg = (t, a, b) => clamp((t - a) / (b - a));
const w = (l, s) => { for (const p of PH) if (p.l === l) { const j = p.s.toLowerCase().indexOf(s.toLowerCase()); if (j >= 0) return p.a + (p.b - p.a) * j / p.s.length; } console.error('at?', l, s); return L[l][0]; }, S = i => i < L.length ? L[i][0] - .12 : DUR;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('g'), antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W / H, .1, 300);
{ const c = document.createElement('canvas'); c.width = 4; c.height = 512; const x = c.getContext('2d'), q = x.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#0b1038'); q.addColorStop(.55, '#232a72'); q.addColorStop(.8, '#5a3f92'); q.addColorStop(1, '#a5588c'); x.fillStyle = q; x.fillRect(0, 0, 4, 512); const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; scene.background = T; }
const hemi = new THREE.HemisphereLight('#c9d4ff', '#4a4a7a', 1.7), sun = new THREE.DirectionalLight('#ffe3c0', 1.9), kil = new THREE.PointLight('#ffffff', 0, 60, 1.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 11, bottom: -5, near: 1, far: 60 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; sun.position.set(6, 12, 13); scene.add(hemi, sun, sun.target, kil); kil.position.set(0, 9, 2);
const LP = A.lapang(scene), LG = A.langit(scene), TB = [0, 1, 2, 3].map(() => A.tabung(scene)), PT = A.petasan(scene), BL = A.bola(scene), BE = A.belah(scene), BG = A.bola(scene), FX = A.api(scene), BV = beaver(scene);
const T = { hat: w(0, 'bentuk') - .1, din: w(1, 'terus') - .1, dar: w(1, 'Dar') - .05, gag: w(1, 'Gagal') - .1, tem: w(2, 'tembak') - .1, keb: w(3, 'Kebakarnya') - .1, mel: w(3, 'jadi') + .25, war: w(4, 'Warnanya') - .1, str: w(4, 'Strontium') - .1, bar: w(4, 'barium') - .1, pas: w(5, 'Pas') - .1, soa: w(6, 'Soalnya') - .1, sam: w(6, 'dan lu') - .1, bia: w(7, 'Biar') - .1, bol: w(8, 'Bolanya') - .1, ber: w(8, 'beratnya') - .1, jan: w(9, 'Jangan') - .1, ben: w(10, 'Benda') - .1 };
const CH = [[T.gag, S(2), 'GAGAL!', 0], [T.mel, S(4), 'MELEDAK DI ATAS', 1], [T.bia, S(8), 'ADA YANG PAS!', 1]];
const { txt, subs, chip, icon, begin, g, proj, dim } = hud(PH, DUR, cam, CH);
const RD = '#ff3d5e', GN = '#3df08a', BU = '#4db4ff', YL = '#ffd24d', PK = '#ff7ad9', TE = '#4dfff0', Y = '#ffd93b';
const cut = t => now(t, S(4), T.pas) || now(t, S(3), T.mel);
const SH = [[0, [0, 2.4, 17, 0, 5.4, 0], [0, 2.2, 16, 0, 5.4, 0]], [S(1), [1.6, 2.6, 11.6, 0, 1.9, 0], [.8, 2.4, 11, 0, 1.9, 0]], [T.dar, [0, 2.8, 13.4, 0, 2.2, 0], [0, 2.8, 13, 0, 2.2, 0]],
  [S(2), [-1.6, 2.4, 13, 0, 2.6, 0], [-.8, 2.2, 13, 0, 3.0, 0]], [T.tem + .15, [-.6, 2.0, 16.4, 0, 5.2, 0], [0, 2.0, 16.6, 0, 5.6, 0]], [S(3), [1.2, 4.6, 11.4, 0, 4.3, 0], [.4, 4.5, 10.8, 0, 4.3, 0]], [T.mel, [0, 2.0, 17, 0, 5.6, 0], [0, 2.0, 16.6, 0, 5.6, 0]],
  [S(4), [-1.4, 4.6, 10.8, 0, 4.1, 0], [-.3, 4.5, 10.2, 0, 4.1, 0]], [S(5), [1.4, 4.6, 10.6, 0, 4.1, 0], [.6, 4.5, 10, 0, 4.1, 0]], [T.pas, [0, 2.0, 17, 0, 5.6, 0], [0, 2.0, 16.4, 0, 5.6, 0]], [S(6), [-.6, 2.0, 16.6, 0, 5.4, 0], [0, 2.0, 16.4, 0, 5.4, 0]],
  [S(7), [.6, 2.0, 17.6, 0, 5.6, 0], [0, 2.0, 17.2, 0, 5.6, 0]], [S(8), [2.2, 2.6, 12.4, .2, 2.5, 0], [1.0, 2.4, 11.8, .2, 2.5, 0]], [S(9), [-1.2, 2.2, 10.6, 0, 2.3, 0], [-.4, 2.2, 10, 0, 2.3, 0]], [S(10), [.8, 2.0, 16.8, 0, 5.2, 0], [0, 2.0, 16.4, 0, 5.2, 0]], [S(11), [0, 2.2, 15.6, 0, 4.4, 0], [0, 2.2, 15.2, 0, 4.4, 0]]];
const shk = t => .7 * hit(t, T.dar, 4) + .25 * hit(t, T.tem + .3, 6);
function camera(t) { let i = SH.length - 1; while (SH[i][0] > t) i--; const s = SH[i], e = i + 1 < SH.length ? SH[i + 1][0] : DUR, u = (t - s[0]) / (e - s[0]), k = u * .5 + ss(u) * .5, c = s[1].map((a, j) => lerp(a, s[2][j], k)), q = shk(t); c[0] += q * (vnoise(t * 21) - .5); c[1] += q * (vnoise(t * 23 + 9) - .5); cam.position.set(c[0], c[1], c[2] * 1.06); cam.lookAt(c[3], c[4], c[5]); cam.setViewOffset(1080, 1920, 0, 130, 1080, 1920); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
function act(t) { const q = Math.sin(t * 9), o = { sq: 0, eye: ((t * .37 + .5) % 1) < .035 ? .1 : 1, mouth: .25, s: 1.35, y: 0 }, wave = { aR: [.3, 2.4 + q * .25], aL: [.3, 2.4 - q * .25], mouth: .8, brow: 1.2 }, up = { look: [0, 1], head: [-.32, 0, 0], ry: PI * .92 };
  if (t < S(1)) return { ...o, x: 0, z: 3.4, s: 1.6, ...wave, look: [0, .8], head: [-.15, Math.sin(t * 2) * .15, 0] };
  if (t < T.din) return { ...o, x: -1.7, z: 1.4, ry: .6, aR: [1.4 + q * .3, .1], aL: [1.4 - q * .3, .1], mouth: .4 };
  if (t < T.dar) return { ...o, x: -1.7, z: 1.4, ry: .6, aR: [1.8, .1], aL: [.3, .4], eye: 1.2, mouth: .5 };
  if (t < S(2)) { const k = eo(sg(t, T.dar, T.dar + .8)); return { ...o, x: lerp(-1.7, -.6, k), z: lerp(1.4, 3.6, k), y: .9 * Math.sin(k * PI), ry: lerp(.6, 0, k), rz: Math.sin(t * 7) * .12, eye: 1.4, mouth: .9, aR: [.2, 2.5 + q * .4], aL: [.2, 2.5 - q * .4] }; }
  if (t < T.tem) return { ...o, x: -1.8, z: 1.6, ry: .5, aR: [1.8, .1], aL: [.5, .4], mouth: .5 };
  if (t < S(3)) return { ...o, x: -1.9, z: 2.2, ry: .4, look: [.4, 1], head: [-.35, .2, 0], ...{ aR: [.4, 1.8], aL: [.4, 1.8] }, mouth: .7, eye: 1.2 };
  if (t < T.mel) return { ...o, x: -1.75, z: 3.0, y: 0, ry: .5, s: 1.3, look: [.6, .9], head: [-.3, .2, 0], aR: [2.4, .2], aL: [.4, .5] };
  if (t < S(4)) return { ...o, x: 0, z: 3.4, s: 1.4, ...wave, ...{ look: [0, 1], head: [-.3, 0, 0] } };
  if (t < T.pas) return { ...o, x: t < S(5) ? -1.75 : 1.75, z: 3.0, ry: t < S(5) ? .5 : -.5, s: 1.3, look: [t < S(5) ? .6 : -.6, .9], head: [-.3, t < S(5) ? .2 : -.2, 0], aR: t < S(5) ? [2.5, .2] : [.4, .5], aL: t < S(5) ? [.4, .5] : [2.5, .2], mouth: .4 };
  if (t < S(6)) return { ...o, x: 0, z: 3.4, s: 1.4, ...wave, look: [0, 1], head: [-.3, 0, 0] };
  if (t < T.sam) return { ...o, x: 0, z: 3.4, s: 1.4, eye: 1.35, aR: [.4, 1.4], aL: [.4, 1.4], head: [-.1, 0, .18], look: [0, .8], mouth: .5 };
  if (t < S(7)) return { ...o, x: 0, z: 3.4, s: 1.4, aR: [2.3, .3], aL: [.4, .5], head: [-.15, 0, 0], mouth: .5 };
  if (t < T.bia) return { ...o, x: 0, z: 3.2, s: 1.3, aR: [.5, 1.5 + q * .3], aL: [.5, 1.5 - q * .3], look: [0, .9], head: [-.2, 0, 0] };
  if (t < S(8)) return { ...o, x: 0, z: 3.2, s: 1.3, ...wave, look: [0, 1], head: [-.25, 0, 0] };
  if (t < S(9)) return { ...o, x: -1.55, z: 1.9, ry: .5, s: 1.15, ...(t > T.ber ? { eye: 1.35, mouth: .8, aR: [.4, 1.6], aL: [.4, 1.6] } : { aR: [1.9, .2], aL: [.4, .4], look: [.7, .3] }) };
  if (t < S(10)) return { ...o, x: 0, z: 2.0, s: 1.7, aR: t > T.jan ? [1.4, .9 + q * .25] : [.3, .5], aL: t > T.jan ? [1.4, .9 - q * .25] : [.3, .5], head: [0, t > T.jan ? q * .2 : 0, 0], brow: -.4, ang: -.25, mouth: .4 };
  if (t < S(11)) return { ...o, x: 0, z: 3.2, s: 1.45, aR: [.4, 1.4 + q * .1], aL: [.4, 1.4 - q * .1], mouth: .3 + .25 * Math.abs(q), brow: 1.2 };
  return { ...o, x: 0, z: 2.6, s: 1.5, aR: [.3, 2.5 + q * .25], aL: [.3, 2.5 - q * .25], mouth: .55 + .25 * Math.sin(t * 13), brow: 1 }; }
function frame(t) { camera(t); const c = cut(t); let f = 0; const boom = o => { FX.ledak({ n: 90, z: -4, ...o }); if (o.u >= 0 && o.u < 1.2) f += (1 - o.u / 1.2); };
  FX.mulai(); LP.visible = true;
  if (t < S(1)) { boom({ u: t + .55, x: 0, y: 8.4, r: 3.5, sh: 'hati', col: RD, col2: PK, dur: 3.2, n: 180, s: 1.25, g: .12 }); boom({ u: t - 2.2, x: 0, y: 8.4, r: 3.5, sh: 'hati', col: PK, col2: YL, dur: 2.6, n: 180, s: 1.25, g: .12 }); }
  const ptv = now(t, S(1), T.dar); PT.visible = ptv; PT.position.set(.5, 0, .6); PT.scale.setScalar(1.35); if (now(t, T.din, T.dar)) for (let i = 0; i < 20; i++) { const q = (t * 3 + hash(i)) % 1, a = hash(i + 3) * 6.28; FX.titik(1.9 + Math.cos(a) * q * .5, .75 + Math.sin(a) * q * .5, 1.1, '#ffd98a', 1 - q, .13); }
  if (now(t, T.dar, S(2))) { const u = t - T.dar; boom({ u, x: .5, y: .8, z: .6, r: 4.6, sh: 'bola', col: '#ff8a3d', col2: YL, dur: 1.7, n: 220, s: 1.6, g: 1.2 }); boom({ u: u - .12, x: .9, y: .8, z: .4, r: 3.4, sh: 'bola', col: RD, dur: 1.4, n: 140, s: 1.3, g: 1.2 }); for (let i = 0; i < 26; i++) { const q = Math.min(1, u / 2.4); FX.titik(.5 + (hash(i) - .5) * 4 * eo(q), .6 + hash(i + 4) * 2.4 * q, .4 + hash(i + 8), '#8a86a8', .22 * (1 - q), 2.2); } }
  // tubes and rising shell
  const tb = now(t, S(2), S(3)) || now(t, T.mel, S(4)) || now(t, T.pas, S(8)) || t >= S(10); TB.forEach((m, i) => { const multi = t >= S(7); m.visible = tb && (multi || i === 0); m.position.set(multi ? -3 + i * 2 : 0, 0, multi ? -.6 : (now(t, S(2), T.tem) ? .4 : -.6)); m.scale.setScalar(multi ? .8 : 1.15); });
  BL.visible = now(t, S(2), T.tem + 1.25); if (BL.visible) { const dr = ss(sg(t, S(2) + .5, S(2) + 1.3)), up = t - T.tem - .15; BL.position.set(.0, up > 0 ? 2 + up * 9 - 1.6 * up * up : lerp(4.6, 1.2, dr), .4); BL.scale.setScalar(.95); BL.visible = up > 0 || dr < .98; if (up > 0) { FX.naik(0, BL.position.y - .5, .4, '#ffb347', 2.4); if (up < .5) { boom({ u: up, x: 0, y: 2.3, z: .4, r: 1.5, col: '#ffb347', dur: .5, n: 60, g: 0 }); } } }
  if (now(t, T.tem + 1.25, S(3) + .01)) boom({ u: t - T.tem - 1.3, x: 0, y: 10, r: 3.6, col: YL, col2: BU, n: 130, s: 1.2 });
  if (now(t, T.mel, S(4))) { boom({ u: t - T.mel - .05, x: 0, y: 8.8, r: 3.9, col: TE, col2: PK, n: 150, s: 1.25, dur: 2.8 }); }
  // cutaway
  BE.visible = c; if (c) { BE.position.set(0, 4.5 + Math.sin(t * 1.6) * .08, 0); BE.rotation.set(0, Math.sin(t * .8) * .14, 0); BE.scale.setScalar(1.06 * back(sg(t, t < S(4) ? S(3) : t < S(5) ? S(4) - 1 : S(5) - 1, (t < S(4) ? S(3) + .35 : t < S(5) ? S(4) - .5 : S(5) - .5)))); const h = t >= S(5); BE.isi[0].visible = !h; BE.isi[1].visible = h; if (h) { const k = back(sg(t, S(5), S(5) + .7)); BE.isi[1].scale.setScalar(Math.max(.01, k)); } BE.sumbu.visible = !h; const bk = now(t, S(3), T.mel) ? sg(t, T.keb - .3, T.mel) : 0; BE.sumbu.scale.y = 1 - bk * .85; BE.sumbu.position.y = 0; const fy = 4.5 - 2.1 * (1 - bk) - .15 * bk; if (now(t, S(3), T.mel)) for (let i = 0; i < 46; i++) { const q = (t * 2.6 + hash(i)) % 1, a = hash(i + 3) * 6.28; FX.titik(Math.cos(a) * q * .7, fy + Math.sin(a) * q * .7, .4, i % 3 ? '#ffd98a' : '#ffffff', 1 - q, .16); }
    BE.isi[0].children[0].material.emissiveIntensity = .4; }
  if (now(t, T.pas, S(6))) boom({ u: t - T.pas - .05, x: 0, y: 8.6, r: 3.8, sh: 'hati', col: RD, col2: PK, dur: 3.4, n: 190, s: 1.3, g: .1 });
  if (now(t, S(6), S(7))) { const u0 = t - S(6) + .4, tn = ss(sg(t, T.sam, T.sam + 1.4)); boom({ u: t < T.soa ? Math.min(u0, 1.5) : 1.4 + .1 * Math.sin(t * 3), x: 0, y: 8.4, r: 3.6, sh: 'hati', ry: lerp(PI / 2, tn * 0 + .05, tn), col: RD, col2: PK, dur: 4, n: 180, s: 1.25, g: .05 }); }
  if (now(t, S(7), S(8))) [[-3.0, 7.4, 1.35, BU], [3.0, 7.6, -1.2, GN], [0, 9.4, 0, RD], [0, 6.0, 1.5, YL]].forEach(([x, y, ry, col], i) => { const a = S(7) + .5 + i * .22; if (t < a) FX.naik(lerp(-3 + i * 2, x, sg(t, a - .7, a)), lerp(1.8, y, eo(sg(t, a - .7, a))), -2, '#ffd98a', 1.6); boom({ u: Math.min(t - a, 1.7 + .1 * Math.sin(t * 4)), x, y, r: i === 2 ? 3.2 : 2.3, sh: 'hati', ry, col, col2: i === 2 ? PK : null, dur: 4.4, n: 130, s: 1.1, g: .05 }); });
  BG.visible = now(t, S(8), S(9)); if (BG.visible) { const k = back(sg(t, S(8) + .1, S(8) + .5)); BG.position.set(1.25, 1.62, 0); BG.scale.setScalar(Math.max(.01, 2.7 * k)); BG.rotation.y = t * .3; }
  if (t >= S(10) && t < S(11)) [['bintang', YL, -2.7, 7.6, .3], ['senyum', TE, 2.6, 8.0, .8], ['cincin', PK, 0, 10.6, 1.3], ['hati', RD, 0, 6.6, 1.9]].forEach(([sh, col, x, y, d], i) => { for (let k = 0; k < 3; k++) boom({ u: t - S(10) - d - k * 2.7, x, y, r: 2.2, sh, col, dur: 2.6, n: sh === 'senyum' ? 130 : 80, s: 1.05, g: .08 }); });
  if (t >= S(11)) for (let i = 0; i < 9; i++) { const a = S(11) + i * .42 - .3; boom({ u: t - a, x: [-2.8, 2.8, 0][i % 3], y: [5.6, 5.9, 6.3][i % 3], r: 1.9, sh: i % 3 === 2 ? 'hati' : 'bola', col: [RD, TE, YL, PK, GN][i % 5], col2: i % 3 === 2 ? null : '#ffffff', dur: 2.2, n: 80, s: 1.0 }); }
  FX.selesai(); kil.intensity = Math.min(1.6, f) * 60; kil.color.set(t < S(2) ? '#ffb070' : '#ffb0c8'); kil.position.set(0, t < S(2) && t > S(1) ? 1.5 : 8, 2);
  const o = act(t); BV.pose(o); BV.zb.visible = false; }
const pop = (t, a) => back((t - a) / .25);
function over(t) { begin();
  if (t < S(1)) { txt('KEMBANG API', 540, 180, 126); txt('BENTUK HATI?', 540, 310, 130, { c: Y, max: 960, k: t < .4 ? 1 : pop(t, 0) }); }
  if (now(t, S(1), T.dar)) txt(t < T.din ? 'DITUMPUK...' : 'DINYALAIN...', 540, 235, 128, { k: pop(t, t < T.din ? S(1) : T.din) }); if (now(t, T.dar, T.gag)) txt('DAR!', 540, 235, 200, { c: Y, k: pop(t, T.dar) });
  if (now(t, S(2), T.tem)) txt('MASUK TABUNG', 540, 235, 122, { k: pop(t, S(2)) }); if (now(t, T.tem, S(3))) txt('TEMBAK!', 540, 235, 160, { c: Y, k: pop(t, T.tem) });
  if (now(t, S(3), T.mel)) { txt('SUMBU TUNDA', 540, 180, 126, { c: Y, k: pop(t, S(3)) }); if (t > T.keb) txt('kebakarnya pelan', 540, 300, 84); }
  if (now(t, S(4), T.war)) txt('ISINYA "BINTANG"', 540, 235, 112, { max: 960, k: pop(t, S(4)) }); if (now(t, T.war, S(5))) { txt('WARNA DARI LOGAM', 540, 170, 100, { max: 960, k: pop(t, T.war) }); if (t > T.str) txt('STRONTIUM', 285, 300, 76, { c: '#ff6b7f', k: pop(t, T.str) }); if (t > T.bar) txt('BARIUM', 805, 300, 76, { c: '#5ff09a', k: pop(t, T.bar) }); }
  if (now(t, S(5), T.pas)) txt('DISUSUN HATI', 540, 235, 126, { k: pop(t, S(5)) }); if (now(t, T.pas, S(6))) txt('JADI HATI!', 540, 235, 150, { c: Y, k: pop(t, T.pas) });
  if (now(t, S(6), T.soa)) txt('KOK CUMA GARIS?!', 540, 235, 112, { c: Y, max: 960, k: pop(t, S(6)) }); if (now(t, T.soa, S(7))) { txt('HATINYA GEPENG', 540, 180, 108, { max: 960, k: pop(t, T.soa) }); if (t > T.sam) txt('kelihatan dari samping', 540, 300, 80, { max: 960 }); }
  if (now(t, S(7), T.bia)) txt('TEMBAK BEBERAPA', 540, 235, 112, { max: 960, k: pop(t, S(7)) });
  if (now(t, S(8), S(9))) { txt(t < T.bol ? 'RAKSASA DARI JEPANG' : t < T.ber ? 'LEBARNYA 120 CM' : 'BERATNYA', 540, 180, 104, { max: 960, k: pop(t, t < T.bol ? S(8) : t < T.ber ? T.bol : T.ber) }); if (t > T.ber) txt('420 KILO!', 540, 320, 160, { c: Y, k: pop(t, T.ber) }); if (now(t, T.bol, T.ber)) dim(proj(-.1, 3.35, 0), proj(2.6, 3.35, 0), '120 CM', eo(sg(t, T.bol, T.bol + .5)), { dy: -70, size: 88 }); }
  if (now(t, S(9), S(10))) { txt('KERJAAN AHLI', 540, 180, 124, { k: pop(t, S(9)) }); if (t > T.jan) txt('JANGAN BIKIN SENDIRI!', 540, 310, 92, { c: '#ff8a7a', max: 960, k: pop(t, T.jan) }); }
  if (now(t, S(10), S(11))) { txt(t < T.ben ? 'MAU BENTUK APA?' : 'BEDAH APA LAGI?', 540, 180, 112, { max: 960, k: pop(t, t < T.ben ? S(10) : T.ben) }); if (t > T.ben) txt('TULIS DI KOMEN', 540, 300, 96, { c: Y }); }
  if (t >= S(11)) { txt('GABUT PRODUKTIF', 540, 160, 112, { c: Y, max: 980 }); ['Like', 'Komen', 'Share', 'Follow', 'Subscribe'].forEach((s, i) => { const k = back((t - S(11) - i * .08) / .3), a = w(11, s) - .08; if (k > 0) icon(i, 540 + (i - 2) * 200, 360, .88 * k * (1 + .25 * hit(t, a, 6)), s); }); }
  chip(t); subs(t); }
window.DUR = DUR; window.render = t => { frame(t); r.render(scene, cam); over(t); };
document.fonts.load('800 80px Baloo').then(() => { window.render(0); window.READY = true; });
