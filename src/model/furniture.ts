import * as THREE from 'three';
import { FURNITURE, LV, type Item } from '../design/plan';
import { rng, type Kit } from './kit';
import { pottedPlant } from './garden';

type Fn = (k: Kit, w: number, d: number, h: number, i: Item) => void;
const legs = (k: Kit, mat: string, w: number, d: number, h: number, r = 0.014, in_ = 0.05) => { for (const x of [in_, w - in_]) for (const y of [in_, d - in_]) k.cyl(mat, x, y, 0, h, r * 0.75, r, 10); };
const vase = (k: Kit, mat: string, x: number, y: number, z: number, s = 1) => k.lathe(mat, x, y, z, [[0, 0], [0.05, 0], [0.085, 0.06], [0.09, 0.13], [0.055, 0.21], [0.032, 0.25], [0.04, 0.28], [0.03, 0.28], [0.02, 0.2]].map(([a, b]) => [a * s, b * s]));
const branches = (k: Kit, x: number, y: number, z: number, s: number, seed: number) => {
  const r = rng(seed); for (let i = 0; i < 7; i++) { const a = r() * 6.28, l = s * (0.7 + r() * 0.5), dx = Math.cos(a) * l * 0.42, dy = Math.sin(a) * l * 0.42; k.tube('bark', [[x, y, z], [x + dx * 0.3, y + dy * 0.3, z + l * 0.5], [x + dx, y + dy, z + l]], 0.004, 5, true);
    for (let j = 0; j < 9; j++) { const t = 0.4 + j * 0.075; k.ball('leafLight', x + dx * t * t * 1.05 + (r() - 0.5) * 0.07, y + dy * t * t * 1.05 + (r() - 0.5) * 0.07, z + l * t + 0.02, 0.022 + r() * 0.014, 0.45, 6); } }
};
const books = (k: Kit, x0: number, x1: number, y: number, z: number, seed: number) => { const r = rng(seed); let x = x0; while (x < x1 - 0.05) { const t = 0.018 + r() * 0.028, h = 0.17 + r() * 0.1; k.box(r() > 0.6 ? 'book2' : r() > 0.4 ? 'cream' : 'book', x, y, z, x + t, y + 0.16, z + h); x += t + 0.002; } };
const lampTable = (k: Kit, x: number, y: number, z: number) => { k.cyl('bronze', x, y, z, z + 0.015, 0.06); k.cyl('bronze', x, y, z + 0.015, z + 0.24, 0.007, 0.007, 8); k.cyl('linen', x, y, z + 0.2, z + 0.4, 0.12, 0.09, 24); k.cyl('lamp', x, y, z + 0.195, z + 0.2, 0.09); };

const wardrobe: Fn = (k, w, d, h) => {
  k.box('walnut', 0, 0, 0, w, d - 0.03, h, 'z'); k.box('black', 0.01, d - 0.03, 0, w - 0.01, d - 0.02, 0.07); const n = Math.max(2, Math.round(w / 0.5));
  for (let i = 0; i < n; i++) { const a = (w * i) / n + 0.003, b = (w * (i + 1)) / n - 0.003; k.box(i % 2 ? 'lacquer' : 'lacquer', a, d - 0.03, 0.08, b, d - 0.004, h - 0.01); k.box('bronze', i % 2 ? a + 0.03 : b - 0.042, d - 0.004, 0.85, i % 2 ? a + 0.042 : b - 0.03, d + 0.012, 1.45); }
};
const bed: Fn = (k, w, d, _h, i) => {
  const king = i.kind === 'bedking', hb = king ? 1.35 : 1.05, W0 = king ? -0.62 : -0.02, W1 = king ? w + 0.62 : w + 0.02;
  if (king) { // full-width upholstered headboard wall with walnut frame
    k.box('walnut', W0 - 0.04, 0, 0, W1 + 0.04, 0.035, hb + 0.05, 'x'); const n = 8; for (let j = 0; j < n; j++) k.rbox('fabricBeige', W0 + ((W1 - W0) * j) / n + 0.004, 0.03, 0.06, W0 + ((W1 - W0) * (j + 1)) / n - 0.004, 0.11, hb, 0.03, 3); k.box('led', W0, 0.005, hb + 0.05, W1, 0.02, hb + 0.062);
  } else { const n = 4; for (let j = 0; j < n; j++) k.rbox('fabricBeige', W0 + ((W1 - W0) * j) / n + 0.003, 0, 0.05, W0 + ((W1 - W0) * (j + 1)) / n - 0.003, 0.08, hb, 0.025, 2); }
  k.box('walnut', 0.03, 0.08, 0.1, w - 0.03, d - 0.02, 0.27, 'y'); k.box('black', 0.15, 0.2, 0, w - 0.15, d - 0.2, 0.1);
  k.rbox('linen', 0.0, 0.1, 0.26, w, d, 0.5, 0.06, 3); k.rbox('linen', -0.025, d * 0.36, 0.3, w + 0.025, d + 0.02, 0.555, 0.05, 3); k.rbox('fabricBeige', -0.035, d * 0.68, 0.31, w + 0.035, d * 0.92, 0.572, 0.04, 3); k.rbox('linen', -0.02, d * 0.32, 0.48, w + 0.02, d * 0.42, 0.585, 0.035, 3);
  const pw = king ? 0.78 : 0.6; for (const c of [w * 0.26, w * 0.74]) { k.pillow('linen', c, 0.26, 0.68, pw, 0.42, 0.2, 1.0); k.pillow('cream', c, 0.42, 0.64, pw * 0.86, 0.38, 0.17, 0.85); } k.pillow('fabricDark', w / 2, 0.58, 0.61, 0.52, 0.3, 0.14, 0.8);
};
const seat = (k: Kit, w: number, d: number, h: number, n: number, mat: string, arm = 0.16) => {
  k.rbox('black', 0.04, 0.06, 0.02, w - 0.04, d - 0.08, 0.1, 0.01, 1); k.rbox(mat, 0, 0, 0.09, w, d, 0.27, 0.05, 3); k.rbox(mat, 0, 0, 0.2, w, 0.2, h * 0.86, 0.07, 3);
  for (const x of [-0.006, w - arm + 0.006]) k.rbox(mat, x, -0.006, 0.2, x + arm, d + 0.006, 0.56, 0.06, 3);
  const cw = (w - 2 * arm) / n; for (let j = 0; j < n; j++) { const a = arm + j * cw; k.rbox(mat, a + 0.004, 0.18, 0.26, a + cw - 0.004, d + 0.015, 0.45, 0.06, 4); k.pillow(mat, a + cw / 2, 0.27, 0.6, cw * 1.0, 0.44, 0.24, 1.32); }
};
const chair: Fn = (k, w, d) => {
  const c = w / 2; for (const [x, y] of [[0.07, 0.08], [w - 0.07, 0.08], [0.07, d - 0.06], [w - 0.07, d - 0.06]]) k.bar('walnut', V(x, y, 0), V(c + (x - c) * 0.82, d / 2 + (y - d / 2) * 0.82, 0.42), 0.012, 8, 0.017);
  k.rbox('fabric', 0.03, 0.04, 0.4, w - 0.03, d - 0.02, 0.48, 0.035, 3);
  const pts: number[] = [], N = 14, M = 4, r0 = w / 2 - 0.045, r1 = w / 2 - 0.005; // curved back shell
  const hi = (j: number) => 0.8 - Math.abs(j / N - 0.5) ** 2 * 0.55, P = (j: number, r: number, t: number) => { const A = Math.PI * (1.08 + (j / N) * 0.84); return [c + Math.cos(A) * r, d * 0.52 + Math.sin(A) * r * 0.98, 0.49 + (hi(j) - 0.49) * t]; };
  for (let i = 0; i < N; i++) { for (let q = 0; q < M; q++) { const t0 = q / M, t1 = (q + 1) / M, a = P(i, r0, t0), b = P(i + 1, r0, t0), e = P(i + 1, r0, t1), f = P(i, r0, t1), a2 = P(i, r1, t0), b2 = P(i + 1, r1, t0), e2 = P(i + 1, r1, t1), f2 = P(i, r1, t1); pts.push(...a, ...f, ...e, ...a, ...e, ...b, ...a2, ...b2, ...e2, ...a2, ...e2, ...f2); }
    const f = P(i, r0, 1), e = P(i + 1, r0, 1), e2 = P(i + 1, r1, 1), f2 = P(i, r1, 1); pts.push(...f, ...f2, ...e2, ...f, ...e2, ...e); }
  k.tris('fabric', pts);
};
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const showerRoom: Fn = (k, w, d, _h, i) => {
  // back and side walls are tiled in tileRooms(); here: tray, screen, fittings. Front is d, screen on the open long side.
  k.box('andesite', 0.01, 0.01, 0, w - 0.01, d - 0.01, 0.006); const wide = i.room === 'bath2';
  if (wide) { k.box('glass', 0, d - 0.012, 0.01, w * 0.55, d - 0.002, 2.1); k.box('charcoal', w * 0.55, d - 0.02, 0, w * 0.55 + 0.015, d + 0.005, 2.1); k.box('charcoal', 0, d - 0.02, 2.1, w * 0.55 + 0.015, d + 0.005, 2.12); }
  else { k.box('glass', 0, d - 0.012, 0.01, w * 0.62, d - 0.002, 2.1); k.box('charcoal', w * 0.62, d - 0.02, 0, w * 0.62 + 0.015, d + 0.005, 2.1); k.box('charcoal', 0, d - 0.02, 2.1, w * 0.62 + 0.015, d + 0.005, 2.12); }
  const cx = wide ? 0.55 : w * 0.45, cy = 0.012; k.box('bronze', cx - 0.015, 0.0, 1.0, cx + 0.015, 0.03, 2.16); k.box('bronze', cx - 0.01, 0.02, 2.14, cx + 0.01, 0.38, 2.16); k.cyl('bronze', cx, 0.38, 2.1, 2.125, 0.13, 0.13, 28); k.box('bronze', cx - 0.09, cy, 1.05, cx + 0.09, 0.06, 1.1);
  k.box('black', w * 0.5 - 0.3, d * 0.5 - 0.02, 0.006, w * 0.5 + 0.3, d * 0.5 + 0.02, 0.009); k.box('marble', cx + 0.25, 0.0, 1.2, Math.min(cx + 0.65, w - 0.02), 0.09, 1.215); for (const o of [0.32, 0.4]) if (cx + o + 0.03 < w) k.cyl('charcoal', cx + o, 0.05, 1.215, 1.38, 0.025);
};
const vanity: Fn = (k, w, d) => {
  const two = w > 1.3; k.box('walnut', 0, 0, 0.45, w, d - 0.02, 0.8, 'x'); k.box('marble', -0.005, 0, 0.8, w + 0.005, d, 0.835); k.box('black', 0.0, d - 0.021, 0.62, w, d - 0.018, 0.626); k.box('led', 0.03, 0.05, 0.442, w - 0.03, 0.07, 0.45);
  for (const c of two ? [w * 0.27, w * 0.73] : [w / 2]) { k.lathe('ceramic', c, d * 0.52, 0.835, [[0, 0], [0.14, 0], [0.185, 0.06], [0.195, 0.12], [0.183, 0.12], [0.16, 0.05], [0, 0.018]], 32); k.tube('bronze', [[c, 0.05, 0.835], [c, 0.05, 1.06], [c, 0.09, 1.09], [c, 0.18, 1.08]], 0.011, 8, true); }
  k.box('led', 0.02, 0.0, 1.03, w - 0.02, 0.02, 1.97); k.box('mirror', 0.0, 0.02, 1.01, w, 0.028, 1.99); vase(k, 'terracotta', two ? w / 2 : w * 0.1, d * 0.4, 0.835, 0.6); if (!two) return; k.rbox('linen', w * 0.46, d * 0.6, 0.835, w * 0.54, d * 0.9, 0.87, 0.015);
};
const curtainRod = 0; void curtainRod;

export const BUILD: Record<string, Fn> = {
  console: (k, w, d, h) => { k.box('marbleGrey', 0, 0, h - 0.04, w, d, h); for (const x of [0.12, w - 0.2]) k.box('walnut', x, 0.04, 0, x + 0.08, d - 0.04, h - 0.04, 'z'); k.box('walnut', 0.12, 0.04, 0.18, w - 0.12, d - 0.04, 0.21); vase(k, 'terracotta', 0.3, d / 2, h, 1.15); branches(k, 0.3, d / 2, h + 0.3, 0.75, 4); k.box('book', w - 0.5, 0.06, h, w - 0.2, 0.28, h + 0.03); k.box('book2', w - 0.48, 0.07, h + 0.03, w - 0.22, 0.27, h + 0.055); k.ball('bronze', w - 0.35, 0.17, h + 0.1, 0.045);
    k.geo('led', new THREE.TorusGeometry(0.47, 0.012, 8, 60), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(w / 2, 0.012, 1.55)); k.geo('mirror', new THREE.CylinderGeometry(0.46, 0.46, 0.02, 60), new THREE.Matrix4().makeTranslation(w / 2, 0.035, 1.55)); },
  screen: (k, w, d, h) => { k.box('charcoal', 0, 0, 0, w, d, 0.03); k.box('charcoal', 0, 0, h - 0.03, w, d, h); for (let y = 0.02; y < d - 0.04; y += 0.085) k.box('walnut', 0.01, y, 0.03, w - 0.01, y + 0.035, h - 0.03, 'z'); },
  rug: (k, w, d) => k.box('rug', 0, 0, 0.001, w, d, 0.016),
  sofa: (k, w, d, h, i) => { seat(k, w, d, h, i.room === 'living' ? 3 : 2, 'fabric'); k.pillow('fabricBeige', 0.36, 0.42, 0.63, 0.46, 0.42, 0.15, 1.15, 0.12); k.pillow('leather', w - 0.38, 0.42, 0.62, 0.42, 0.4, 0.14, 1.15, -0.15); if (i.room === 'living') { k.pillow('fabricDark', w - 0.66, 0.47, 0.6, 0.44, 0.32, 0.13, 1.1, -0.1); k.rbox('fabricBeige', w * 0.43, 0.62, 0.44, w * 0.43 + 0.42, d + 0.03, 0.465, 0.012); k.rbox('fabricBeige', w * 0.43, d + 0.012, 0.2, w * 0.43 + 0.42, d + 0.034, 0.46, 0.01); } },
  armchair: (k, w, d, h) => { k.cyl('walnut', w / 2, d / 2, 0, 0.05, 0.26, 0.26, 32); k.cyl('walnut', w / 2, d / 2, 0.05, 0.2, 0.04); seat(k, w, d - 0.02, h, 1, 'fabricBeige', 0.12); },
  coffee: (k, w, d, h) => { k.rbox('marbleGrey', 0, 0, h - 0.05, w, d * 0.66, h, 0.02); k.box('charcoal', w * 0.2, 0.12, 0.016, w * 0.8, d * 0.54, h - 0.05); k.cyl('walnut', w * 0.62, d * 0.83, 0.016, h - 0.09, 0.24, 0.24, 36); k.box('book', 0.1, 0.12, h, 0.42, 0.36, h + 0.035); k.box('cream', 0.12, 0.14, h + 0.035, 0.38, 0.34, h + 0.06); vase(k, 'ceramic', w * 0.62, d * 0.5, h, 0.7); k.lathe('bronze', w * 0.62, d * 0.83, h - 0.09, [[0, 0], [0.06, 0], [0.13, 0.05], [0.125, 0.055], [0.05, 0.012], [0, 0.01]]); },
  sidetable: (k, w, d, h) => { k.cyl('marble', w / 2, d / 2, h - 0.03, h, w / 2, w / 2, 32); k.cyl('charcoal', w / 2, d / 2, 0.016, h - 0.03, 0.03); k.cyl('charcoal', w / 2, d / 2, 0.016, 0.03, 0.15); vase(k, 'terracotta', w / 2, d / 2, h, 0.6); },
  media: (k, w, d, h) => { k.box('walnut', 0, 0.02, 0.16, w, d, h, 'x'); k.box('led', 0.04, 0.1, 0.152, w - 0.04, 0.12, 0.16); for (let j = 1; j < 4; j++) k.box('black', (w * j) / 4 - 0.002, d - 0.001, 0.16, (w * j) / 4 + 0.002, d + 0.001, h); k.box('charcoal', w / 2 - 0.86, 0.09, 0.78, w / 2 + 0.86, 0.12, 1.76); k.box('screen', w / 2 - 0.85, 0.12, 0.79, w / 2 + 0.85, 0.124, 1.75); k.box('led', w / 2 - 0.8, 0.07, 0.82, w / 2 + 0.8, 0.08, 0.84); vase(k, 'terracotta', 0.2, 0.2, h, 1); vase(k, 'charcoal', w - 0.18, 0.2, h, 0.8); k.box('black', w / 2 - 0.45, 0.2, h, w / 2 + 0.45, 0.3, h + 0.06); },
  mediaslim: (k, w, d, h) => { k.box('walnut', 0, 0.0, 0.2, w, d, h, 'x'); k.box('charcoal', w / 2 - 0.63, 0.02, 0.86, w / 2 + 0.63, 0.05, 1.58); k.box('screen', w / 2 - 0.62, 0.05, 0.87, w / 2 + 0.62, 0.054, 1.57); vase(k, 'ceramic', 0.2, 0.15, h, 0.8); },
  tvwall: (k, w) => { k.box('charcoal', w / 2 - 0.5, 0, 0.95, w / 2 + 0.5, 0.045, 1.53); k.box('screen', w / 2 - 0.49, 0.045, 0.96, w / 2 + 0.49, 0.049, 1.52); k.box('walnut', 0, 0, 0.42, w, 0.24, 0.46, 'x'); books(k, 0.05, 0.38, 0.04, 0.46, 3); vase(k, 'terracotta', w - 0.15, 0.13, 0.46, 0.7); },
  laundry: (k, w, d, h) => { k.box('lacquer', 0, 0, 0.08, w, d - 0.05, h - 0.03); k.box('marbleGrey', 0, 0, h - 0.03, w, d - 0.02, h); for (const x of [0.02, 0.63]) { k.rbox('ceramic', x, 0.03, 0.02, x + 0.59, d - 0.02, h - 0.035, 0.015); k.geo('charcoal', new THREE.TorusGeometry(0.17, 0.025, 10, 32), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x + 0.295, d - 0.015, 0.44)); k.box('black', x + 0.05, d - 0.02, h - 0.14, x + 0.54, d - 0.017, h - 0.07); } k.box('lacquer', 0, 0, 1.5, w, 0.33, 2.3); k.box('led', 0.02, 0.26, 1.49, w - 0.02, 0.28, 1.5); },
  store: (k, w, d, h) => { for (const x of [0, w - 0.02]) k.box('walnut', x, 0, 0, x + 0.02, d, h, 'z'); for (let j = 0; j < 6; j++) { const z = 0.05 + j * 0.45; k.box('walnut', 0.02, 0, z, w - 0.02, d, z + 0.02, 'x'); if (j < 5) for (let q = 0; q < 3; q++) if ((j + q) % 4) k.rbox(q % 2 ? 'cream' : 'fabricBeige', 0.05 + q * 0.4, 0.03, z + 0.02, 0.38 + q * 0.4, d - 0.02, z + 0.24, 0.01); } },
  shower: showerRoom, vanity, wardrobe, bed, bedking: bed, chair,
  wc: (k, w, d) => { k.box('travertine', 0, 0, 0, w, 0.12, 1.1); k.box('marble', 0, 0, 1.1, w, 0.13, 1.12); k.box('bronze', w / 2 - 0.12, 0.12, 0.92, w / 2 + 0.12, 0.128, 1.05); k.rbox('ceramic', w / 2 - 0.18, 0.12, 0.12, w / 2 + 0.18, d - 0.02, 0.4, 0.09, 4); k.rbox('ceramic', w / 2 - 0.185, 0.13, 0.4, w / 2 + 0.185, d - 0.01, 0.435, 0.017, 3); },
  night: (k, w, d, h) => { k.box('walnut', 0, 0, 0.18, w, d, h, 'x'); k.box('black', 0.004, d - 0.001, 0.31, w - 0.004, d + 0.001, 0.316); lampTable(k, w / 2, d / 2 - 0.03, h); k.box('book', w * 0.55, d * 0.55, h, w * 0.95, d * 0.95, h + 0.025); },
  desk: (k, w, d, h) => { k.box('walnut', 0, 0, h - 0.04, w, d, h, 'x'); for (const x of [0.02, w - 0.05]) k.box('charcoal', x, 0.05, 0, x + 0.03, d - 0.05, h - 0.04); k.box('lacquer', w - 0.45, 0.05, h - 0.17, w - 0.05, d - 0.03, h - 0.04); books(k, 0.08, 0.4, 0.04, h, 9); k.box('charcoal', w * 0.42, d * 0.35, h, w * 0.66, d * 0.7, h + 0.012); k.cyl('bronze', w - 0.2, 0.15, h, h + 0.02, 0.07); k.tube('bronze', [[w - 0.2, 0.15, h], [w - 0.2, 0.15, h + 0.38], [w - 0.42, 0.25, h + 0.42]], 0.007, 8); k.cyl('lamp', w - 0.42, 0.25, h + 0.4, h + 0.405, 0.04); },
  tall: (k, w, d, h) => { k.box('walnut', 0, 0, 0.08, w, d - 0.022, h, 'z'); k.box('black', 0, 0, 0, w, d - 0.07, 0.08); k.box('walnut', 0, 0, h, w, d, LV.ceilG, 'x');
    k.box('walnut', 0.003, d - 0.022, 0.09, 0.447, d, h, 'z'); k.box('walnut', 0.453, d - 0.022, 0.09, 0.897, d, h, 'z'); k.box('walnut', 0.903, d - 0.022, 0.09, w - 0.003, d, 0.72, 'z'); k.box('walnut', 0.903, d - 0.022, 1.98, w - 0.003, d, h, 'z');
    for (const x of [0.41, 0.475]) k.box('bronze', x, d, 0.9, x + 0.014, d + 0.025, 1.7); for (const [a, b] of [[0.73, 1.33], [1.345, 1.97]]) { k.box('black', 0.905, d - 0.02, a, w - 0.005, d + 0.002, b); k.box('screen', 0.95, d + 0.002, a + 0.06, w - 0.05, d + 0.004, b - 0.14); k.box('chrome', 0.95, d + 0.02, b - 0.09, w - 0.05, d + 0.035, b - 0.075); } },
  counter: (k, w, d, h) => { // back counter with sink, hob, splashback and wall units
    k.box('lacquer', 0, 0, 0.1, w, d - 0.022, h - 0.03); k.box('black', 0, 0, 0, w, d - 0.08, 0.1); k.box('marble', 0, 0, h - 0.03, w, d + 0.01, h); const n = 4; for (let j = 0; j < n; j++) k.box('lacquer', (w * j) / n + 0.003, d - 0.022, 0.11, (w * (j + 1)) / n - 0.003, d, h - 0.06); k.box('bronze', 0, d - 0.03, h - 0.058, w, d - 0.012, h - 0.034);
    k.box('marble', 0, 0, h, w, 0.015, 1.5); k.box('screen', 0.25, 0.09, h, 1.05, 0.56, h + 0.006); k.box('black', 1.42, 0.12, h, 2.0, 0.53, h + 0.002); k.box('chrome', 1.44, 0.14, h + 0.001, 1.98, 0.51, h + 0.003); k.tube('bronze', [[1.71, 0.06, h], [1.71, 0.06, h + 0.3], [1.71, 0.12, h + 0.38], [1.71, 0.25, h + 0.36], [1.71, 0.27, h + 0.28]], 0.012, 8, true);
    k.box('walnut', 0, 0, 1.5, w, 0.36, 2.5, 'x'); for (let j = 0; j < n; j++) k.box('walnut', (w * j) / n + 0.003, 0.36, 1.49, (w * (j + 1)) / n - 0.003, 0.38, 2.5, 'z'); k.box('walnut', 0, 0, 2.5, w, 0.38, LV.ceilG, 'x'); k.box('led', 0.03, 0.3, 1.488, w - 0.03, 0.32, 1.5);
    k.rbox('walnut', 2.1, 0.05, h, 2.13, 0.33, h + 0.4, 0.01); k.cyl('ceramic', 2.28, 0.2, h, h + 0.16, 0.055); branches(k, 2.28, 0.2, h + 0.14, 0.26, 12); for (const x of [1.14, 1.22, 1.3]) k.cyl('ceramic', x, 0.1, h, h + 0.13, 0.033); },
  island: (k, w, d, h) => { k.box('marble', -0.0, 0, h - 0.05, w, d, h); k.box('marble', 0, 0, 0, 0.05, d, h - 0.05); k.box('marble', w - 0.05, 0, 0, w, d, h - 0.05); k.box('walnut', 0.05, 0.02, 0.08, w - 0.05, d - 0.28, h - 0.05, 'z'); k.box('black', 0.05, 0.05, 0, w - 0.05, d - 0.32, 0.08); k.box('led', 0.06, d - 0.3, h - 0.058, w - 0.06, d - 0.28, h - 0.05);
    k.lathe('ceramic', w * 0.42, d * 0.45, h, [[0, 0], [0.07, 0], [0.2, 0.07], [0.19, 0.075], [0.06, 0.012], [0, 0.01]], 32); for (const [x, y] of [[-0.05, 0.02], [0.06, 0.04], [0, -0.06]]) k.ball('leafLight', w * 0.42 + x, d * 0.45 + y, h + 0.07, 0.042); },
  table: (k, w, d, h) => { k.rbox('walnut', 0, 0.02, h - 0.045, w, d, h, 0.012); for (const y of [0.2, d - 0.32]) k.box('charcoal', w / 2 - 0.3, y, 0, w / 2 + 0.3, y + 0.06, h - 0.045); k.box('charcoal', w / 2 - 0.03, 0.2, 0.3, w / 2 + 0.03, d - 0.26, 0.36); vase(k, 'terracotta', w / 2, d * 0.46, h, 0.85); branches(k, w / 2, d * 0.46, h + 0.2, 0.4, 21);
    for (const x of [0.17, w - 0.17]) for (const y of [0.36, 1.1]) { k.cyl('ceramic', x, y, h, h + 0.012, 0.125, 0.135, 28); k.cyl('charcoal', x, y, h + 0.012, h + 0.02, 0.09, 0.095, 24); } },
  stool: (k, w, d, h) => { for (const [x, y] of [[0.06, 0.06], [w - 0.06, 0.06], [0.06, d - 0.06], [w - 0.06, d - 0.06]]) k.bar('charcoal', V(x, y, 0), V(w / 2 + (x - w / 2) * 0.75, d / 2 + (y - d / 2) * 0.75, h - 0.06), 0.009); k.rbox('fabric', 0.03, 0.03, h - 0.07, w - 0.03, d - 0.03, h, 0.03, 3); k.rbox('fabric', 0.03, 0.0, h - 0.02, w - 0.03, 0.06, h + 0.2, 0.028, 3); k.tube('charcoal', [[0.08, 0.08, 0.24], [w - 0.08, 0.08, 0.24], [w - 0.08, d - 0.08, 0.24], [0.08, d - 0.08, 0.24], [0.08, 0.08, 0.24]], 0.007, 6); },
};

/** Wall finishes, pendants, art and loose pieces that are not plan items. */
function dressing(k: Kit) {
  // living feature wall: full-height marble slab, book-matched, with a walnut side panel
  k.layer = 'g-furn'; for (const [a, b] of [[3.4, 4.75], [4.756, 6.1]]) k.box('marble', 7.825, a, 0, 7.849, b, LV.U); k.layer = 'u-furn'; for (const [a, b] of [[3.4, 4.75], [4.756, 6.1]]) k.box('marble', 7.825, a, LV.U + 0.006, 7.849, b, LV.ceilU);
  for (let y = 6.13; y < 8.5; y += 0.09) { k.layer = 'g-furn'; k.box('slat', 7.83, y, 0, 7.849, y + 0.05, LV.U, 'z'); k.layer = 'u-furn'; k.box('slat', 7.83, y, LV.U, 7.849, y + 0.05, LV.ceilU, 'z'); }
  k.layer = 'u-furn'; k.box('led', 7.8, 3.4, 5.95, 7.82, 8.5, 5.97);
  // chandelier in the double height: 13 glass globes on fine rods
  const r = rng(5); k.cyl('bronze', 5.45, 4.55, 5.97, 6.0, 0.3, 0.3, 40); for (let i = 0; i < 13; i++) { const a = i * 2.4, q = 0.07 * Math.sqrt(i) * 1.05, x = 5.45 + Math.cos(a) * q, y = 4.55 + Math.sin(a) * q, z = 5.35 - i * 0.12 - r() * 0.1; k.bar('bronze', V(x, y, z), V(x, y, 5.98), 0.0025, 5); k.ball('lamp', x, y, z - 0.06, 0.045, 1, 14); k.ball('glass', x, y, z - 0.06, 0.09, 1, 20); k.cyl('bronze', x, y, z + 0.015, z + 0.04, 0.025, 0.02, 12); }
  // island and dining pendants
  k.layer = 'g-furn'; for (const y of [9.95, 10.65]) { k.bar('charcoal', V(5.7, y, 1.95), V(5.7, y, LV.ceilG), 0.003, 5); k.cyl('bronze', 5.7, y, 1.72, 1.95, 0.13, 0.035, 28); k.cyl('lamp', 5.7, y, 1.715, 1.722, 0.11, 0.11, 24); }
  for (const x of [5.66, 5.74]) k.bar('charcoal', V(x, 11.85, 1.86), V(x, 11.85, LV.ceilG), 0.003, 5); k.rbox('bronze', 5.67, 11.25, 1.83, 5.73, 12.45, 1.87, 0.01); k.box('lamp', 5.68, 11.27, 1.822, 5.72, 12.43, 1.83); 
  // art
  const art = (layer: string, z: number, face: string, x: number, y: number, w: number, h: number, m1: string, m2: string) => { k.layer = layer; k.at(x, y, z, ({ 'y+': 0, 'x+': -Math.PI / 2, 'x-': Math.PI / 2, 'y-': Math.PI } as Record<string, number>)[face], () => { k.box('walnut', -w / 2, 0, 0, w / 2, 0.03, h); k.box('cream', -w / 2 + 0.02, 0.03, 0.02, w / 2 - 0.02, 0.032, h - 0.02); k.geo(m1, new THREE.CylinderGeometry(w * 0.27, w * 0.27, 0.002, 40), new THREE.Matrix4().makeTranslation(-w * 0.08, 0.033, h * 0.6)); k.box(m2, -w * 0.34, 0.033, h * 0.2, w * 0.36, 0.035, h * 0.42); }); };
  art('g-furn', 1.15, 'y-', 1.6, 6.35, 0.8, 1.1, 'art', 'art2'); art('g-furn', 1.0, 'x+', 3.05, 11.4, 1.1, 1.2, 'art2', 'art'); art('g-furn', 1.25, 'x+', 0.15, 11.68, 0.9, 0.6, 'art', 'art2');
  art('u-furn', LV.U + 1.2, 'x+', 0.15, 9.5, 1.2, 0.7, 'art', 'art2'); art('u-furn', LV.U + 1.25, 'y+', 0.85, 10.6, 0.8, 0.6, 'art2', 'art'); art('u-furn', LV.U + 1.25, 'y+', 7.1, 10.6, 0.8, 0.6, 'art', 'art2'); art('u-furn', LV.U + 1.0, 'y-', 5.4, 10.5, 0.0001 + 0.7, 1.0, 'art', 'art2');
  // wet-room wall tiles
  const T = 'travertine', t = 0.008; const tile = (l: string, z: number, h: number, x0: number, y0: number, x1: number, y1: number, m = T) => { k.layer = l; k.box(m, x0, y0, z, x1, y1, z + h); };
  tile('g-furn', 0, 2.75, 0.15, 8.35, 0.158, 9.4, 'marbleGrey'); tile('g-furn', 0, 2.75, 0.158, 9.392, 2.95, 9.4); tile('g-furn', 0, 2.75, 0.45, 7.85, 2.2, 7.858);
  const U = LV.U, H = 2.85; tile('u-furn', U, H, 0.15, 6.4, 0.158, 7.9, 'marbleGrey'); tile('u-furn', U, H, 0.158, 6.4, 1.5, 6.408, 'marbleGrey'); tile('u-furn', U, H, 0.45, 8.392, 2.65, 8.4); tile('u-furn', U, H, 2.642, 6.4, 2.65, 8.4);
  tile('u-furn', U, H, 3.15, 12.7, 3.158, 13.7, 'marbleGrey'); tile('u-furn', U, H, 4.742, 11.4, 4.75, 13.7); tile('u-furn', U, 1.6, 3.158, 13.692, 4.742, 13.7, 'marbleGrey'); void t;
  // walnut wall lining in the lounge and hall
  k.layer = 'u-furn'; k.box('walnut', 0.15, 8.5, U, 2.8, 8.512, U + 2.85, 'z'); k.layer = 'g-furn'; k.box('walnut', 3.05, 6.35, 0, 3.062, 6.74, 2.75, 'z'); k.box('walnut', 3.05, 7.51, 0, 3.062, 7.94, 2.75, 'z'); k.box('walnut', 3.05, 8.71, 0, 3.062, 9.57, 2.75, 'z');
  for (const y of [8.0, 9.0]) { /* wall washers */ k.box('bronze', 3.062, y + 0.14, 1.7, 3.1, y + 0.2, 2.0); k.box('lamp', 3.07, y + 0.15, 1.695, 3.095, y + 0.19, 1.7); }
  // closet island ledge, stool and hanging clothes seen through the open niche
  // recessed downlights
  k.layer = 'u-slab'; for (const [x, y] of DOWN_G) { k.cyl('charcoal', x, y, LV.ceilG - 0.004, LV.ceilG + 0.001, 0.045, 0.045, 20); k.cyl('lamp', x, y, LV.ceilG - 0.006, LV.ceilG - 0.003, 0.03, 0.03, 16); }
  k.layer = 'roof'; for (const [x, y] of DOWN_U) { k.cyl('charcoal', x, y, LV.ceilU - 0.004, LV.ceilU + 0.001, 0.045, 0.045, 20); k.cyl('lamp', x, y, LV.ceilU - 0.006, LV.ceilU - 0.003, 0.03, 0.03, 16); }
  // plants
  k.layer = 'g-furn'; pottedPlant(k, 2.55, 3.45, 0, 1.75, 1, { y0: 0.26 }); pottedPlant(k, 3.4, 12.45 - 0.55, 0, 1.3, 2, { x0: 0.32 }); k.layer = 'u-furn'; pottedPlant(k, 0.42, 10.0 + 0.2, U, 0.9, 3, { x0: 0.25 }); pottedPlant(k, 7.5, 10.2, U, 1.5, 4, { x1: 0.33 });
}
export const DOWN_G: [number, number][] = [[1.1, 4.4], [1.1, 5.7], [2.7, 3.7], [2.7, 5.4], [3.75, 7.2], [3.75, 8.8], [6.65, 9.1], [6.65, 10.4], [6.65, 11.7], [4.0, 10.3], [4.0, 11.9], [1.3, 7.1], [0.65, 8.9], [2.2, 8.5], [2.4, 10.4], [2.4, 12.0]];
export const DOWN_U: [number, number][] = [[2.9, 3.3], [2.9, 5.5], [1.0, 3.0], [1.0, 5.7], [0.65, 7.0], [1.9, 7.4], [3.4, 7.4], [1.6, 9.9], [3.6, 9.5], [5.4, 9.7], [7.2, 9.7], [2.0, 11.6], [1.2, 13.2], [6.0, 11.6], [6.8, 13.2], [3.95, 11.6], [3.95, 13.2]];

export function buildFurniture(k: Kit) {
  const up = new Set(['master', 'master-bath', 'dressing', 'lounge', 'bed2', 'bed3', 'bath2']);
  for (const i of FURNITURE) { const u = up.has(i.room); k.layer = u ? 'u-furn' : 'g-furn'; const fn = BUILD[i.kind]; if (!fn) throw new Error('no builder for ' + i.kind); k.item(i, u ? LV.U : 0, (w, d, h) => fn(k, w, d, h, i)); }
  dressing(k);
}
