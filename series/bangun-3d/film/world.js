import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry, hash, clamp, lerp } from '/core/lib.js';
export { THREE, mergeGeometries };
export const SURF = 10, F = 2.0;
// ---------- shared GLSL: water colour, sky, caustics; replaces three's fog so every material gets it ----------
export const GL = `
#define SURF 10.0
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return .5*vn(p)+.28*vn(p*2.1+7.)+.14*vn(p*4.3+3.)+.08*vn(p*8.7); }
vec3 waterCol(vec3 d,float n){ float k=smoothstep(-.55,.95,d.y);
  vec3 a=mix(vec3(.020,.33,.52),vec3(.045,.60,.74),smoothstep(0.,.45,k)); a=mix(a,vec3(.50,.93,.93),smoothstep(.45,1.,k));
  vec3 b=mix(vec3(.010,.035,.115),vec3(.030,.110,.260),smoothstep(0.,.5,k)); b=mix(b,vec3(.10,.27,.46),smoothstep(.5,1.,k));
  return mix(a,b,n); }
vec3 skyCol(vec3 d,float n,float t){ float y=max(d.y,0.); vec3 a=mix(vec3(.74,.92,.98),vec3(.13,.50,.90),pow(y,.55));
  vec2 q=d.xz/(d.y+.12)*1.1+t*.01; float c=smoothstep(.47,.72,fb(q)); a=mix(a,vec3(1.),c*.92*smoothstep(.02,.16,d.y));
  vec3 b=mix(vec3(.10,.17,.34),vec3(.02,.04,.13),pow(y,.5)); return mix(a,b,n); }
float caus(vec2 p,float t){ p=mod(p*1.5,6.2831853)-250.; vec2 i=p; float c=1.; for(int n=0;n<3;n++){ float u=t*(1.-(3.5/float(n+1))); i=p+vec2(cos(u-i.x)+sin(u+i.y),sin(u-i.y)+cos(u+i.x));
   c+=1./length(vec2(p.x/(sin(i.x+u)/.005),p.y/(cos(i.y+u)/.005))); } c/=3.; c=1.17-pow(c,1.4); return clamp(pow(abs(c),8.),0.,1.); }`;
const C = THREE.ShaderChunk;
C.fog_pars_vertex = `#ifdef USE_FOG
varying vec3 vWP;
#endif`;
C.fog_vertex = `#ifdef USE_FOG
vec4 wp4=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp4=instanceMatrix*wp4;
#endif
vWP=(modelMatrix*wp4).xyz;
#endif`;
C.fog_pars_fragment = `#ifdef USE_FOG
varying vec3 vWP; uniform vec3 fogColor; uniform float fogNear; uniform float fogFar;
${GL}
#endif`;
C.fog_fragment = `#ifdef USE_FOG
{ vec3 dv=vWP-cameraPosition; float L=length(dv); vec3 dr=dv/L; float n=fogFar;
  float ca=cameraPosition.y, fa=vWP.y; float under = (ca<SURF&&fa<SURF)?1.:(ca<SURF)?(SURF-ca)/(fa-ca):(fa<SURF)?(SURF-fa)/(ca-fa):0.;
  if(fa<SURF){ vec3 nn=normalize(cross(dFdx(vWP),dFdy(vWP))); float up=clamp(abs(nn.y)*1.2-.1,0.,1.);
    float c=caus(vWP.xz+vWP.y*.35,fogNear*.9); gl_FragColor.rgb*=1.+c*up*mix(1.25,.6,n)*exp(-L*.03); }
  vec3 ab=1.-exp(-L*under*vec3(.030,.017,.014)); gl_FragColor.rgb=mix(gl_FragColor.rgb,waterCol(dr,n),ab);
  if(ca>SURF&&fa>=SURF) gl_FragColor.rgb=mix(gl_FragColor.rgb,skyCol(vec3(dr.x,.03,dr.z),n,0.),1.-exp(-L*.004)); }
#endif`;
export const fog = new THREE.Fog(0, 0, 0);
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
// ---------- environment ----------
export function env(scene) {
  const U = { t: { value: 0 }, n: { value: 0 } }, E = { U };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: `varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 d; uniform float t,n; ${GL} void main(){ vec3 q=normalize(d); vec3 c=cameraPosition.y<SURF?waterCol(q,n):skyCol(q,n,t);
      if(n>.5&&cameraPosition.y>=SURF){ vec2 g=q.xz/(q.y+.3)*60.; c+=step(.993,h21(floor(g)))*smoothstep(.5,.1,length(fract(g)-.5))*.9; } gl_FragColor=vec4(c,1.); }` })); dome.renderOrder = -10; scene.add(dome); E.dome = dome;
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(340, 340).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: U, vertexShader: `varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `varying vec3 w; uniform float t,n; ${GL}
    float H(vec2 p){ return fb(p*.45+t*.12)+.5*fb(p*1.3-t*.2)+.22*vn(p*4.+t*.8); }
    void main(){ vec3 v=w-cameraPosition; float L=length(v); vec3 d=v/L; float e=.12+L*.004; float h=H(w.xz); vec3 nn=normalize(vec3((h-H(w.xz+vec2(e,0)))/e*.55,1.,(h-H(w.xz+vec2(0,e)))/e*.55));
      if(cameraPosition.y<SURF){ float c=clamp(dot(d,nn),0.,1.); float win=smoothstep(.60,.80,c); vec3 a=waterCol(vec3(d.x,.55,d.z),n); vec3 s=mix(vec3(.80,.99,.98),vec3(.18,.36,.55),n); vec3 q=mix(a*.96,s,win); float ca=caus(w.xz*.8,t*.9); q+=ca*mix(.45,.12,n);
        float f=1.-exp(-L*.030); q=mix(q,waterCol(d,n),f); gl_FragColor=vec4(q,1.); }
      else { vec3 r=reflect(d,nn); r.y=abs(r.y); float fr=.03+.97*pow(1.-clamp(dot(-d,nn),0.,1.),5.); vec3 base=mix(mix(vec3(.02,.58,.66),vec3(.10,.80,.78),smoothstep(.7,1.15,h)),vec3(.02,.09,.2),n);
        vec3 q=mix(base,skyCol(r,n,t),fr*.8); float sp=pow(max(dot(r,normalize(vec3(.45,.75,.4))),0.),90.); q+=sp*mix(1.,.3,n); q+=smoothstep(1.13,1.24,h)*.35*(1.-n); q=mix(q,skyCol(vec3(d.x,.03,d.z),n,t),1.-exp(-L*.006)); gl_FragColor=vec4(q,mix(.80,.97,clamp(L/50.,0.,1.))); } }` })); surf.position.y = SURF; surf.renderOrder = 5; scene.add(surf);
  // sand
  const sg = new THREE.PlaneGeometry(120, 120, 150, 150).rotateX(-Math.PI / 2), p = sg.attributes.position; const nz = (x, z) => Math.sin(x * .31 + 1.3) * Math.cos(z * .27) * .5 + Math.sin(x * .13 - z * .17) * .7;
  E.ground = (x, z) => { const r = Math.hypot(x, z), k = clamp((r - 7) / 9); return nz(x, z) * k + (r > 26 ? (r - 26) * .05 : 0) + Math.sin(z * 3.1 + Math.sin(x * .9) * 1.2) * .025; };
  for (let i = 0; i < p.count; i++) p.setY(i, E.ground(p.getX(i), p.getZ(i))); sg.computeVertexNormals();
  const sand = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: '#ecd09a', roughness: .95 })); sand.receiveShadow = true; scene.add(sand);
  // rocks + corals
  const R = mulberry(11), gs = [], CO = ['#ff6f61', '#ff9f43', '#e84393', '#a55eea', '#ffd166', '#2ec4b6'];
  const rock = (x, z, s) => { const g = new THREE.IcosahedronGeometry(1, 3), q = g.attributes.position; const o = R() * 50; for (let i = 0; i < q.count; i++) { const a = q.getX(i), b = q.getY(i), c = q.getZ(i); const f = 1 + .22 * Math.sin(a * 3.1 + o) * Math.cos(b * 2.7 + o) + .12 * Math.sin(c * 6 + a * 5 + o); q.setXYZ(i, a * f, b * f, c * f); } g.computeVertexNormals(); gs.push(at(paint(g, null, (a, b) => b > .45 ? '#8fae7c' : '#8d8a8c'), x, E.ground(x, z) + s * .12, z, 0, R() * 6, 0, s * (1 + R() * .5), s * (.6 + R() * .5), s)); };
  const coral = (x, z, s) => { const y = E.ground(x, z), c = CO[R() * CO.length | 0], k = R(); if (k < .4) { const br = (px, py, pz, l, r, ax, az, d) => { gs.push(at(paint(new THREE.CapsuleGeometry(r, l, 3, 7), c), px + Math.sin(az) * -l / 2, py + Math.cos(az) * Math.cos(ax) * l / 2, pz + Math.sin(ax) * l / 2, ax, 0, az)); if (d) for (let i = 0; i < 3; i++) br(px - Math.sin(az) * l, py + Math.cos(az) * Math.cos(ax) * l, pz + Math.sin(ax) * l, l * .72, r * .75, ax + (R() - .5) * 1.4, az + (R() - .5) * 1.5, d - 1); }; br(x, y - .1, z, .5 * s, .1 * s, 0, 0, 2); }
    else if (k < .65) { for (let i = 0; i < 5; i++) { const h = (.5 + R() * .9) * s; gs.push(at(paint(new THREE.CylinderGeometry(.17 * s, .11 * s, h, 12, 1, true), c), x + (R() - .5) * .7 * s, y + h / 2, z + (R() - .5) * .6 * s, (R() - .5) * .3, 0, (R() - .5) * .3)); } }
    else if (k < .85) gs.push(at(paint(new THREE.SphereGeometry(.5 * s, 18, 12), null, (a, b, d) => Math.sin(a * 22 + Math.sin(d * 14) * 2) > 0 ? c : '#fff1d6'), x, y + .1 * s, z, 0, 0, 0, 1, .7, 1));
    else for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 2.2; gs.push(at(paint(new THREE.CapsuleGeometry(.035 * s, 1.1 * s, 3, 6), c), x + Math.sin(a) * .55 * s, y + Math.cos(a) * .55 * s, z, 0, 0, -a)); } };
  for (const [x, z, s] of [[-6.4, -2.5, 1.5], [-7.4, 1.6, .9], [7.6, -2.8, 1.7], [8.6, .8, 1], [-4, -7, 2], [3.6, -8, 2.4], [-11, -8, 3.4], [11, -10, 3.8], [0, -15, 3.6], [-6, 6.2, .55], [6.4, 6, .6], [-15, -1, 2.6], [15, -2, 3]]) rock(x, z, s);
  for (let i = 0; i < 74; i++) { const a = R() * Math.PI * 2, r = 5.6 + Math.pow(R(), 1.4) * 14, x = Math.cos(a) * r, z = Math.sin(a) * r * .9 - 1; if (z > 4.6 && Math.abs(x) < 4.6 || z > 9) continue; if (Math.abs(x - 4.3) < 1.7 && Math.abs(z) < 2) continue; coral(x, z, .6 + R() * .9); }
  { const cs = ['#ff7a59', '#ffb347', '#fff3e0', '#e07a9a', '#c9b79c']; for (let i = 0; i < 46; i++) { const x = (R() - .5) * 11, z = 3.4 + R() * 6.2, y = E.ground(x, z), s = .07 + R() * .1; if (i % 4 === 0) { const st = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, q = k % 2 ? s * .85 : s * 2.1; k ? st.lineTo(Math.cos(a) * q, Math.sin(a) * q) : st.moveTo(q, 0); } gs.push(at(paint(new THREE.ExtrudeGeometry(st, { depth: s * .25, bevelEnabled: true, bevelSize: s * .22, bevelThickness: s * .25, bevelSegments: 2 }), cs[i % 2]), x, y + s * .1, z, -Math.PI / 2, 0, R() * 6)); } else gs.push(at(paint(new THREE.IcosahedronGeometry(s, 1), cs[i % 5]), x, y + s * .2, z, R(), R(), 0, 1.2, .6, 1)); } }
  const reef = mesh(mergeGeometries(gs), vmat({ side: THREE.DoubleSide, roughness: .85 })); scene.add(reef);
  // seaweed: swaying ribbons
  const wg = new THREE.PlaneGeometry(.22, 1, 1, 10); wg.translate(0, .5, 0); { const q = wg.attributes.position; for (let i = 0; i < q.count; i++) q.setX(i, q.getX(i) * (1 - q.getY(i) * .75)); }
  const wm = new THREE.MeshStandardMaterial({ color: '#2fae66', side: THREE.DoubleSide, roughness: .8 }); wm.onBeforeCompile = s => { s.uniforms.uT = U.t; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    float ph=instanceMatrix[3].x*1.7+instanceMatrix[3].z; transformed.x+=sin(uT*1.3+ph+transformed.y*2.6)*.16*transformed.y; transformed.z+=cos(uT*1.0+ph+transformed.y*2.)*.5*transformed.y*transformed.y*.4;`); };
  const W = new THREE.InstancedMesh(wg, wm, 230), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(); let wi = 0;
  for (let c = 0; c < 23; c++) { const a = R() * 6.28, r = 6 + R() * 10, cx = Math.cos(a) * r, cz = Math.sin(a) * r * .8 - 2; for (let k = 0; k < 10; k++) { const x = cx + (R() - .5) * 1.2, z = cz + (R() - .5) * 1.2, bad = z > 1.5 && Math.abs(x) < 7 || Math.abs(x - 4.3) < 1.7 && Math.abs(z) < 2; M.compose(V.set(x, E.ground(x, z) - .05, z), Q.setFromEuler(new THREE.Euler(0, R() * 6, 0)), S.set(1, bad ? .001 : 1 + R() * 1.7, 1)); W.setMatrixAt(wi++, M); } } scene.add(W); W.frustumCulled = false;
  // islets + palms above the surface
  const ig = []; for (const [x, z, s] of [[-26, -52, 9], [22, -64, 13], [46, -44, 8]]) { ig.push(at(paint(new THREE.SphereGeometry(1, 30, 12), null, (a, b) => b > .5 ? '#4fae4e' : '#f7e6bd'), x, SURF - .6, z, 0, 0, 0, s, s * .2, s * .7)); for (let i = 0; i < 9; i++) { const px = x + (R() - .5) * s * 1.1, pz = z + (R() - .5) * s * .6, h = 3 + R() * 2.4; ig.push(cyl(.14, .22, h, '#9a6b3f', 7, px, SURF + h / 2 + .5, pz, 0, 0, (R() - .5) * .3)); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28; ig.push(at(paint(new THREE.SphereGeometry(1, 8, 5), k % 2 ? '#2f9e44' : '#58b947'), px + Math.cos(a) * .95, SURF + h + .35, pz + Math.sin(a) * .95, 0, -a, -.45, 1.15, .09, .3)); } } } E.isl = mesh(mergeGeometries(ig), vmat(), false); scene.add(E.isl);
  // god rays
  const rm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: U, vertexShader: `varying vec2 u; varying float s; void main(){ u=uv; s=modelMatrix[3].x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 u; varying float s; uniform float t,n; void main(){ float a=smoothstep(0.,.5,u.x)*smoothstep(1.,.5,u.x)*smoothstep(0.,.6,u.y)*smoothstep(.86,.6,u.y)*(.55+.45*sin(t*.5+s*2.3)); gl_FragColor=vec4(mix(vec3(.75,1.,.95),vec3(.35,.55,.9),n),a*mix(.17,.06,n)*step(cameraPosition.y,10.)); }` });
  E.rays = []; for (let i = 0; i < 9; i++) { const g = new THREE.PlaneGeometry(1.4 + R() * 1.8, 13); const m = new THREE.Mesh(g, rm); m.position.set(-11 + i * 2.7 + R(), 5, -3.5 - R() * 6); m.rotation.z = -.32; m.renderOrder = 6; scene.add(m); E.rays.push(m); }
  // plankton
  const pp = []; for (let i = 0; i < 260; i++) pp.push((R() - .5) * 26, R() * 9.4, (R() - .5) * 22 + 2); const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
  const dc = document.createElement('canvas'); dc.width = dc.height = 32; { const x = dc.getContext('2d'), q = x.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(.5, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 32, 32); }
  E.plank = new THREE.Points(pg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dc), color: '#dffcff', size: .035, transparent: true, opacity: .55, depthWrite: false })); scene.add(E.plank);
  return E;
}
// ---------- sea life ----------
export function life(scene) {
  const L = {}; const dense = s => s.flatMap((a, i) => i + 1 < s.length ? [0, 1, 2, 3].map(k => a.map((v, j) => v + (s[i + 1][j] - v) * k / 4)) : [a]); const fg = c => mergeGeometries([loft(dense([[.5, .001, .001], [.42, .1, .06], [.22, .19, .1], [0, .22, .11], [-.22, .14, .07], [-.38, .05, .03], [-.42, .045, .02]]), (x, y, z) => c(x, y), 0, 12), fin([[-.38, 0], [-.66, .2], [-.58, 0], [-.66, -.2]], c(9, 0), .02), at(fin([[.12, .18], [-.05, .36], [-.22, .13]], c(9, 0), .02)), sph(.032, '#111820', .34, .05, .066), sph(.032, '#111820', .34, .05, -.066)]);
  const kinds = [fg((x, y) => x === 9 ? '#ff8c1a' : (x > .2 && x < .3 || x > -.1 && x < .03) ? '#ffffff' : '#ff7a1a'), fg((x, y) => x === 9 ? '#ffd93b' : '#2f7bff'), fg((x, y) => x === 9 ? '#ffe34d' : (Math.abs(x - .3) < .07 ? '#20242c' : '#ffe14a')), fg((x, y) => x === 9 ? '#e8fbff' : y > 0 ? '#7fd1de' : '#f4ffff')];
  const S = [[0, 16, 6.2, 5.0, 3.0, .28, 1], [1, 34, 8.6, 5.6, 5.4, -.2, .9], [2, 20, 6.8, 6.4, 6.6, .22, .9], [3, 60, 11, 8, 7.2, -.13, .7]]; const R = mulberry(5);
  L.schools = S.map(([k, n, rx, rz, y, w, s]) => { const m = new THREE.InstancedMesh(kinds[k], wagMat(.12, 1, 11), n); m.frustumCulled = false; m.castShadow = k < 3; scene.add(m); return { m, n, rx, rz, y, w, s, o: Array.from({ length: n }, () => [R() * 1.1 + (R() < .3 ? 3.1 : 0), (R() - .5) * 1.7, (R() - .5) * 1.6, (R() - .5) * 1.3, .75 + R() * .5]) }; });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SS = new THREE.Vector3(), Eu = new THREE.Euler();
  L.update = t => { for (const c of L.schools) { c.m.material.userData.u.uT.value = t; c.o.forEach((o, i) => { const a = t * c.w + o[0], x = Math.cos(a) * (c.rx + o[2]), z = Math.sin(a) * (c.rz + o[3]) - .6, fr = clamp((z - .2) / 2.2) * clamp((4.9 - Math.abs(x)) / 1.4), y = lerp(c.y + o[1], Math.max(c.y + o[1], 6.7 + o[1] * .5), fr * fr * (3 - 2 * fr)) + Math.sin(t * .7 + i) * .15, d = Math.sign(c.w), yaw = Math.atan2(-Math.cos(a) * c.rz * d, -Math.sin(a) * c.rx * d); M.compose(V.set(x, y, z), Q.setFromEuler(Eu.set(0, yaw, 0)), SS.setScalar(c.s * o[4] * .85)); c.m.setMatrixAt(i, M); }); c.m.instanceMatrix.needsUpdate = true; } L.shark.material.userData.u.uT.value = t; mu.value = t; };
  const g = '#6f8597', sh = [loft([[2.6, .02, .03, .02], [2.45, .14, .2, .02], [2.0, .33, .36, 0], [1.3, .5, .46, 0], [.5, .56, .48, 0], [-.4, .46, .38, .02], [-1.3, .28, .22, .05], [-2.0, .13, .1, .08], [-2.4, .08, .06, .1]], (x, y, z, ny) => y < -.08 * (x > 1.6 ? .2 : 1) && ny < .25 ? '#f2f7f8' : g, 0, 20), fin([[.75, .5], [.15, .75, -.15, 1.3], [-.1, .8, -.35, .42]], g, .06), fin([[-2.2, .1], [-2.7, .55, -3.25, 1.15], [-2.85, .3, -2.75, .1], [-2.8, -.2, -3.0, -.55], [-2.5, -.2, -2.2, .02]], g, .05), at(fin([[.9, 0], [.4, -.6, -.35, -1.35], [-.1, -.6, .1, 0]], g, .06), 0, -.18, .4, -1.05), at(fin([[.9, 0], [.4, -.6, -.35, -1.35], [-.1, -.6, .1, 0]], g, .06), 0, -.18, -.4, 1.05), sph(.075, '#0b0f14', 1.98, .12, .32), sph(.075, '#0b0f14', 1.98, .12, -.32), sph(.022, '#fff', 2.03, .15, .38), sph(.022, '#fff', 2.03, .15, -.38)];
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) sh.push(box(.03, .34, .03, '#3e4f5c', 1.05 - i * .12, 0, s * (.47), 0, 0, .15));
  // mouth: dark curve + teeth
  for (let i = -5; i <= 5; i++) { const a = i / 5 * 1.1; sh.push(at(paint(new THREE.ConeGeometry(.035, .1, 4), '#ffffff'), 1.78 + Math.cos(a) * .32, -.2, Math.sin(a) * .27, Math.PI)); } sh.push(at(paint(new THREE.SphereGeometry(.3, 14, 8), '#5a1d28'), 1.8, -.19, 0, 0, 0, 0, 1.05, .16, .9));
  L.shark = mesh(sh, wagMat(.2, 2.4, 3.2)); L.shark.frustumCulled = false; scene.add(L.shark);
  const mu = { value: 0 }, mg = loft([[1.0, .02, .1], [.85, .1, .45], [.45, .17, 1.5], [.05, .16, 2.1], [-.3, .1, 1.5], [-.7, .05, .5], [-.95, .02, .06]], (x, y, z, ny) => ny > 0 ? (Math.abs(z) < .5 && x > .2 && x < .55 && Math.abs(z) > .2 ? '#e9f3f7' : '#31465c') : '#f6fbfc', 0, 30);
  const mm = vmat({ side: THREE.DoubleSide }); mm.onBeforeCompile = s => { s.uniforms.uT = mu; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    float az=abs(transformed.z); transformed.y+=sin(uT*2.1-az*.8)*az*az*.17; transformed.x-=az*az*.09;`); };
  L.manta = mesh([mg, at(paint(new THREE.CylinderGeometry(.03, .008, 1.7, 6), '#31465c'), -1.7, 0, 0, 0, 0, Math.PI / 2 + .02), sph(.05, '#0b0f14', .8, .02, .42), sph(.05, '#0b0f14', .8, .02, -.42), at(fin([[0, 0], [.4, .05], [.42, -.08], [0, -.12]], '#31465c', .05), .85, 0, .3), at(fin([[0, 0], [.4, .05], [.42, -.08], [0, -.12]], '#31465c', .05), .85, 0, -.3)], mm); L.manta.frustumCulled = false; scene.add(L.manta);
  return L;
}
