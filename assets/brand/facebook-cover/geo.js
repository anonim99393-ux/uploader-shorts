import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE, mergeGeometries };
// ---------- geometry helpers ----------
const col = new THREE.Color();
export function paint(g, c, fn) { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); if (g.attributes.uv1) g.deleteAttribute('uv1');
  const n = g.attributes.position.count, a = new Float32Array(n * 3), p = g.attributes.position;
  for (let i = 0; i < n; i++) { col.set(fn ? fn(p.getX(i), p.getY(i), p.getZ(i)) : c); a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
export const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))); return g; };
export const box = (w, h, d, c, ...r) => at(paint(new THREE.BoxGeometry(w, h, d), c), ...r);
export const cyl = (a, b, h, c, s = 48, ...r) => at(paint(new THREE.CylinderGeometry(a, b, h, s), c), ...r);
export const sph = (r0, c, ...r) => at(paint(new THREE.SphereGeometry(r0, 48, 32), c), ...r);
export const cap = (r0, l, c, ...r) => at(paint(new THREE.CapsuleGeometry(r0, l, 14, 32), c), ...r);
export function rbox(w, h, d, r, c, ...rest) { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - r, bevelEnabled: true, bevelThickness: r / 2, bevelSize: r / 2, bevelSegments: 6, curveSegments: 10 }); g.translate(0, 0, -(d - r) / 2); g.computeVertexNormals(); return at(paint(g, c), ...rest); }
export const vmat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: 0, ...o });
export const mesh = (gs, m = vmat(), sh = true) => { const x = new THREE.Mesh(Array.isArray(gs) ? mergeGeometries(gs) : gs, m); x.castShadow = x.receiveShadow = sh; return x; };
export const basic = (c, o = 1, extra = {}) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1, ...extra });
