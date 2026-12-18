// The sculpting kit. Every model is cut from deliberate planes: lofted limbs, bevelled plates,
// chamfered blocks and hand-placed facets. No noise, no raw spheres.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function build(list, shade) { // list: triangles of [x,y,z]
  const g = new THREE.BufferGeometry(), p = [], n = []; for (const t of list) for (const v of t) { p.push(v.x ?? v[0], v.y ?? v[1], v.z ?? v[2]); n.push(0, 1, 0); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); if (shade) g.setAttribute('shade', new THREE.Float32BufferAttribute(shade.flatMap(s => [s, s, s]), 1)); g.userData.cut = true; return g;
}
const xyz = v => Array.isArray(v) ? v : [v.x, v.y, v.z];
function outward(list) { // flip the whole shell if it is inside out
  let cx = 0, cy = 0, cz = 0, k = 0, vol = 0; for (const t of list) for (const v of t) { cx += v[0]; cy += v[1]; cz += v[2]; k++; } cx /= k; cy /= k; cz /= k;
  for (const [a, b, c] of list) { const A = [a[0] - cx, a[1] - cy, a[2] - cz], B = [b[0] - cx, b[1] - cy, b[2] - cz], D = [c[0] - cx, c[1] - cy, c[2] - cz]; vol += A[0] * (B[1] * D[2] - B[2] * D[1]) + A[1] * (B[2] * D[0] - B[0] * D[2]) + A[2] * (B[0] * D[1] - B[1] * D[0]); }
  return vol < 0 ? list.map(([a, b, c]) => [a, c, b]) : list;
}
function skin(rings, cap0 = true, cap1 = true) {
  const L = [], same = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-6, tri = (a, b, c) => { if (!same(a, b) && !same(b, c) && !same(a, c)) L.push([a, b, c]); };
  for (let i = 0; i < rings.length - 1; i++) { const A = rings[i], B = rings[i + 1], n = A.length; for (let k = 0; k < n; k++) { const j = (k + 1) % n; tri(A[k], A[j], B[k]); tri(A[j], B[j], B[k]); } }
  const mid = R => R.reduce((s, v) => [s[0] + v[0] / R.length, s[1] + v[1] / R.length, s[2] + v[2] / R.length], [0, 0, 0]); for (const [R, on, f] of [[rings[0], cap0, 1], [rings.at(-1), cap1, 0]]) if (on) { const m = mid(R); for (let k = 0; k < R.length; k++) { const j = (k + 1) % R.length; f ? tri(m, R[j], R[k]) : tri(m, R[k], R[j]); } }
  return build(outward(L));
}
// Upright form from stacked rings: [y, radiusX, radiusZ, offsetZ, tilt, offsetX]. n sides, a flat plane facing front.
export function loft(rings, n = 8, { open = false, phase = .5 } = {}) { return skin(rings.map(([y, rx, rz = rx, cz = 0, tilt = 0, cx = 0]) => Array.from({ length: n }, (_, i) => { const a = (i + phase) / n * Math.PI * 2, z = Math.cos(a) * rz; return [cx + Math.sin(a) * rx, y + z * tilt, cz + z]; })), !open, !open); }
// Form running along z from a drawn cross-section: rings are [z, scaleX, scaleY, offsetY].
export function hull(profile, rings, { open = false } = {}) { return skin(rings.map(([z, sx, sy, cy = 0]) => profile.map(([x, y]) => [x * sx, cy + y * sy, z])), !open, !open); }
const mir = h => [...h, ...h.slice().reverse().filter(p => Math.abs(p[0]) > 1e-6).map(([x, y]) => [-x, y])];
export const ARCH = mir([[0, 1], [.52, .78], [.94, .25], [.92, -.38], [.55, -.88], [0, -1]]);
export const OCT = mir([[.42, 1], [1, .42], [1, -.42], [.42, -1]]);
export const BEAST = mir([[0, 1], [.46, .84], [.94, .34], [1, -.18], [.66, -.74], [.28, -1]]);
// Tapered form along a curve: horns, claws, tails, branches. r: radii or [wide, high].
export function sweep(pts, r, n = 5, { k = 0, up = [0, 1, .001], phase = .5 } = {}) {
  let P = pts.map(p => V(...p)), Rr = r.map(a => Array.isArray(a) ? a : [a, a]); if (k) { const c = new THREE.CatmullRomCurve3(P), m = Rr; P = c.getPoints(k); Rr = P.map((_, i) => { const t = i / k * (m.length - 1), j = Math.min(m.length - 2, t | 0), f = t - j; return [m[j][0] + (m[j + 1][0] - m[j][0]) * f, m[j][1] + (m[j + 1][1] - m[j][1]) * f]; }); }
  let U = V(...up); const rings = P.map((p, i) => { const d = P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize(); const s = new THREE.Vector3().crossVectors(U, d); if (s.lengthSq() < 1e-5) s.set(1, 0, 0); s.normalize(); U = new THREE.Vector3().crossVectors(d, s).normalize(); return Array.from({ length: n }, (_, q) => { const a = (q + phase) / n * Math.PI * 2; return xyz(p.clone().addScaledVector(s, Math.sin(a) * Rr[i][0]).addScaledVector(U, Math.cos(a) * Rr[i][1])); }); });
  return skin(rings);
}
// Bevelled plate from a drawn outline. both: sharpened on both faces like a blade. bend curves it round the body. dome lifts the middle into facets.
export function plate(out, depth = .05, bevel = .02, { both = false, bend = 0, dome = 0, bendY = 0 } = {}) {
  let o = out; let area = 0; o.forEach((p, i) => { const q = o[(i + 1) % o.length]; area += p[0] * q[1] - q[0] * p[1]; }); if (area < 0) o = o.slice().reverse(); const n = o.length;
  const inn = o.map((p, i) => { const a = o[(i + n - 1) % n], b = o[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1, m = [-u[1] / lu - v[1] / lv, u[0] / lu + v[0] / lv], l2 = m[0] ** 2 + m[1] ** 2, k = Math.min(2 / Math.max(l2, .3), 2.2); return [p[0] + m[0] * bevel * k, p[1] + m[1] * bevel * k]; });
  const z = (p, d) => [p[0], p[1], d - bend * p[0] * p[0] - bendY * p[1] * p[1]], L = [], S = [], h = depth / 2, quad = (A, B, s) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; L.push([A[i], A[j], B[i]], [A[j], B[j], B[i]]); S.push(s, s); } };
  const F = inn.map(p => z(p, h)), E = o.map(p => z(p, both ? 0 : h - bevel)), K = both ? inn.map(p => z(p, -h)) : o.map(p => z(p, -h)); quad(E, F, 1.22); if (both) quad(K, E, 1.22); else quad(K, E, .86);
  const cen = inn.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]); if (dome) { const c = z(cen, h + dome); for (let i = 0; i < n; i++) { L.push([F[i], F[(i + 1) % n], c]); S.push(1); } } else for (const t of THREE.ShapeUtils.triangulateShape(inn.map(p => new THREE.Vector2(...p)), [])) { L.push(t.map(i => F[i])); S.push(1); }
  for (const t of THREE.ShapeUtils.triangulateShape(inn.map(p => new THREE.Vector2(...p)), [])) { L.push([K[t[0]], K[t[2]], K[t[1]]]); S.push(both ? 1 : .8); }
  return build(L, S);
}
export const both = h => mir(h); // mirror a half outline (x >= 0, top to bottom)
// Solid left over after slicing space with planes [nx, ny, nz, distance, shade].
export function cut(planes) {
  const P = planes.map(([x, y, z, d, s = 1]) => { const l = Math.hypot(x, y, z); return { n: V(x / l, y / l, z / l), d, s }; }), L = [], S = [];
  for (const a of P) { const u = Math.abs(a.n.y) < .9 ? V(0, 1, 0) : V(1, 0, 0), s = u.clone().cross(a.n).normalize(), t = a.n.clone().cross(s); let poly = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => a.n.clone().multiplyScalar(a.d).addScaledVector(s, i * 60).addScaledVector(t, j * 60));
    for (const b of P) { if (b === a || poly.length < 3) continue; const out = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], dp = p.dot(b.n) - b.d, dq = q.dot(b.n) - b.d; if (dp <= 1e-5) out.push(p); if ((dp < -1e-5 && dq > 1e-5) || (dp > 1e-5 && dq < -1e-5)) out.push(p.clone().lerp(q, dp / (dp - dq))); } poly = out; }
    for (let i = 1; i < poly.length - 1; i++) { const A = poly[0], B = poly[i], C = poly[i + 1]; const f = B.clone().sub(A).cross(C.clone().sub(A)); if (f.lengthSq() < 1e-12) continue; L.push((f.dot(a.n) > 0 ? [A, B, C] : [A, C, B]).map(xyz)); S.push(a.s); } }
  return build(L, S);
}
const memo = new Map(), once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
// Chamfered block. Chamfers are painted a touch brighter, like a worn edge.
export function block(w = 1, h = 1, d = 1, c = Math.min(w, h, d) * .16) { return once(`b${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${c.toFixed(3)}`, () => { const a = w / 2, b = h / 2, e = d / 2, q = Math.SQRT1_2, P = []; for (const s of [-1, 1]) P.push([s, 0, 0, a], [0, s, 0, b], [0, 0, s, e]); for (const s of [-1, 1]) for (const t of [-1, 1]) P.push([s, t, 0, (a + b - c) * q, 1.2], [s, 0, t, (a + e - c) * q, 1.2], [0, s, t, (b + e - c) * q, 1.2]); return cut(P); }); }
// Cut stone: a handful of large planes. variants are reused.
export function stone(seed = 0, faces = 15, spread = .24) { const v = Math.abs(seed | 0) % 10; return once(`s${v},${faces},${spread}`, () => { const P = [], r = i => { const x = Math.sin((v + 1) * 91.7 + i * 47.3) * 43758.5; return x - Math.floor(x); }; for (let i = 0; i < faces; i++) { const y = 1 - 2 * (i + .5) / faces, a = i * 2.39996 + v + (r(i) - .5) * .7, q = Math.sqrt(1 - y * y); P.push([Math.cos(a) * q, y + (r(i + 50) - .5) * .25, Math.sin(a) * q, 1 - spread * r(i + 99), .93 + .16 * r(i + 7)]); } return cut(P); }); }
// Hand-placed facets, modelled on one side and mirrored. faces index into verts. rim closes the outer edge backwards.
export function sym(verts, faces, { front = false, rim = null, depth = .08, shrink = .9, center = null, shades = null } = {}) {
  const L = [], S = [], c = center || [0, 0, -1e-3]; const put = (pts, s, fr) => { const cx = pts.reduce((m, p) => [m[0] + p[0] / pts.length, m[1] + p[1] / pts.length, m[2] + p[2] / pts.length], [0, 0, 0]); for (let i = 1; i < pts.length - 1; i++) { const [a, b, d] = [pts[0], pts[i], pts[i + 1]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], k = fr ? n[2] : n[0] * (cx[0] - c[0]) + n[1] * (cx[1] - c[1]) + n[2] * (cx[2] - c[2]); L.push(k >= 0 ? [a, b, d] : [a, d, b]); S.push(s); } };
  faces.forEach((f, i) => { for (const m of [1, -1]) { const pts = f.map(j => [verts[j][0] * m, verts[j][1], verts[j][2]]); if (m < 0 && pts.every(p => Math.abs(p[0]) < 1e-6)) continue; put(pts, shades?.[i] ?? 1, front); } });
  if (rim) for (const m of [1, -1]) for (let i = 0; i < rim.length - 1; i++) { const a = verts[rim[i]], b = verts[rim[i + 1]], A = [a[0] * m, a[1], a[2]], B = [b[0] * m, b[1], b[2]], k = p => [p[0] * shrink, p[1] * shrink + (1 - shrink) * .05, p[2] - depth]; put([A, B, k(B), k(A)], .82, false); }
  return build(L, S);
}
export const leaf = (w, h, d = .03, t = .35) => plate(both([[0, h / 2], [w / 2, h / 2 - h * t], [w * .36, -h * .2], [0, -h / 2]]), d, Math.min(w * .22, d), { both: true });
export const tatter = (w, l, d = .025, side = 1) => plate([[-w / 2, 0], [w / 2, 0], [w * .46, -l * .55], [w * .16 * side, -l], [-w * .1 * side, -l * .74], [-w * .4, -l * .86]], d, Math.min(d * .8, w * .12));
// Wing skin between two finger bones, sagging between them, with a scalloped edge.
export function membrane(a0, a1, b0, b1, { sag = .5, scallop = .25, rows = 3, cols = 4 } = {}) { const at = (u, t) => { const s = Math.sin(Math.PI * u), k = t * (1 - scallop * s * t), m = (p, q) => p + (q - p) * k, A = [0, 1, 2].map(i => m(a0[i], a1[i])), B = [0, 1, 2].map(i => m(b0[i], b1[i])); return [0, 1, 2].map(i => A[i] + (B[i] - A[i]) * u + (i === 1 ? -sag * s * t : 0)); }, L = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const p = at(c / cols, r / rows), q = at((c + 1) / cols, r / rows), s = at(c / cols, (r + 1) / rows), t = at((c + 1) / cols, (r + 1) / rows); L.push([p, q, s], [q, t, s]); } return build(L); }
// A folded petal: four triangles.
export const petal = () => once('petal', () => build((T => T.concat(T.map(([a, b, c]) => [a, c, b].map(p => [p[0], p[1] - .015, p[2]]))))([[[0, 0, 0], [.5, .12, .55], [0, 0, .5]], [[0, 0, 0], [0, 0, .5], [-.5, .12, .55]], [[.5, .12, .55], [0, .1, 1], [0, 0, .5]], [[0, 0, .5], [0, .1, 1], [-.5, .12, .55]]])));
