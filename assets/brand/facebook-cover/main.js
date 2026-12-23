import { THREE, paint, at, box, cyl, sph, cap, rbox, vmat, mesh } from './geo.js';
import { beaver } from './beaver.js';
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
import { Font } from 'three/addons/loaders/FontLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const PI = Math.PI, qs = new URLSearchParams(location.search), W = +qs.get('w') || 1640, H = Math.round(W * 924 / 1640), N = +qs.get('n') || 24;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: false, preserveDrawingBuffer: true });
r.setPixelRatio(1); r.setSize(W, H); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, W / H, 1, 80);
cam.position.set(1.3, 3.7, 18.9); cam.lookAt(.1, 1.5, 0);
const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .2;
const BG = '#ff7d12', M = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .5, ...o });
const add = (g, m) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; scene.add(x); return x; };
// ---- seamless studio sweep ----
{ const pts = []; const R = 5, z0 = 12, zb = -7; pts.push([z0, 0]); for (let i = 0; i <= 40; i++) { const a = i / 40 * PI / 2; pts.push([zb + R - Math.sin(a) * R, R - Math.cos(a) * R]); } pts.push([zb, 22]);
  const v = [], ix = []; pts.forEach(([z, y]) => v.push(-30, y, z, 30, y, z)); for (let i = 0; i < pts.length - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = add(g, M('#ffffff', { roughness: .95, side: THREE.DoubleSide })); m.castShadow = false;
  m.material.onBeforeCompile = q => { q.vertexShader = 'varying vec3 wP;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwP=position;'); q.fragmentShader = 'varying vec3 wP;\n' + q.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
   float gd=length(vec2((wP.x+.3)*.62, wP.y*.9-2.6)); vec3 cA=vec3(1.,.315,.02), cB=vec3(.93,.155,.012); diffuseColor.rgb=mix(cA,cB,smoothstep(.6,6.2,gd+max(0.,wP.z-1.)*.55));`); }; }
// ---- letters ----
const font = new Font(new TTFLoader().parse(await (await fetch('baloo-2-latin-800-normal.woff')).arrayBuffer()));
const capH = (() => { const s = font.generateShapes('I', 1); const b = new THREE.Box2().setFromPoints(s[0].getPoints()); return [b.min.y, b.max.y - b.min.y]; })();
const L = {};
function letter(ch, h, d, face, side) { const size = h / capH[1], g = new THREE.ExtrudeGeometry(font.generateShapes(ch, size), { depth: d, bevelEnabled: true, bevelThickness: .055, bevelSize: .03, bevelSegments: 8, curveSegments: 24 });
  g.translate(0, -capH[0] * size, -d / 2); g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, 0, 0); const w = b.max.x - b.min.x;
  const m = add(g, [M(face, { roughness: .32, clearcoat: .5, clearcoatRoughness: .25 }), M(side, { roughness: .45 })]); m.userData.w = w; m.userData.h = h; return m; }
function row(txt, h, y, x0, gap, face, side, d) { let x = x0; [...txt].forEach((c, i) => { const m = letter(c, h, d, typeof face === 'function' ? face(i) : face, side); if (i) x += gap; m.position.set(x + m.userData.w / 2, y, 0); x += m.userData.w; L[txt[0] + i] = m; }); return x; }
const HB = 1.12, HT = 1.42, D = .8;
const probe = row('PRODUKTIF', HB, .04, 0, .05, '#fff', '#fff', D); for (let i = 0; i < 9; i++) scene.remove(L['P' + i]);
const X0 = -probe / 2 + .02, X1 = row('PRODUKTIF', HB, .04, X0, .05, '#fffaf0', '#b32012', D), YT = .04 + HB + .06;
const XG = row('GABUT', HT, YT, X0 + .05, .06, '#ffd21f', '#b32012', D);
window.info = { X0, X1, XG, YT };
// ---- hanging F ----
const F = L.P8; F.position.y += .34; F.position.x += .3; F.rotation.z = -.13;
const hookX = F.position.x + .06, hookY = F.position.y + HB + .1;
const steel = M('#3a3f47', { metalness: .6, roughness: .35 }), yel = M('#ffc21a', { roughness: .4 });
{ const rope = add(new THREE.CylinderGeometry(.022, .022, 9, 12), steel); rope.position.set(hookX, hookY + 4.95, 0);
  const blk = add(new THREE.CapsuleGeometry(.13, .14, 12, 32), yel); blk.position.set(hookX, hookY + .5, 0);
  const st = add(new THREE.CylinderGeometry(.14, .14, .07, 32), steel); st.position.set(hookX, hookY + .5, 0);
  const hk = add(new THREE.TorusGeometry(.085, .028, 12, 32, PI * 1.5), steel); hk.position.set(hookX, hookY + .2, 0); hk.rotation.z = -PI * .9;
  for (const s of [-1, 1]) { const a = new THREE.Vector3(hookX, hookY + .13, 0), b = new THREE.Vector3(hookX + s * .2, hookY - .12 - s * .03, 0), l = a.distanceTo(b), c = add(new THREE.CylinderGeometry(.016, .016, l, 10), steel); c.position.copy(a).lerp(b, .5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); } }
// ---- tagline ----
{ const size = .275 / capH[1], g = new THREE.ExtrudeGeometry(font.generateShapes('Iseng nanya, serius jawabnya', size), { depth: .1, bevelEnabled: true, bevelThickness: .012, bevelSize: .008, bevelSegments: 3, curveSegments: 14 }); g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, 0); window.info.tag = b.max.x - b.min.x;
  const m = add(g, [M('#fffaf0', { roughness: .4 }), M('#b32012')]); m.position.set(.2, .07, 2.75); }
// ---- beaver ----
const bv = beaver(scene);
bv.pose({ x: L.P7.position.x - .22, y: YT - .0, z: .1, s: 1.04, ry: -.12, aL: [.15, .95], aR: [1.45, .75], legs: [0, 0], head: [.02, .02, -.07], tail: .1, eye: 1, look: [-.1, 0], brow: 1.3, ang: -.12, mouth: .95, mallet: true });
{ const arm = bv.arms[1], ml = arm.children.at(-1); arm.rotation.set(-.55, 0, 1.75, 'ZXY'); ml.position.set(0, -.44, .06); ml.scale.setScalar(.95); ml.quaternion.copy(arm.quaternion).invert().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.12, .35, -.16))); ml.translateY(.22); }
// ---- cat, poured into the U ----
{ const U = L.G3, C = new THREE.Group(); scene.add(C); C.position.set(U.position.x, YT + HT, .02);
  const o = '#f58a1f', dk = '#c95a0c', cr = '#fff1dc';
  const add1 = (gs, p = C, m) => { const x = mesh(gs, m || vmat({ roughness: .75 })); p.add(x); return x; };
  add1([sph(.4, o, 0, -.36, -.02, 0, 0, 0, .72, 1.15, .9), sph(.2, cr, 0, -.1, .27, 0, 0, 0, 1, .9, .6)]);           // body in the counter
  const hd = new THREE.Group(); hd.position.set(0, .24, .16); hd.rotation.set(.12, -.05, .13); C.add(hd);
  const stripe = (x, y, z) => (y > .16 && z > -.1 && (Math.abs(x) < .035 || (Math.abs(Math.abs(x) - .115) < .028 && y > .2))) || (Math.abs(x) > .3 && (Math.abs(y - .02) < .025 || Math.abs(y + .08) < .022)) ? dk : o;
  add1([at(paint(new THREE.SphereGeometry(.4, 320, 220), null, stripe), 0, 0, 0, 0, 0, 0, 1.12, .86, .9), sph(.15, cr, -.095, -.1, .285, 0, 0, 0, 1.05, .8, .7), sph(.15, cr, .095, -.1, .285, 0, 0, 0, 1.05, .8, .7), sph(.045, '#e8606a', 0, -.035, .4, 0, 0, 0, 1.25, .8, .7)], hd);
  for (const s of [-1, 1]) { const ear = (rr, c, z, k) => at(paint(new THREE.ConeGeometry(rr, k, 40), c), s * .27, .36, z, 0, 0, -s * .38, 1, 1, .55); add1([ear(.155, o, 0, .32), ear(.1, '#ffb0a0', .045, .24)], hd);
    const e = add1([at(paint(new THREE.TorusGeometry(.075, .017, 12, 32, PI), '#3a1a08'), 0, 0, 0, 0, 0, PI)], hd); e.position.set(s * .185, .045, .325); e.rotation.y = s * .4;
    add1([at(paint(new THREE.TorusGeometry(.04, .012, 10, 24, PI), '#3a1a08'), s * .04, -.105, .405, 0, 0, PI)], hd);
    for (const k of [0, 1]) { const w = add1([cyl(.0055, .003, .3, '#fff', 8)], hd); w.position.set(s * .37, -.07 - k * .06, .3); w.rotation.set(0, -s * .5, PI / 2 - s * (.12 - k * .22)); }
    add1([cap(.1, .3, o, s * .25, -.24, .5, .05, 0, s * .05), sph(.115, cr, s * .258, -.43, .52, 0, 0, 0, 1, .85, 1)]); }                                                                   // paws over the front
  const pts = [[.12, -.1, -.3], [.42, .02, -.2], [.62, .08, .1], [.68, -.05, .46], [.66, -.45, .55], [.68, -.8, .56], [.82, -.98, .56]].map(p => new THREE.Vector3(...p));
  const tg = paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, .085, 28), null, (x, y, z) => y < -.8 ? cr : (Math.sin(y * 24) > .55 ? dk : o)); add1([tg, sph(.085, cr, .82, -.98, .56)]);
  // zzz
  [['z', .17, .66, .5], ['z', .23, .88, .68], ['Z', .3, 1.15, .88]].forEach(([c, h, x, y], i) => { const m = letter('Z', h, .07, '#ffffff', '#b32012'); m.position.set(U.position.x + x * .8, YT + HT + y * .82, .1); m.rotation.z = -.18 + i * .1; }); }
const str = (x, y, z) => { const s = add(new THREE.CylinderGeometry(.009, .009, 8, 8), M('#fff3dc')); s.position.set(x, y + 4, z); s.castShadow = false; };
// ---- noodles ----
{ const G = new THREE.Group(); scene.add(G); G.position.set(-4.72, 0, 1.5); G.scale.setScalar(.8);
  const pf = [[0, .02], [.3, .02], [.32, .08], [.5, .22], [.66, .5], [.7, .66], [.66, .67], [.6, .5], [.3, .3], [0, .28]].map(p => new THREE.Vector2(...p));
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pf).getPoints(120), 96), M('#0fa99b', { roughness: .22, clearcoat: 1, side: THREE.DoubleSide })); bowl.castShadow = bowl.receiveShadow = true; G.add(bowl);
  const band = new THREE.Mesh(new THREE.TorusGeometry(.685, .024, 12, 96), M('#fff', { roughness: .3 })); band.rotation.x = PI / 2; band.position.y = .665; band.castShadow = true; G.add(band);
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) { const a0 = rnd() * 6.28, R = .12 + rnd() * .42, y = .56 + (.55 - R) * .32 + rnd() * .05, P = []; const cx = (rnd() - .5) * .22, cz = (rnd() - .5) * .22; for (let k = 0; k <= 60; k++) { const a = a0 + k * .06, q = R + Math.sin(k * .85) * .028; P.push(new THREE.Vector3(cx * (1 - R) + Math.cos(a) * q, y + Math.cos(k * .85) * .022, cz * (1 - R) + Math.sin(a) * q)); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 160, .027, 10), M(i % 3 ? '#ffd45a' : '#ffc23a', { roughness: .4 })); m.castShadow = m.receiveShadow = true; G.add(m); }
  const pc = (g, m) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; G.add(x); return x; };
  const eg = pc(new THREE.SphereGeometry(.19, 40, 24), M('#fffdf6', { roughness: .35 })); eg.scale.set(1.2, .5, 1); eg.position.set(.14, .76, .3); eg.rotation.x = .3; const yk = pc(new THREE.SphereGeometry(.1, 32, 20), M('#ff9a14', { roughness: .2 })); yk.scale.set(1, .55, 1); yk.position.set(.14, .835, .325);
  for (const [i, dx] of [[0, 0], [1, .1]]) { const s = pc(new THREE.CylinderGeometry(.022, .032, 1.5, 16), M('#8a2a16', { roughness: .4 })); s.position.set(-.42 + dx, 1.12, -.12 + dx * .5); s.rotation.set(-.12, 0, .62 + i * .06); }
  [[-.34, .78, .28], [-.22, .8, .4], [.42, .7, .1], [-.05, .83, .12], [.3, .76, -.1]].forEach(([x, y, z], i) => { const s = pc(new THREE.TorusGeometry(.045, .018, 8, 20), M(i % 2 ? '#3fae4a' : '#7dcf52')); s.position.set(x, y, z); s.rotation.set(PI / 2 - .3, .3 * i, 0); }); }
// ---- rocket ----
{ const G = new THREE.Group(); scene.add(G); G.position.set(1.98, 3.0, -1.1); G.scale.setScalar(.44); G.rotation.set(.1, -.45, -.85, 'ZXY'); str(2.43, 3.55, -1.1);
  const pc = (g, m, ...p) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; if (p.length) x.position.set(...p); G.add(x); return x; };
  const c = new THREE.SplineCurve([[.24, .34], [.4, .62], [.46, 1.05], [.38, 1.55], [.2, 1.95], [.001, 2.2]].map(p => new THREE.Vector2(...p))).getPoints(200), cut = 1.5;
  const lo = c.filter(p => p.y <= cut), hi = c.filter(p => p.y >= cut - .012); lo.unshift(new THREE.Vector2(0, .34));
  pc(new THREE.LatheGeometry(lo, 96), M('#fffaf0', { roughness: .28, clearcoat: .8 })); pc(new THREE.LatheGeometry(hi, 96), M('#e5383b', { roughness: .28, clearcoat: .8 }));
  pc(new THREE.CylinderGeometry(.2, .28, .16, 48), steel, 0, .27, 0);
  const wn = pc(new THREE.TorusGeometry(.17, .045, 16, 48), M('#e5383b', { roughness: .3 }), 0, 1.13, .435); wn.rotation.x = -.06; const gl = pc(new THREE.SphereGeometry(.165, 40, 24), M('#19c2d6', { roughness: .08, clearcoat: 1 }), 0, 1.13, .425); gl.scale.z = .3;
  for (let i = 0; i < 3; i++) { const s = new THREE.Shape(); s.moveTo(0, .75); s.quadraticCurveTo(.42, .55, .44, 0); s.quadraticCurveTo(.25, .16, -.06, .2); s.lineTo(0, .75); const g = new THREE.ExtrudeGeometry(s, { depth: .06, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 5, curveSegments: 20 }); g.translate(.36, 0, -.03); const m = pc(g, M('#e5383b', { roughness: .3, clearcoat: .6 })); m.rotation.y = i * PI * 2 / 3 + PI / 2 + PI / 3 ; } }
// ---- moon and clouds on strings (stage props) ----
{ let sd = 3; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, g = new THREE.SphereGeometry(.5, 256, 192), p = g.attributes.position, v = new THREE.Vector3(), cr = []; for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, z = rnd() * 2 - 1, q = Math.sqrt(1 - z * z); cr.push([new THREE.Vector3(q * Math.cos(a), q * Math.sin(a), z), .1 + rnd() * .22]); }
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let h = 0; for (const [c, R] of cr) { const d = v.distanceTo(c) / R; if (d < 1.35) h += d < 1 ? (-.05 * (1 - d * d * d * d) + .012 * d * d) * R * 3.2 : .012 * R * 3.2 * (1 - (d - 1) / .35); } v.multiplyScalar(.5 * (1 + h)); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals();
  const m = add(g, M('#ffe9a8', { roughness: .85 })); m.position.set(5.5, 3.5, -1.4); m.scale.setScalar(1.1); str(5.5, 4.02, -1.4); }
const cloud = (x, y, z, s) => { [[0, 0, .34], [-.36, -.06, .25], [.36, -.05, .27], [.16, .16, .27], [-.17, .13, .25], [.64, -.12, .17], [-.6, -.13, .16]].forEach(([a, b, R]) => { const m = add(new THREE.SphereGeometry(R * s, 48, 32), M('#fffaf2', { roughness: .95 })); m.position.set(x + a * s, y + b * s, z); }); str(x, y + .3 * s, z); };
cloud(-4.75, 3.45, -1.2, .95); cloud(-2.5, 3.5, -1.8, .66); cloud(3.2, 4.75, -1.8, .6);
// ---- lights ----
const key = new THREE.DirectionalLight('#fff0dc', 0), sky = new THREE.DirectionalLight('#ffe3c8', 0);
for (const l of [key, sky]) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 45 }); l.shadow.bias = -.0006; l.shadow.normalBias = .018; l.target.position.set(0, 1.7, 0); scene.add(l, l.target); }
key.intensity = 2.5; sky.intensity = 1.6; scene.add(new THREE.HemisphereLight('#ffe9d2', '#ff8a30', .55));
// ---- progressive accumulation: soft area shadows + sky occlusion + antialiasing ----
const opt = { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, one = new THREE.WebGLRenderTarget(W, H, opt); let acc = [0, 1].map(() => new THREE.WebGLRenderTarget(W, H, { ...opt, depthBuffer: false }));
const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mix = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { a: { value: null }, b: { value: null }, k: { value: 0 } }, vertexShader: vs, fragmentShader: 'varying vec2 u;uniform sampler2D a,b;uniform float k;void main(){gl_FragColor=mix(texture2D(a,u),min(texture2D(b,u),vec4(6.)),k);}' }));
const out = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { a: { value: null } }, vertexShader: vs, fragmentShader: `varying vec2 u;uniform sampler2D a;float s(float x){return x<.7?x:.7+.3*(1.-exp(-(x-.7)/.3));}
void main(){vec3 c=texture2D(a,u).rgb;c=vec3(s(c.r),s(c.g),s(c.b));c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.06);c=max(c,0.);gl_FragColor=vec4(mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)),1.);}` }));
const hal = (i, b) => { let f = 1, x = 0; while (i) { f /= b; x += f * (i % b); i = Math.floor(i / b); } return x; };
window.step = i => { const kd = new THREE.Vector3(-6.5 + (hal(i + 1, 2) - .5) * 4.2, 12 + (hal(i + 1, 3) - .5) * 3, 11.5 + (hal(i + 1, 5) - .5) * 4); key.position.copy(kd).add(key.target.position);
  const a = hal(i + 1, 7) * PI * 2, q = Math.sqrt(hal(i + 1, 11)) * .97; sky.position.set(Math.cos(a) * q, Math.sqrt(1 - q * q), Math.sin(a) * q).multiplyScalar(18).add(sky.target.position);
  cam.setViewOffset(W, H, hal(i + 1, 2) - .5, hal(i + 1, 3) - .5, W, H); r.setRenderTarget(one); r.render(scene, cam);
  mix.material.uniforms.a.value = acc[0].texture; mix.material.uniforms.b.value = one.texture; mix.material.uniforms.k.value = 1 / (i + 1); r.setRenderTarget(acc[1]); mix.render(r); acc.reverse(); };
window.show = () => { r.setRenderTarget(null); out.material.uniforms.a.value = acc[0].texture; out.render(r); };
window.ready = true;
