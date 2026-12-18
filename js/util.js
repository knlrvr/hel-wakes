import * as THREE from 'three';
import { PATH } from './level.js';
import { block } from './shapes.js';
import { comic } from './comic.js';
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
export function rng(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); }
export const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1, y * 2.1) * .3 + noise(x * 4.3, y * 4.3) * .15;

// ---- route maths: turn a world position into "how far along, how far sideways"
const SEG = []; let total = 0;
for (let i = 0; i < PATH.length - 1; i++) {
  const [x, z, h, w] = PATH[i], [x2, z2, h2_, w2] = PATH[i + 1], dx = x2 - x, dz = z2 - z, len = Math.hypot(dx, dz);
  SEG.push({ x, z, h, w, dh: h2_ - h, dw: w2 - w, tx: dx / len, tz: dz / len, len, s: total }); total += len;
}
export const TOTAL = total;
export const S = ([i, f]) => i >= SEG.length ? total : SEG[i].s + f * SEG[i].len;
const R = {};
export function route(x, z, out = R) {
  let best = 1e9, sh = 0, sw = 0, sum = 0;
  for (let i = 0; i < SEG.length; i++) {
    const g = SEG[i], rx = x - g.x, rz = z - g.z, t = clamp(rx * g.tx + rz * g.tz, 0, g.len), px = g.x + g.tx * t, pz = g.z + g.tz * t;
    const ex = x - px, ez = z - pz, d2 = ex * ex + ez * ez, k = 1 / (d2 * d2 * d2 + 1e-3), f = t / g.len;
    sh += (g.h + g.dh * f) * k; sw += (g.w + g.dw * f) * k; sum += k;
    if (d2 < best) { best = d2; out.s = g.s + t; out.px = px; out.pz = pz; out.tx = g.tx; out.tz = g.tz; out.off = ex * -g.tz + ez * g.tx; }
  }
  out.d = Math.sqrt(best); out.h = sh / sum; out.w = sw / sum; return out;
}
export function at(a, off = 0) { const [i, f] = a, g = SEG[Math.min(i, SEG.length - 1)], l = f * g.len; return { x: g.x + g.tx * l - g.tz * off, z: g.z + g.tz * l + g.tx * off, yaw: Math.atan2(g.tx, g.tz) }; }
export function atS(s, off = 0) { let i = SEG.findIndex(g => s < g.s + g.len); if (i < 0) i = SEG.length - 1; return at([i, (s - SEG[i].s) / SEG[i].len], off); }

// ---- mesh building: merge many coloured shapes into one draw call
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), V = new THREE.Vector3(), V2 = new THREE.Vector3();
export const T = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const C1 = new THREE.Color(), C2 = new THREE.Color(), CC = new THREE.Color();
// Colours that are metal: anything painted with them catches an inked highlight.
const SHINY = new Set(); export const shiny = (...c) => { for (const x of c) SHINY.add(x); };
export class Bag {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; this.base = new THREE.Matrix4(); }
  at(m) { this.base.copy(m || new THREE.Matrix4()); return this; }
  // color: one colour, [top, bottom] for a painted gradient, or (x,y,z)=>colour. Planes that face up are painted lighter, undersides cooler.
  add(geo, color, m, { glow = 0, jit = 0, smooth: sm = false } = {}) { if (!glow && SHINY.has(color)) glow = -1;
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, K = g.attributes.shade, carved = geo.userData.cut; if (carved) { jit = 0; sm = false; } else jit *= .35;
    g.boundingBox || g.computeBoundingBox(); const lo = g.boundingBox.min.y, hi = g.boundingBox.max.y;
    const fn = typeof color === 'function', arr = Array.isArray(color); if (!fn) { C1.set(arr ? color[0] : color); C2.set(arr ? color[1] : color); }
    M.copy(this.base); if (m) M.multiply(m); const flip = M.determinant() < 0, nm = new THREE.Matrix3().getNormalMatrix(M), start = this.p.length;
    for (let i = 0; i < P.count; i++) {
      V.fromBufferAttribute(P, i); const t = hi > lo ? (V.y - lo) / (hi - lo) : 1; if (fn) CC.set(color(V.x, V.y, V.z)); else CC.copy(C2).lerp(C1, t); if (K && glow < 1.5) CC.multiplyScalar(K.getX(i));
      if (jit) { const a = Math.round(V.x * 97), b = Math.round(V.y * 89), c = Math.round(V.z * 83); V.x += (h2(a + b * 7, c) - .5) * jit; V.y += (h2(b + c * 5, a) - .5) * jit; V.z += (h2(c + a * 3, b) - .5) * jit; }
      V.applyMatrix4(M); this.p.push(V.x, V.y, V.z); this.c.push(CC.r, CC.g, CC.b); this.g.push(glow);
      if (sm) { V2.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(V2.x, V2.y, V2.z); } else this.n.push(0, 1, 0);
    }
    const p = this.p;
    if (flip) for (let i = start; i < p.length; i += 9) for (let k = 0; k < 3; k++) for (const A of [p, this.n, this.c]) { const t = A[i + 3 + k]; A[i + 3 + k] = A[i + 6 + k]; A[i + 6 + k] = t; }
    if (!sm) for (let i = start; i < p.length; i += 9) {
      const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      for (let k = 0; k < 9; k += 3) { this.n[i + k] = nx; this.n[i + k + 1] = ny; this.n[i + k + 2] = nz; if (glow < 1.5) { const f = 1 + .2 * ny, u = Math.max(0, -ny) * .2, c = this.c, q = i + k, g = (c[q] + c[q + 1] + c[q + 2]) / 3; c[q] = (c[q] * (1 - u) + g * .75 * u) * f; c[q + 1] = (c[q + 1] * (1 - u) + g * .6 * u) * f; c[q + 2] = (c[q + 2] * (1 - u) + g * 1.5 * u) * f; } }
    }
    return this;
  }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('glow', new THREE.Float32BufferAttribute(this.g, 1)); g.computeBoundingSphere(); return g; }
  mesh(mat, shadow = true) { const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = shadow; m.receiveShadow = true; return m; }
}
// Anything big enough to read gets bevelled edges.
export const box = (w = 1, h = 1, d = 1) => Math.max(w, h, d) > .3 && Math.min(w, h, d) > .04 ? block(w, h, d) : new THREE.BoxGeometry(w, h, d);
export const cyl = (a = .5, b = .5, h = 1, n = 7) => new THREE.CylinderGeometry(a, b, h, n);
export const cone = (r = .5, h = 1, n = 6) => new THREE.ConeGeometry(r, h, n);
export const ico = (r = .5, d = 0) => new THREE.IcosahedronGeometry(r, d);
export const ball = (r = .5, a = 12, b = 9) => new THREE.SphereGeometry(r, a, b);
export const torus = (r, t, a = 6, b = 16, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, a, b, arc);

// ---- the house material: painted vertex colours, glow channel, rim light, hit flash
export const shared = { uTime: { value: 0 }, uRim: { value: new THREE.Color('#ffc9e8') }, fog: { value: new THREE.Color() }, fogD: { value: .01 } };
function patch(sh) {
  Object.assign(sh.uniforms, this.userData.u, { uRim: shared.uRim }); comic(sh, 1);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=glow;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; uniform vec3 uRim,uTint; uniform float uFlash,uGlow,uRimK;')
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vColor.rgb*max(vGlow,0.)*uGlow; diffuseColor.rgb*=uTint; cShine=max(-vGlow,0.);')
    .replace('#include <opaque_fragment>', 'float rm=smoothstep(.5,.58,pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.))*.6; outgoingLight+=uRim*rm*uRimK*(.4+.6*saturate(normal.y+.4)); outgoingLight=mix(outgoingLight,vec3(2.2,2.,1.8),uFlash);\n#include <opaque_fragment>');
}
export function paint({ rim = .35, tint = '#ffffff', glow = 1, side = THREE.FrontSide, transparent = false, opacity = 1 } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side, transparent, opacity });
  m.userData.u = { uTint: { value: new THREE.Color(tint) }, uFlash: { value: 0 }, uGlow: { value: glow }, uRimK: { value: rim } };
  m.onBeforeCompile = patch; return m;
}
