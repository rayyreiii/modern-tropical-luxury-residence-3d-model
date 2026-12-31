import * as THREE from 'three';
import { rng, type Kit } from './kit';
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type P = [number, number, number];

/** Curved leaf blade: base p, direction d (unit), length, width, droop. */
function leaf(out: number[], p: THREE.Vector3, dir: THREE.Vector3, len: number, wid: number, droop: number, seg = 4, shape = 1) {
  const side = dir.clone().cross(V(0, 0, 1)).normalize(); if (side.lengthSq() < 0.1) side.set(1, 0, 0);
  const at = (t: number) => p.clone().addScaledVector(dir, len * t).add(V(0, 0, -droop * len * t * t)), wd = (t: number) => wid * 0.5 * Math.sin(Math.PI * Math.min(1, t ** shape * 0.94 + 0.05));
  for (let i = 0; i < seg; i++) { const a = i / seg, b = (i + 1) / seg, A = at(a), B = at(b), wa = wd(a), wb = i === seg - 1 ? 0 : wd(b), up = 0.25;
    for (const s of [-1, 1]) { const a1 = A.clone().addScaledVector(side, s * wa).add(V(0, 0, wa * up)), b1 = B.clone().addScaledVector(side, s * wb).add(V(0, 0, wb * up)); const q = s > 0 ? [A, a1, b1, A, b1, B] : [A, b1, a1, A, B, b1]; for (const v of q) out.push(v.x, v.y, v.z); } }
}
const dirOf = (a: number, e: number) => V(Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e));

export function palm(k: Kit, x: number, y: number, h: number, seed: number, s = 1, lean = 0.25) {
  const r = rng(seed), la = r() * 6.28, top = V(x + Math.cos(la) * lean, y + Math.sin(la) * lean, h), pts: P[] = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([x + Math.cos(la) * lean * t * t, y + Math.sin(la) * lean * t * t, h * t]); }
  for (let i = 0; i < 6; i++) k.bar('bark', V(...pts[i]), V(...pts[i + 1]), 0.085 * s * (1 - i * 0.07), 10, 0.085 * s * (1 - (i + 1) * 0.07)); k.cyl('leafLight', top.x, top.y, h - 0.02, h + 0.5 * s, 0.06 * s, 0.035 * s, 10);
  const A: number[] = [], B: number[] = []; const n = 17; for (let f = 0; f < n; f++) { const a = f * 2.399 + r() * 0.3, e = 1.15 - (f / n) * 1.45 + r() * 0.15, L = (1.55 + r() * 0.4) * s, d = dirOf(a, e), droop = 0.55 + 0.25 * (f / n), base = top.clone().add(V(0, 0, 0.42 * s)), at = (t: number) => base.clone().addScaledVector(d, L * t).add(V(0, 0, -droop * L * t * t));
    for (let i = 0; i < 6; i++) k.bar('leafLight', at(i / 6), at((i + 1) / 6), 0.012 * s * (1 - i / 7), 4, 0.012 * s * (1 - (i + 1) / 7));
    const m = 26; for (let i = 3; i < m; i++) { const t = i / m, p = at(t), tan = at(Math.min(1, t + 0.02)).sub(at(t - 0.02)).normalize(), sd = tan.clone().cross(V(0, 0, 1)).normalize(); for (const q of [-1, 1]) leaf(f % 3 ? A : B, p, sd.clone().multiplyScalar(q).addScaledVector(tan, 0.75).add(V(0, 0, 0.12)).normalize(), 0.5 * s * Math.sin(Math.PI * (0.12 + t * 0.82)) ** 0.7, 0.036 * s, 0.35 + r() * 0.2, 2, 0.6); } }
  k.tris('leaf', A); k.tris('leafDark', B);
}
export function plumeria(k: Kit, x: number, y: number, h: number, seed: number) {
  const r = rng(seed), L: number[] = [], D: number[] = [], F: number[] = [], tips: THREE.Vector3[] = [];
  const grow = (p: THREE.Vector3, d: THREE.Vector3, len: number, rad: number, n: number) => { const q = p.clone().addScaledVector(d, len); k.bar('bark', p, q, rad, 9, rad * 0.78); k.ball('bark', q.x, q.y, q.z, rad * 0.8, 1, 8); if (!n) { tips.push(q); return; } const m = n === 3 ? 3 : 2 + (r() > 0.6 ? 1 : 0), o = r() * 6.28; for (let i = 0; i < m; i++) { const a = o + (i / m) * 6.28 + r() * 0.5, nd = d.clone().multiplyScalar(0.75).add(V(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.18)).normalize(); grow(q, nd, len * (0.62 + r() * 0.18), rad * 0.72, n - 1); } };
  grow(V(x, y, -0.15), V(0.06, 0.04, 1).normalize(), h * 0.38, 0.06, 3);
  for (const t of tips) { for (let i = 0; i < 15; i++) { const a = i * 2.4, e = 0.95 - i * 0.075; leaf(i % 2 ? L : D, t, dirOf(a, e), 0.24 + r() * 0.1, 0.085, 0.3, 3, 0.8); } if (r() > 0.35) for (let i = 0; i < 7; i++) { const c = t.clone().add(V((r() - 0.5) * 0.16, (r() - 0.5) * 0.16, 0.12 + r() * 0.07)); for (let j = 0; j < 5; j++) leaf(F, c, dirOf(j * 1.256, 0.45), 0.045, 0.034, 0.3, 2); } }
  k.tris('leaf', L); k.tris('leafDark', D); if (F.length) k.tris('flower', F);
}
export function shrub(k: Kit, x: number, y: number, z: number, s: number, seed: number, mat = 'leaf', kind: 'broad' | 'fern' | 'grass' = 'broad') {
  const r = rng(seed), A: number[] = []; if (kind === 'broad') { for (let i = 0; i < 17; i++) { const a = i * 2.4 + r() * 0.3, e = 1.25 - (i / 17) * 1.0, st = s * (0.35 + r() * 0.35), d = dirOf(a, e), p = V(x, y, z).addScaledVector(d, st); k.bar('leafLight', V(x, y, z), p, 0.006 * s + 0.002, 4); leaf(A, p, dirOf(a, e * 0.35), s * (0.42 + r() * 0.2), s * 0.25, 0.4, 5, 0.75); } }
  else if (kind === 'fern') { for (let i = 0; i < 18; i++) { const a = i * 2.4 + r() * 0.4, e = 1.2 - (i / 18) * 0.9, L = s * (0.7 + r() * 0.3), d = dirOf(a, e), at = (t: number) => V(x, y, z).addScaledVector(d, L * t).add(V(0, 0, -0.6 * L * t * t)); for (let j = 2; j < 15; j++) { const t = j / 15, tan = at(t + 0.02).sub(at(t - 0.02)).normalize(), sd = tan.clone().cross(V(0, 0, 1)).normalize(); for (const q of [-1, 1]) leaf(A, at(t), sd.clone().multiplyScalar(q).addScaledVector(tan, 0.4).normalize(), L * 0.2 * Math.sin(Math.PI * (0.1 + t * 0.86)), L * 0.045, 0.2, 1, 0.6); } } }
  else for (let i = 0; i < 46; i++) { const a = r() * 6.28, e = 0.7 + r() * 0.75; leaf(A, V(x + (r() - 0.5) * 0.08, y + (r() - 0.5) * 0.08, z), dirOf(a, e), s * (0.7 + r() * 0.4), s * 0.03, 0.7, 4, 0.5); }
  k.tris(mat, A);
}
/** `room` is the free distance from the stem to the wall or glass on each side; leaves curl in to stay inside it. */
export function pottedPlant(k: Kit, x: number, y: number, z: number, h: number, seed: number, room: { x0?: number; x1?: number; y0?: number; y1?: number } = {}) {
  const curl = (d: number, lo = Infinity, hi = Infinity) => { const m = d < 0 ? lo : hi; return m === Infinity ? d : m * Math.tanh(d / m); };
  const fit = (a: number[]) => { for (let i = 0; i < a.length; i += 3) { a[i] = x + curl(a[i] - x, room.x0, room.x1); a[i + 1] = y + curl(a[i + 1] - y, room.y0, room.y1); } return a; };
  const p = Math.min(0.42, h * 0.28), q = p * 0.42; k.lathe('terracotta', x, y, z, [[0, 0], [q * 0.8, 0], [q, p], [q * 0.92, p], [q * 0.85, p * 0.9], [0, p * 0.9]], 28);
  const r = rng(seed * 77), A: number[] = [], B: number[] = [], n = 19, H = h - p; for (let i = 0; i < n; i++) { const f = i / n, a = i * 2.4 + r() * 0.5, e = 1.5 - f * 0.75, L = H * (0.72 - 0.38 * f + r() * 0.12), b = V(x + Math.cos(a) * q * 0.2, y + Math.sin(a) * q * 0.2, z + p * 0.9), t = b.clone().addScaledVector(dirOf(a, e), L); k.bar('leafLight', b, V(...(fit(t.toArray()) as [number, number, number])), 0.006, 5, 0.003); leaf(i % 2 ? A : B, t, dirOf(a, 0.75 - f * 0.4), H * (0.27 + r() * 0.06), H * 0.095, 0.55, 9, 0.62); } k.tris('leaf', fit(A)); k.tris('leafDark', fit(B));
}
export function grassTufts(k: Kit, x0: number, y0: number, x1: number, y1: number, z: number, n: number, seed: number, skip: (x: number, y: number) => boolean) {
  const r = rng(seed), A: number[] = [], B: number[] = []; for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); if (skip(x, y)) continue; for (let j = 0; j < 3; j++) { const a = r() * 6.28, l = 0.022 + r() * 0.028, w = 0.0022, dx = Math.cos(a) * l * 0.5, dy = Math.sin(a) * l * 0.5, X = x + (r() - 0.5) * 0.02, Y = y + (r() - 0.5) * 0.02; (j % 2 ? A : B).push(X - w * Math.sin(a), Y + w * Math.cos(a), z, X + w * Math.sin(a), Y - w * Math.cos(a), z, X + dx, Y + dy, z + l); } } k.tris('blade', A); k.tris('leafLight', B);
}

export function buildGarden(k: Kit) {
  const G = -0.15; // garden level
  k.layer = 'site';
  k.box('soil', 0, 0, -0.5, 8, 15, G - 0.05); k.plate('grass', { x0: 0, y0: 0, x1: 8, y1: 3.0 }, [{ x0: 4.55, y0: 1.75, x1: 7.35, y1: 2.8 }], G - 0.05, G); k.box('grass', 0, 13, G - 0.05, 8, 15, G);
  // porch and stepping path to the pivot door
  k.box('andesite', 0.15, 1.75, G, 4.15, 3.0, -0.075); k.box('andesite', 0.45, 1.45, G - 0.02, 2.3, 1.74, G + 0.02); k.box('led', 0.5, 1.752, G + 0.005, 4.1, 1.757, G + 0.015);
  k.box('andesite', 0.7, 0.98, G, 2.05, 1.4, G + 0.02); k.box('andesite', 0.7, 0.5, G, 2.05, 0.92, G + 0.02); k.box('andesite', 0.7, -0.02, G, 2.05, 0.44, G + 0.02);
  // reflecting pool under the tall glazing
  k.box('charcoal', 4.55, 1.75, -0.5, 7.35, 2.8, -0.44); for (const q of [[4.45, 1.65, 7.45, 1.75], [4.45, 2.8, 7.45, 2.9], [4.45, 1.75, 4.55, 2.8], [7.35, 1.75, 7.45, 2.8]]) k.box('andesite', q[0], q[1], -0.5, q[2], q[3], -0.06);
  k.box('water', 4.55, 1.75, -0.13, 7.35, 2.8, -0.125); k.box('led', 4.6, 2.785, -0.2, 7.3, 2.8, -0.185);
  // boundary: low ledgestone planter on the street, side walls
  k.box('ledgestone', 2.5, 0.02, G, 8, 0.2, 0.42); k.box('charcoal', 2.48, 0, 0.42, 8, 0.22, 0.45); k.box('led', 2.55, 0.0, 0.395, 7.95, 0.015, 0.41); k.box('ledgestone', 0, 0.02, G, 0.3, 0.2, 1.3); k.box('charcoal', 0, 0, 1.3, 0.32, 0.22, 1.33); k.box('charcoal', 0.09, -0.005, 0.8, 0.21, 0.02, 1.05); k.box('led', 0.12, -0.012, 0.98, 0.18, -0.005, 1.0);
  k.box('render', 0, 0.2, G, 0.1, 2.4, 1.0); k.box('render', 7.9, 0.2, G, 8, 2.83, 1.0);
  // rear garden: covered deck, stone wall, bench
  k.box('deck', 0.15, 13.0, G, 7.85, 13.95, -0.03, 'x'); k.box('render', 0, 13.0, G, 0.15, 15, 2.3); k.box('render', 7.85, 13.0, G, 8, 15, 2.3); k.box('render', 0, 14.9, G, 8, 15, 2.5); k.box('ledgestone', 0.15, 14.84, G, 7.85, 14.9, 2.4); k.box('charcoal', 0, 14.8, 2.4, 8, 15, 2.45); k.box('led', 0.3, 14.81, 2.38, 7.7, 14.825, 2.398);
  k.box('andesite', 3.6, 14.32, 0.24, 6.2, 14.76, 0.31); k.box('ledgestone', 3.8, 14.42, G, 4.0, 14.76, 0.24); k.box('ledgestone', 5.8, 14.42, G, 6.0, 14.76, 0.24); k.box('led', 3.7, 14.36, 0.23, 6.1, 14.375, 0.24); for (const x of [4.0, 5.4]) k.pillow('fabricBeige', x + 0.2, 14.68, 0.52, 0.46, 0.4, 0.14, 1.3);
  // bollards
  for (const [x, y] of [[0.5, 0.35], [0.5, 1.2], [2.3, 0.65]]) { k.box('charcoal', x - 0.035, y - 0.035, G, x + 0.035, y + 0.035, 0.3); k.box('lamp', x - 0.03, y - 0.03, 0.24, x + 0.03, y + 0.03, 0.275); }
  for (const [x, y] of [[3.3, 0.85], [7.55, 0.7], [7.62, 14.5], [0.6, 14.5]]) { k.cyl('charcoal', x, y, G, G + 0.03, 0.05); k.cyl('lamp', x, y, G + 0.03, G + 0.034, 0.035); }

  k.layer = 'plants';
  plumeria(k, 3.35, 1.05, 2.5, 12); palm(k, 7.5, 0.95, 4.3, 3, 0.95, 0.3); palm(k, 7.05, 0.62, 2.7, 8, 0.72, -0.2);
  const r = rng(9); for (let x = 2.7; x < 7.9; x += 0.3) shrub(k, x, 0.42 + r() * 0.08, G, 0.42 + r() * 0.18, (x * 100) | 0, ['leaf', 'leafDark', 'leafLight'][(r() * 3) | 0], (['broad', 'fern', 'grass'] as const)[(r() * 3) | 0]);
  for (const [x, y, s, q, m, t] of [[6.5, 1.15, 0.62, 1, 'leafDark', 'broad'], [5.7, 1.2, 0.5, 2, 'leaf', 'fern'], [4.9, 1.3, 0.42, 3, 'leafLight', 'grass'], [4.25, 1.4, 0.45, 4, 'leaf', 'fern'], [0.33, 0.55, 0.42, 5, 'leafDark', 'broad'], [0.33, 0.95, 0.4, 6, 'leaf', 'fern'], [0.33, 1.35, 0.4, 7, 'leafLight', 'grass'], [2.75, 1.45, 0.38, 8, 'leafLight', 'grass'], [7.65, 1.7, 0.6, 9, 'leaf', 'broad'], [7.65, 2.35, 0.5, 10, 'leafDark', 'fern'], [2.45, 0.95, 0.32, 11, 'leaf', 'fern'], [3.75, 0.95, 0.4, 13, 'leafDark', 'fern']] as const) shrub(k, x, y, G, s, q, m, t);
  palm(k, 7.35, 14.45, 2.3, 21, 0.75, 0.1); palm(k, 0.65, 14.42, 2.6, 22, 0.75, -0.1); for (let x = 1.1; x < 7.7; x += 0.42) if (x < 3.5 || x > 6.3) shrub(k, x, 14.6, G, 0.45 + r() * 0.25, (x * 70) | 0, ['leaf', 'leafDark', 'leafLight'][(r() * 3) | 0], (['broad', 'fern', 'grass'] as const)[(r() * 3) | 0]);
  for (const [x, y, q, s] of [[4.2, 0.95, 1, 0.16], [4.45, 1.08, 2, 0.1], [6.0, 0.9, 3, 0.13], [2.2, 14.3, 4, 0.14]]) { const g = new THREE.IcosahedronGeometry(s, 2), P = g.attributes.position, z = rng(q * 31), o = [z() * 5, z() * 5]; for (let i = 0; i < P.count; i++) { const f = 1 + 0.13 * Math.sin(P.getX(i) * 19 + o[0]) + 0.1 * Math.cos(P.getY(i) * 23 + o[1]); P.setXYZ(i, P.getX(i) * f * 1.25, P.getY(i) * f, P.getZ(i) * f * 0.7); } g.computeVertexNormals(); k.geo('andesite', g, new THREE.Matrix4().makeTranslation(x, y, G + s * 0.3)); }
  k.layer = 'grassblades'; grassTufts(k, 0.02, 0.2, 7.95, 1.7, G, 26000, 5, (x, y) => (x > 0.68 && x < 2.07) || (x > 4.4 && y > 1.6)); grassTufts(k, 0.17, 13.95, 7.83, 14.8, G, 15000, 6, () => false);

  // street context
  k.layer = 'ctx'; k.box('kerb', -14, -1.3, -0.4, 22, 0, -0.16); k.box('kerb', -14, -1.45, -0.4, 22, -1.3, -0.14); k.box('asphalt', -14, -8, -0.42, 22, -1.45, -0.27); k.box('grass', -14, 0, -0.5, -0.01, 24, -0.17); k.box('grass', 8.01, 0, -0.5, 22, 24, -0.17); k.box('grass', -14, 15, -0.5, 22, 24, -0.17); k.box('grass', -14, -20, -0.5, 22, -8, -0.2);
  k.layer = 'ctx-houses';
  const house = (x0: number, x1: number, y0: number, y1: number, h: number, back = false) => { k.box('neighbour', x0, y0, -0.2, x1, y1, h); k.box('neighbourRoof', x0 - 0.0, y0 - 0.5, h, x1 + 0.0, y1 + 0.3, h + 0.22); const w = x1 - x0, f = back ? y1 : y0 - 0.02; for (const [a, b, z0, z1] of [[0.08, 0.42, 0, 2.4], [0.55, 0.92, 0.6, 2.4], [0.08, 0.5, 3.4, 5.4], [0.6, 0.92, 3.9, 5.4]]) k.box('neighbourGlass', x0 + w * a, f, z0, x0 + w * b, f + 0.02, z1); k.box('slat', x0 + w * 0.44, f - 0.02, 0, x0 + w * 0.53, f + 0.02, h - 0.4, 'z'); };
  house(-8.2, -0.12, 3.6, 13, 6.1); house(8.12, 16.2, 3.4, 13, 6.3); house(-17, -8.6, 3.2, 13, 6.4); house(16.6, 25, 3.6, 13, 6.1); for (const x of [-12, -3.5, 5, 13.5]) house(x, x + 8, -17, -9.6, 6.2, true);
  for (const [x, y, h, q] of [[-2.2, 1.6, 4.6, 31], [-5.5, 1.2, 3.4, 32], [10.4, 1.4, 5.2, 33], [13.5, 1.7, 3.8, 34], [1, -8.8, 5, 38], [9, -8.8, 6, 39]]) palm(k, x, y, h, q, 1.25, 0.4); plumeria(k, 11.8, 1.0, 3, 41); plumeria(k, -3.8, 0.9, 2.8, 42);
  k.layer = 'ctx-rear'; house(-9, -0.4, 17.5, 26, 6.2); house(0, 8, 18, 27, 6.4); house(8.4, 17, 17.6, 26, 6.1); for (const [x, y, h, q] of [[-3, 16.3, 5.5, 35], [3, 16.4, 6.2, 36], [10.5, 16.2, 5.4, 37]]) palm(k, x, y, h, q, 1.25, 0.4); k.layer = 'ctx-houses';
  for (let x = -8; x < 16; x += 0.55) if (x < -0.5 || x > 8.5) shrub(k, x, 0.4 + r() * 0.2, -0.17, 0.6, (x * 50 + 900) | 0, r() > 0.5 ? 'leaf' : 'leafDark', r() > 0.5 ? 'broad' : 'fern');
}
