// Shared kit of the 'Bangun 3D' series: geometry helpers, glass, the beaver builder.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry, hash, clamp, lerp } from '/core/lib.js';
export { THREE, mergeGeometries };
// ---------- geometry helpers ----------
const col = new THREE.Color();
export function paint(g, c, fn) { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); if (g.attributes.uv1) g.deleteAttribute('uv1');
  const n = g.attributes.position.count, a = new Float32Array(n * 3), p = g.attributes.position;
  for (let i = 0; i < n; i++) { col.set(fn ? fn(p.getX(i), p.getY(i), p.getZ(i)) : c); a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
export const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))); return g; };
export const box = (w, h, d, c, ...r) => at(paint(new THREE.BoxGeometry(w, h, d), c), ...r);
export const cyl = (a, b, h, c, s = 20, ...r) => at(paint(new THREE.CylinderGeometry(a, b, h, s), c), ...r);
export const sph = (r0, c, ...r) => at(paint(new THREE.SphereGeometry(r0, 20, 14), c), ...r);
export const cap = (r0, l, c, ...r) => at(paint(new THREE.CapsuleGeometry(r0, l, 6, 14), c), ...r);
export function rbox(w, h, d, r, c, ...rest) { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - r, bevelEnabled: true, bevelThickness: r / 2, bevelSize: r / 2, bevelSegments: 2, curveSegments: 5 }); g.translate(0, 0, -(d - r) / 2); g.computeVertexNormals(); return at(paint(g, c), ...rest); }
export const vmat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: 0, ...o });
export const mesh = (gs, m = vmat(), sh = true) => { const x = new THREE.Mesh(Array.isArray(gs) ? mergeGeometries(gs) : gs, m); x.castShadow = x.receiveShadow = sh; return x; };
export const basic = (c, o = 1, extra = {}) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1, ...extra });
// body lofted along +x: sections [x, halfHeight, halfWidth, yOffset]
export function loft(secs, top, belly, n = 14, split = .1) { const P = [], q = (s, j) => { const a = j / n * Math.PI * 2; return [s[0], Math.cos(a) * s[1] + (s[3] || 0), Math.sin(a) * s[2]]; };
  for (let i = 0; i < secs.length - 1; i++) for (let j = 0; j < n; j++) { const a = q(secs[i], j), b = q(secs[i + 1], j), c = q(secs[i + 1], j + 1), d = q(secs[i], j + 1); P.push(...a, ...c, ...b, ...a, ...d, ...c); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  // smooth normals analytically
  const N = g.attributes.normal, p = g.attributes.position, m = new Map(), k = i => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
  for (let i = 0; i < p.count; i++) { const e = m.get(k(i)) || [0, 0, 0]; e[0] += N.getX(i); e[1] += N.getY(i); e[2] += N.getZ(i); m.set(k(i), e); }
  for (let i = 0; i < p.count; i++) { const e = m.get(k(i)), l = Math.hypot(...e) || 1; N.setXYZ(i, e[0] / l, e[1] / l, e[2] / l); }
  const c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const r = typeof top === 'function' ? top(p.getX(i), p.getY(i), p.getZ(i), N.getY(i)) : (N.getY(i) > -split ? top : belly); col.set(r); c.set([col.r, col.g, col.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
export function fin(pts, c, th = .03) { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length > 2 ? s.quadraticCurveTo(...p) : s.lineTo(...p); const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }); g.translate(0, 0, -th / 2); return paint(g, c); }
export const wagMat = (amp, k, w, o = {}) => { const m = vmat(o); m.userData.u = { uT: { value: 0 } }; m.onBeforeCompile = s => { s.uniforms.uT = m.userData.u.uT; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  float ph=0.;
  #ifdef USE_INSTANCING
  ph=instanceMatrix[3].y*3.+instanceMatrix[3].z*2.;
  #endif
  { float q=clamp((.35-transformed.x*${(1 / k).toFixed(3)})*.75,0.,1.6); transformed.z+=sin(uT*${w.toFixed(2)}+transformed.x*${(3 / k).toFixed(3)}+ph)*q*q*${amp.toFixed(3)}; }`); }; return m; };
const PI = Math.PI;
// glass: fresnel rim + diagonal streaks; bulge pushes flat panels inward
export const glassMat = (o = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uB: { value: 0 }, uA: { value: 1 }, uC: { value: new THREE.Color(o.c || '#bff4ff') }, uK: { value: o.k ?? .12 } }, vertexShader: `varying vec3 nn,vv,w; uniform float uB; varying vec2 u;
  void main(){ u=uv; vec3 p=position; vec2 q=uv*2.-1.; p-=normal*uB*(1.-q.x*q.x)*(1.-q.y*q.y); vec4 m=modelMatrix*vec4(p,1.); w=m.xyz; nn=normalize(mat3(modelMatrix)*normal); vv=cameraPosition-m.xyz; gl_Position=projectionMatrix*viewMatrix*m; }`,
  fragmentShader: `varying vec3 nn,vv,w; varying vec2 u; uniform float uA,uK,uB; uniform vec3 uC; void main(){ float f=pow(1.-abs(dot(normalize(nn),normalize(vv))),2.2); float s=smoothstep(.06,.0,abs(fract((w.x+w.y*.8-w.z*.4)*.16)-.5)-.05)*.16; gl_FragColor=vec4(mix(uC,vec3(1.),s*3.),(uK+f*.55+s+uB*.25)*uA); }` });
// ---------- the builder: a beaver in an orange work vest and teal helmet ----------
export function beaver(scene, C = {}) {
  const fur = C.fur || '#9c6238', dk = C.dk || '#6b4024', lt = C.lt || '#e2b98c', vest = C.vest || '#ff7a1a', bd = C.body || fur, lm = C.limb || dk, bl = C.belly || lt, foot = C.foot || '#d98a4a', B = new THREE.Group(), body = new THREE.Group(); scene.add(B); B.add(body);
  body.add(mesh([sph(.42, bd, 0, .62, 0, 0, 0, 0, 1, 1.16, .92), sph(.3, bl, 0, .56, .17, 0, 0, 0, .95, 1.2, .85), at(paint(new THREE.SphereGeometry(.45, 28, 14, 0, PI * 2, .75, 1.35), vest), 0, .64, 0, 0, -PI / 2, 0, 1, 1.14, .96), ...[-.2, .2].map(s => box(.07, .56, .03, '#fff27a', s, .68, s ? .385 : .4, -.06, s * 1.3, 0))]));
  const vestB = new THREE.Mesh(new THREE.TorusGeometry(.43, .03, 6, 32), new THREE.MeshStandardMaterial({ color: '#fff27a' })); vestB.rotation.set(PI / 2, 0, PI / 2 + .45); vestB.position.y = .52; body.add(vestB);
  const leg = s => { const G = new THREE.Group(); G.position.set(s * .2, .32, 0); G.add(mesh([cap(.13, .1, lm, 0, -.12, 0), sph(.17, foot, 0, -.24, .1, 0, 0, 0, .9, .45, 1.45)])); body.add(G); return G; }, arm = s => { const G = new THREE.Group(); G.position.set(s * .38, .9, .04); G.add(mesh([cap(.105, .3, bd, 0, -.2, 0), sph(.12, vest, 0, -.02, 0), sph(.115, lm, 0, -.42, .02)])); body.add(G); return G; };
  const legs = [leg(-1), leg(1)], arms = [arm(-1), arm(1)];
  const tail = new THREE.Group(); tail.position.set(0, .3, -.34); tail.add(mesh(at(paint(new THREE.SphereGeometry(1, 20, 12), null, (x, y, z) => (Math.sin(x * 16) * Math.sin(z * 18) > .25) ? '#4a2c1a' : '#5e3a22'), 0, 0, -.42, 0, 0, 0, .27, .06, .5))); body.add(tail);
  const head = new THREE.Group(); head.position.y = 1.2; body.add(head);
  head.add(mesh([sph(.37, fur, 0, .08, 0, 0, 0, 0, 1.06, .95, .98), sph(.17, lt, -.12, -.04, .29, 0, 0, 0, 1.05, .85, .8), sph(.17, lt, .12, -.04, .29, 0, 0, 0, 1.05, .85, .8), sph(.085, '#2a1a14', 0, .07, .43, 0, 0, 0, 1.25, .8, .8), sph(.11, dk, -.36, .2, -.02, 0, 0, 0, .8, 1, .5), sph(.11, dk, .36, .2, -.02, 0, 0, 0, .8, 1, .5)]));
  const teeth = mesh([rbox(.075, .13, .04, .02, '#fffdf4', -.042, -.2, .39), rbox(.075, .13, .04, .02, '#fffdf4', .042, -.2, .39)]); head.add(teeth);
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 10), new THREE.MeshStandardMaterial({ color: '#7a1f2b' })); mouth.position.set(0, -.2, .3); head.add(mouth);
  const eyes = [-1, 1].map(s => { const G = new THREE.Group(); G.position.set(s * .15, .17, .3); G.add(mesh([sph(.092, '#ffffff', 0, 0, 0, 0, 0, 0, 1, 1.15, .6)], vmat({ roughness: .2 }), false)); const p = mesh([sph(.05, '#15110f', 0, 0, .042, 0, 0, 0, 1, 1.15, .6), sph(.016, '#ffffff', .018, .025, .072)], vmat({ roughness: .2 }), false); G.add(p); G.userData.p = p; head.add(G); return G; });
  const lids = [-1, 1].map(s => { const m = mesh(at(paint(new THREE.TorusGeometry(.075, .018, 6, 14, PI), '#2a1a14'), 0, 0, 0, 0, 0, PI), vmat(), false); m.position.set(s * .15, .18, .355); head.add(m); return m; });
  const brows = [-1, 1].map(s => { const m = mesh(rbox(.15, .035, .03, .015, dk), vmat(), false); m.position.set(s * .15, .32, .36); head.add(m); return m; });
  const helm = mesh([at(paint(new THREE.SphereGeometry(.41, 28, 12, 0, PI * 2, 0, PI / 2), '#12b5a6'), 0, .2, -.01, -.1), at(paint(new THREE.CylinderGeometry(.46, .47, .045, 32), '#0e9b8e'), 0, .215, .05, -.1), rbox(.12, .1, .7, .04, '#ffffff', 0, .59, -.03, -.1)], vmat({ roughness: .3 })); helm.position.set(0, .075, -.035); head.add(helm);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(.66, 28, 20), glassMat({ k: .05 })); dome.position.set(0, .16, .02); dome.renderOrder = 8; head.add(dome); const col = mesh([at(paint(new THREE.TorusGeometry(.4, .06, 8, 28), '#ffd34d'), 0, -.33, .02, PI / 2)]); head.add(col);
  const mallet = mesh([cyl(.035, .035, .95, '#c98f5a', 10, 0, 0, 0), cyl(.2, .2, .5, '#e5383b', 20, 0, .48, 0, 0, 0, PI / 2), cyl(.21, .21, .08, '#ffffff', 20, .2, .48, 0, 0, 0, PI / 2), cyl(.21, .21, .08, '#ffffff', 20, -.2, .48, 0, 0, 0, PI / 2)]); arms[1].add(mallet); mallet.position.set(0, -.42, .3); mallet.rotation.x = PI / 2;
  const zb = mesh(rbox(.24, .62, .2, .04, '#e6edf2')); scene.add(zb);
  return { B, zb, body, head, dome, pose(o) { B.visible = o.vis !== false; const s = o.s ?? 1.12, q = o.sq ?? 0; B.position.set(o.x || 0, o.y || 0, o.z || 0); B.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); B.scale.set(s * (1 + q * .5), s * (1 - q), s * (1 + q * .5));
    [['aL', 0, -1], ['aR', 1, 1]].forEach(([k, i, d]) => { const a = o[k] || [0, .25]; arms[i].rotation.set(-a[0], 0, a[1] * d, 'ZXY'); }); (o.legs || [0, 0]).forEach((a, i) => legs[i].rotation.x = a); head.rotation.set(...(o.head || [0, 0, 0])); tail.rotation.set(.25 + (o.tail || 0), 0, 0);
    const e = o.eye ?? 1; eyes.forEach((g, i) => { g.visible = e > .12; g.scale.set(e > 1 ? e : 1, e, 1); g.userData.p.position.set((o.look?.[0] || 0) * .03, (o.look?.[1] || 0) * .03, e > 1.1 ? .022 : 0); g.userData.p.scale.setScalar(e > 1.1 ? .75 : 1); }); lids.forEach(l => l.visible = e <= .12);
    brows.forEach((b, i) => { b.position.y = .295 + (o.brow || 0) * .035 + (e > 1 ? .04 : 0); b.rotation.z = (i ? 1 : -1) * (o.ang || 0); }); mouth.scale.set(1, .25 + (o.mouth || 0) * 1.0, .75); mouth.position.y = -.17 - (o.mouth || 0) * .05; dome.visible = col.visible = !!o.dive; mallet.visible = !!o.mallet; } };
}
