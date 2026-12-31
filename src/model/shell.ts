import { COLUMNS, DUCTS, LV, SKYLIGHTS, STAIR, WALLS, room, type Opening, type Rect, type Wall } from '../design/plan';
import type { Kit } from './kit';

type Put = (mat: string, a0: number, a1: number, n0: number, n1: number, z0: number, z1: number, grain?: 'z') => void;
const alongX = (w: Rect) => w.x1 - w.x0 > w.y1 - w.y0;

/** a = along the wall, n = across it. */
const putter = (k: Kit, w: Rect): Put => (m, a0, a1, n0, n1, z0, z1, g) => (alongX(w) ? k.box(m, a0, n0, z0, a1, n1, z1, g) : k.box(m, n0, a0, z0, n1, a1, z1, g));

function solid(k: Kit, w: Wall, mat: string, n0: number, n1: number, a0: number, a1: number) {
  const put = putter(k, w); let at = a0;
  const col = (p: number, q: number, z0: number, z1: number) => { // split at the upper floor so floors can be shown alone
    const cuts = [z0, z1]; if (z0 < LV.U && z1 > LV.U) cuts.splice(1, 0, LV.U);
    for (let i = 0; i < cuts.length - 1; i++) { k.layer = (cuts[i] >= LV.U ? 'u' : 'g') + '-shell'; put(mat, p, q, n0, n1, cuts[i], cuts[i + 1]); }
  };
  for (const o of [...(w.op ?? [])].sort((p, q) => p.a - q.a)) {
    col(at, o.a, w.z0, w.z1); if (o.sill) col(o.a, o.b, w.z0, w.z0 + o.sill); col(o.a, o.b, w.z0 + o.head, w.z1); at = o.b;
  }
  col(at, a1, w.z0, w.z1);
}

function glazing(k: Kit, w: Wall, o: Opening) {
  const put = putter(k, w), [n0, n1] = alongX(w) ? [w.y0, w.y1] : [w.x0, w.x1], c = (n0 + n1) / 2, z0 = w.z0 + (o.sill ?? 0), z1 = w.z0 + o.head;
  const L = w.level === 'G' ? 'g' : 'u', f = 0.045, d = 0.04, W = o.b - o.a;
  const bars = o.k === 'curtain' ? [LV.ceilG + 0.2] : [], parts = o.k === 'curtain' ? 4 : o.k === 'slide' ? (W > 3 ? 3 : 2) : W > 1.4 ? 2 : 1;
  const frame = (m: string, a0: number, a1: number, m0: number, m1: number, y0: number, y1: number) => {
    const cut = y0 < LV.U && y1 > LV.U && w.level === 'G' ? [y0, LV.U, y1] : [y0, y1];
    for (let i = 0; i < cut.length - 1; i++) { k.layer = (cut[i] >= LV.U ? 'u' : L) + '-glass'; put(m, a0, a1, m0, m1, cut[i], cut[i + 1]); }
  };
  frame('charcoal', o.a, o.b, c - d, c + d, z1 - f, z1); frame('charcoal', o.a, o.b, c - d, c + d, z0, z0 + 0.03);
  for (let i = 0; i <= parts; i++) { const a = o.a + (W * i) / parts, h = i === 0 ? f : i === parts ? 0 : f / 2; frame('charcoal', a - (i === 0 ? 0 : f - h), a + h, c - d, c + d, z0, z1); }
  for (const b of bars) frame('charcoal', o.a, o.b, c - d - 0.03, c + d + 0.03, b - 0.1, b + 0.1);
  for (let i = 0; i < parts; i++) { const s = o.k === 'slide' ? (i % 2 ? 0.02 : -0.02) : 0, a0 = o.a + (W * i) / parts + f / 2, a1 = o.a + (W * (i + 1)) / parts - f / 2; frame('glass', a0, a1, c + s - 0.005, c + s + 0.005, z0 + 0.03, z1 - f); }
  if (o.k === 'slide') { const a = o.a + W / parts; frame('steel', a + 0.04, a + 0.06, c - 0.09, c - 0.06, z0 + 0.8, z0 + 1.3); }
}

function door(k: Kit, w: Wall, o: Opening) {
  const put = putter(k, w), [n0, n1] = alongX(w) ? [w.y0, w.y1] : [w.x0, w.x1], z0 = w.z0, z1 = w.z0 + o.head, c = (n0 + n1) / 2;
  k.layer = (w.level === 'G' ? 'g' : 'u') + '-doors';
  const trim = (a0: number, a1: number, y0: number, y1: number) => put('charcoal', a0, a1, n0 - 0.008, n1 + 0.008, y0, y1);
  trim(o.a, o.a + 0.03, z0, z1); trim(o.b - 0.03, o.b, z0, z1); trim(o.a, o.b, z1 - 0.03, z1);
  if (o.k === 'open') return;
  const a0 = o.a + 0.033, a1 = o.b - 0.033, hs = o.hinge === 'b' ? a0 + 0.08 : a1 - 0.08;
  if (o.k === 'pivot') { // front door: ribbed walnut, bronze blade pull
    put('walnut', a0, a1, c - 0.03, c + 0.03, z0 + 0.01, z1 - 0.034, 'z');
    for (let a = a0 + 0.02; a < a1 - 0.34; a += 0.055) put('walnut', a, a + 0.035, c - 0.05, c - 0.03, z0 + 0.04, z1 - 0.06, 'z');
    put('bronze', a1 - 0.2, a1 - 0.17, c - 0.1, c - 0.07, z0 + 0.35, z0 + 2.1); put('bronze', a1 - 0.2, a1 - 0.17, c - 0.07, c - 0.03, z0 + 0.5, z0 + 0.53); put('bronze', a1 - 0.2, a1 - 0.17, c - 0.07, c - 0.03, z0 + 1.92, z0 + 1.95);
    put('bronze', a1 - 0.2, a1 - 0.17, c + 0.04, c + 0.07, z0 + 0.8, z0 + 1.6);
  } else {
    put('walnut', a0, a1, c - 0.02, c + 0.02, z0 + 0.008, z1 - 0.034, 'z');
    for (const s of [-1, 1]) { put('charcoal', hs - 0.012, hs + 0.012, s > 0 ? c + 0.02 : c - 0.055, s > 0 ? c + 0.055 : c - 0.02, z0 + 0.94, z0 + 1.06); }
  }
}

export function buildShell(k: Kit) {
  for (const q of WALLS) {
    // ground-floor walls stop inside the slab, below the upper floor finish
    const w = q.level === 'G' && !/left|right/.test(q.id) && q.z1 === LV.U ? { ...q, z1: LV.U - 0.04 } : q;
    const x = alongX(w), [a0, a1, n0, n1] = x ? [w.x0, w.x1, w.y0, w.y1] : [w.y0, w.y1, w.x0, w.x1];
    if (w.stone) { solid(k, w, 'white', n0 + 0.04, n1, a0, a1); solid(k, w, 'ledgestone', n0 - 0.02, n0 + 0.04, a0, a1); }
    else solid(k, w, 'white', n0, n1, a0, a1);
    for (const o of w.op ?? []) if (['window', 'curtain', 'slide'].includes(o.k)) glazing(k, w, o); else door(k, w, o);
  }
  // stone returns on the pylon so it reads as a solid blade
  k.layer = 'g-shell'; k.box('ledgestone', 7.38, 2.8, -0.15, 8, 2.998, LV.U); k.layer = 'u-shell'; k.box('ledgestone', 7.38, 2.8, LV.U, 8, 2.998, LV.ceilU);
  for (const c of COLUMNS) if (c.id[0] === 'B') { k.layer = 'g-shell'; k.box(c.id === 'B2' ? 'walnut' : 'white', c.x0 - 0.002, c.y0 + 0.002, 0, c.x1 + 0.002, c.y1 + 0.002, LV.ceilG); }
  for (const d of DUCTS) { k.layer = 'g-shell'; k.slab(d.id === 'S1' ? 'travertine' : 'white', d, 0, LV.ceilG); k.layer = 'u-shell'; k.slab('travertine', d, LV.U, LV.ceilU); }

  // ---- ground floor finishes
  k.layer = 'g-floor';
  k.box('limestone', 0, 3.0, -0.12, 8, 13.0, -0.001);
  k.box('limestone', 0.15, 3.15, -0.001, 7.85, 6.35, 0); k.box('limestone', 3.05, 6.35, -0.001, 7.85, 12.85, 0);
  k.slab('planks', room('guest'), -0.001, 0.004, 'y'); k.slab('travertine', room('guest-bath'), -0.001, 0.004); k.slab('andesite', room('utility'), -0.001, 0.004);

  // ---- upper floor plate: ceiling below, slab, finish above
  const B = STAIR.block, plates: Rect[] = [{ x0: 0, y0: 2.4, x1: 4.1, y1: 6.25 }, { x0: 0, y0: 6.25, x1: B.x0, y1: 13.85 }, { x0: B.x0, y0: B.y1, x1: 8, y1: 13.85 }];
  k.layer = 'u-slab';
  for (const p of plates) k.slab('white', p, LV.ceilG + 0.02, LV.U - 0.03);
  const inner = (y0: number, y1: number): Rect[] => plates.map((p) => ({ x0: Math.max(p.x0, 0.15), y0: Math.max(p.y0, y0), x1: Math.min(p.x1, 7.85), y1: Math.min(p.y1, y1) }));
  for (const p of inner(3.15, 12.85)) k.slab('ceiling', p, LV.ceilG, LV.ceilG + 0.02);
  k.box('slat', 0.15, 2.4, LV.ceilG, 4.1, 3.0, LV.ceilG + 0.02, 'x'); k.box('slat', 0, 13.0, LV.ceilG, 8, 13.85, LV.ceilG + 0.02, 'x');
  k.layer = 'u-floor';
  const z0 = LV.U - 0.03;
  k.box('planks', 0.15, 2.55, z0, 4.0, 6.4, LV.U, 'y'); k.box('planks', 2.65, 6.4, z0, 4.65, 8.5, LV.U, 'y'); k.box('travertine', 0.15, 6.4, z0, 2.65, 8.4, LV.U);
  k.box('planks', 0.15, 8.4, z0, 4.65, 10.6, LV.U, 'x'); k.box('planks', 4.65, 8.55, z0, 7.85, 10.6, LV.U, 'x');
  k.box('planks', 0.15, 10.6, z0, 3.1, 13.7, LV.U, 'y'); k.box('planks', 4.8, 10.6, z0, 7.85, 13.7, LV.U, 'y'); k.box('travertine', 3.1, 10.6, z0, 4.8, 13.7, LV.U);
  // cove strips on the ground floor ceiling edge facing the double height
  k.layer = 'u-slab'; k.box('led', 4.1, 3.3, 2.86, 4.112, 6.2, 2.885); k.box('led', 4.66, 8.538, 2.86, 7.8, 8.55, 2.885);

  // ---- balcony: cantilevered slab, side blades, glass balustrade
  k.layer = 'u-slab'; k.box('white', 0, 1.35, 2.86, 4.1, 2.4, LV.U - 0.03); k.box('andesite', 0.15, 1.4, LV.U - 0.03, 4.0, 2.4, LV.U - 0.015); k.box('slat', 0.05, 1.4, 2.84, 4.05, 2.4, 2.86, 'x');
  k.layer = 'u-shell'; k.box('white', 0, 1.35, LV.U - 0.03, 0.15, 2.4, LV.roofTop); k.box('white', 4.0, 1.35, LV.U - 0.03, 4.1, 2.4, LV.roofTop);
  k.layer = 'roof'; k.box('white', 0.15, 1.35, 5.95, 4.0, 2.4, LV.roofTop); k.box('slat', 0.15, 1.38, 5.93, 4.0, 2.4, 5.95, 'x'); k.layer = 'u-shell';
  for (let x = 3.62; x < 3.99; x += 0.075) k.box('slat', x, 2.34, LV.U, x + 0.045, 2.42, 5.93, 'z');
  for (let x = 0.17; x < 0.69; x += 0.075) k.box('slat', x, 2.34, LV.U, x + 0.045, 2.42, 5.93, 'z');
  k.layer = 'u-glass';
  for (let i = 0; i < 3; i++) k.box('glass', 0.16 + i * 1.28, 1.39, LV.U - 0.01, 0.16 + (i + 1) * 1.28 - 0.015, 1.402, LV.U + 1.1);
  k.box('charcoal', 0.15, 1.38, LV.U + 1.1, 4.0, 1.412, LV.U + 1.125); k.box('charcoal', 0.15, 1.375, LV.U - 0.02, 4.0, 1.417, LV.U + 0.05);
  k.layer = 'roof'; k.box('led', 0.2, 2.3, 5.9, 3.95, 2.32, 5.93);

  // guards to the low bedroom sills at the rear
  k.layer = 'u-glass'; for (const [a, b] of [[0.5, 2.6], [5.3, 7.4]]) { k.box('glass', a, 13.84, LV.U + 0.4, b, 13.85, LV.U + 1.05); k.box('charcoal', a, 13.83, LV.U + 1.05, b, 13.86, LV.U + 1.08); }
  // timber batten screen and frame on the rear upper facade
  k.layer = 'u-shell'; for (let x = 2.72; x < 5.2; x += 0.09) k.box('slat', x, 13.86, LV.U + 0.02, x + 0.045, 13.92, LV.roofTop - 0.02, 'z');

  // ---- roof
  k.layer = 'roof';
  const R: Rect = { x0: 0, y0: 2.4, x1: 8, y1: 13.85 }, holes = SKYLIGHTS;
  k.plate('ceiling', { x0: 0.15, y0: 2.55, x1: 7.85, y1: 13.7 }, holes, LV.ceilU, LV.ceilU + 0.02);
  k.plate('white', R, holes, LV.ceilU + 0.02, LV.roofTop);
  k.box('white', 0, 1.35, LV.roofTop, 8, 14.3, LV.roofTop + 0.001);
  k.box('white', 4.1, 1.75, LV.ceilU + 0.02, 8, 2.4, LV.roofTop + 0.12); k.box('slat', 4.1, 1.77, LV.ceilU, 8, 3.0, LV.ceilU + 0.02, 'x'); // canopy over the tall glazing
  k.box('white', 0, 13.85, LV.ceilU + 0.05, 8, 14.35, LV.roofTop + 0.12); k.box('slat', 0, 13.93, LV.ceilU + 0.03, 8, 14.33, LV.ceilU + 0.05, 'x');
  for (const [x0, y0, x1, y1] of [[0, 1.35, 8, 1.5], [0, 14.2, 8, 14.35], [0, 1.35, 0.15, 14.35], [7.85, 1.35, 8, 14.35]] as const) if (!(y1 - y0 < 1 && y0 < 2)) k.box('white', x0, y0, LV.roofTop, x1, y1, LV.roofTop + 0.3);
  k.box('white', 0, 1.35, LV.roofTop, 4.1, 1.5, LV.roofTop + 0.3); k.box('white', 4.1, 1.75, LV.roofTop, 8, 1.9, LV.roofTop + 0.3);
  k.box('charcoal', 0, 1.34, LV.roofTop + 0.3, 4.1, 1.52, LV.roofTop + 0.33); k.box('charcoal', 4.1, 1.74, LV.roofTop + 0.3, 8, 1.92, LV.roofTop + 0.33); k.box('charcoal', 0, 14.18, LV.roofTop + 0.3, 8, 14.36, LV.roofTop + 0.33);
  k.box('charcoal', -0.005, 1.35, LV.roofTop + 0.3, 0.17, 14.35, LV.roofTop + 0.33); k.box('charcoal', 7.83, 1.75, LV.roofTop + 0.3, 8.005, 14.35, LV.roofTop + 0.33);
  k.plate('andesite', { x0: 0.15, y0: 1.9, x1: 7.85, y1: 14.2 }, holes, LV.roofTop + 0.001, LV.roofTop + 0.03);
  for (const h of holes) {
    const c = 0.06; k.box('charcoal', h.x0 - c, h.y0 - c, LV.roofTop, h.x1 + c, h.y0, LV.roofTop + 0.18); k.box('charcoal', h.x0 - c, h.y1, LV.roofTop, h.x1 + c, h.y1 + c, LV.roofTop + 0.18);
    k.box('charcoal', h.x0 - c, h.y0, LV.roofTop, h.x0, h.y1, LV.roofTop + 0.18); k.box('charcoal', h.x1, h.y0, LV.roofTop, h.x1 + c, h.y1, LV.roofTop + 0.18); k.box('glass', h.x0, h.y0, LV.roofTop + 0.14, h.x1, h.y1, LV.roofTop + 0.155);
    if (h.x1 - h.x0 > 1.5) for (let x = h.x0 + 0.42; x < h.x1 - 0.1; x += 0.425) k.box('slat', x, h.y0, LV.ceilU + 0.1, x + 0.05, h.y1, LV.ceilU + 0.26, 'y');
  }
  for (let i = 0; i < 6; i++) { const x = 1.1 + (i % 3) * 1.12, y = 10.3 + ((i / 3) | 0) * 1.85; k.push(k.m.clone().identity()); k.prism('solar', [[x, y, 6.42], [x + 1.05, y, 6.42], [x + 1.05, y + 1.72, 6.62], [x, y + 1.72, 6.62]], [0, 0, 0.035]); k.pop(); }
  for (const y of [10.4, 11.6]) { k.rbox('ceramic', 5.6, y, 6.36, 6.5, y + 0.36, 7.0, 0.02); }

  // sheer curtains
  const sheer = (layer: string, x0: number, x1: number, y: number, z0: number, z1: number) => { k.layer = layer; const s = 0.035, n = Math.round((x1 - x0) / s), pos: number[] = []; const Y = (i: number) => y + Math.sin(i * 1.05) * 0.028; for (let i = 0; i < n; i++) { const a = x0 + i * s, b = a + s; pos.push(a, Y(i), z0, b, Y(i + 1), z0, b, Y(i + 1), z1, a, Y(i), z0, b, Y(i + 1), z1, a, Y(i), z1); } k.tris('sheer', pos); };
  sheer('g-furn', 4.2, 4.75, 3.24, 0.02, 3.15); sheer('u-furn', 4.2, 4.75, 3.24, 3.15, 5.96); sheer('g-furn', 6.95, 7.36, 3.24, 0.02, 3.15); sheer('u-furn', 6.95, 7.36, 3.24, 3.15, 5.96);
  sheer('u-furn', 0.25, 0.95, 2.66, LV.U + 0.02, 5.98); sheer('u-furn', 3.3, 3.95, 2.66, LV.U + 0.02, 5.98); sheer('g-furn', 0.3, 0.75, 12.76, 0.02, 2.73); sheer('g-furn', 2.35, 2.85, 12.76, 0.02, 2.73);
  sheer('u-furn', 2.3, 2.95, 13.62, LV.U + 0.02, 5.98); sheer('u-furn', 4.95, 5.45, 13.62, LV.U + 0.02, 5.98);
}
