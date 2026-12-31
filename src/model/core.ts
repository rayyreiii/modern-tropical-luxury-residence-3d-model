import * as THREE from 'three';
import { LIFT, LV, STAIR, TREADS } from '../design/plan';
import type { Kit } from './kit';
import { shrub } from './garden';

/** Floating stair wrapped around the glass lift shaft. */
export function buildCore(k: Kit) {
  const { block: B, width: W, going: G, rise: R, treadT: T } = STAIR;
  k.layer = 'core';
  for (const t of TREADS) {
    const nose = 0.02, e = { ...t }; // 20 mm nosing overlaps the tread below
    if (!t.landing) { if (t.flight === 1) e.y1 += nose; if (t.flight === 2) e.x0 -= nose; if (t.flight === 3) e.y0 -= nose; }
    k.box('walnut', e.x0 + 0.02, e.y0, t.z - T, e.x1 - (t.flight === 3 ? 0 : 0.02), e.y1, t.z, t.landing ? 'x' : t.flight === 2 ? 'y' : 'x');
    // LED strip in the underside, set back from the nosing
    if (!t.landing) t.flight === 2 ? k.box('led', e.x0 + 0.035, e.y0 + 0.08, t.z - T - 0.006, e.x0 + 0.047, e.y1 - 0.08, t.z - T)
      : t.flight === 1 ? k.box('led', e.x0 + 0.1, e.y1 - 0.047, t.z - T - 0.006, e.x1 - 0.1, e.y1 - 0.035, t.z - T) : k.box('led', e.x0 + 0.08, e.y0 + 0.035, t.z - T - 0.006, e.x1 - 0.08, e.y0 + 0.047, t.z - T);
  }
  // steel spine beam under each flight, frames under the landings
  const bw = 0.09, bh = 0.18, off = T + bh / 2 + 0.05, zA = 6 * R, zB = 12 * R, c1 = B.x0 + W / 2, c2 = B.y0 + W / 2, c3 = B.x1 - W / 2;
  k.beam('steel', [c1, B.y1 - 0.05, 0.02], [c1, B.y0 + W - 0.05, zA - off + 0.02], bw, bh);
  k.beam('steel', [B.x0 + W - 0.05, c2, zA - off + 0.06], [B.x1 - W + 0.05, c2, zB - off + 0.02], bw, bh);
  k.beam('steel', [c3, B.y0 + W - 0.05, zB - off + 0.06], [c3, B.y1 + 0.02, LV.U - off - 0.02], bw, bh);
  for (const [x, z] of [[B.x0, zA], [B.x1 - W, zB]] as const) { k.box('steel', x + 0.05, B.y0 + 0.05, z - T - 0.12, x + W - 0.05, B.y0 + 0.14, z - T); k.box('steel', x + 0.05, B.y0 + W - 0.14, z - T - 0.12, x + W - 0.05, B.y0 + W - 0.05, z - T); k.box('steel', x + W / 2 - 0.045, B.y0 + 0.05, z - T - 0.12, x + W / 2 + 0.045, B.y0 + W - 0.05, z - T); }
  k.box('steel', B.x0 + 0.08, B.y0 + 0.06, 0, B.x0 + 0.16, B.y0 + 0.14, zA - T - 0.1); k.box('steel', B.x1 - W + 0.05, B.y0 + 0.06, 0, B.x1 - W + 0.13, B.y0 + 0.14, zB - T - 0.1);
  // risers' small brackets between beam and tread
  for (const t of TREADS) if (!t.landing) { const x = (t.x0 + t.x1) / 2, y = (t.y0 + t.y1) / 2; k.box('steel', x - 0.05, y - 0.05, t.z - T - 0.07, x + 0.05, y + 0.05, t.z - T); }

  // glass balustrade, outer edges: 1.0 m above the pitch line, walnut-capped rail
  const h = 1.0, g = 0.012, gl = (p: [number, number, number][], t: [number, number, number]) => k.prism('glass', p, t);
  const rail = (p: [number, number, number][]) => k.tube('charcoal', p, 0.019, 10);
  const xo = B.x0 + 0.004, yo = B.y0 + 0.004, ya = B.y0 + W;
  gl([[xo, B.y1, 0.12], [xo, ya, zA - 0.12], [xo, ya, zA + h], [xo, B.y1, R + h]], [g, 0, 0]);
  gl([[xo, ya - 0.01, zA - 0.1], [xo, yo, zA - 0.1], [xo, yo, zA + h], [xo, ya - 0.01, zA + h]], [g, 0, 0]);
  gl([[xo + 0.02, yo, zA - 0.1], [B.x0 + W, yo, zA - 0.1], [B.x0 + W, yo, zA + h], [xo + 0.02, yo, zA + h]], [0, g, 0]);
  gl([[B.x0 + W + 0.01, yo, zA - 0.08], [B.x1 - W, yo, zB - 0.12], [B.x1 - W, yo, zB + h], [B.x0 + W + 0.01, yo, zA + h]], [0, g, 0]);
  gl([[B.x1 - W + 0.01, yo, zB - 0.1], [B.x1 - 0.01, yo, zB - 0.1], [B.x1 - 0.01, yo, zB + h], [B.x1 - W + 0.01, yo, zB + h]], [0, g, 0]);
  rail([[xo + 0.006, B.y1, R + h], [xo + 0.006, ya, zA + h], [xo + 0.006, yo + 0.006, zA + h], [B.x0 + W, yo + 0.006, zA + h], [B.x1 - W, yo + 0.006, zB + h], [B.x1 - 0.02, yo + 0.006, zB + h]]);
  // inner handrail on the shaft side and wall handrail on the last flight, 0.90 m
  const xi = B.x0 + W - 0.05, yi = B.y0 + W - 0.05, xj = B.x1 - W + 0.05, hh = 0.9;
  k.tube('walnut', [[xi, B.y1, R + hh], [xi, yi, zA + hh], [xj, yi, zB + hh], [xj, B.y1, LV.U + hh]], 0.022, 10);
  k.tube('walnut', [[B.x1 - 0.07, B.y0 + 0.2, zB + hh], [B.x1 - 0.07, ya, zB + hh], [B.x1 - 0.07, B.y1 + 0.2, LV.U + hh]], 0.022, 10);
  for (let i = 0; i <= 3; i++) { const f = i / 3; k.bar('charcoal', vec(B.x1, ya + 0.1 + f * 1.2, zB + hh - 0.05 + f * (6 * R) * 0.86), vec(B.x1 - 0.07, ya + 0.1 + f * 1.2, zB + hh + f * (6 * R) * 0.86), 0.007, 6); }
  for (const [x, y, z] of [[xi, B.y1 - 0.15, 0], [xi, B.y0 + W + 0.12, 0], [xj, B.y0 + W + 0.12, 1], [xj, B.y1 - 0.15, 1]] as const) { const zr = z ? zB + hh + ((y - ya) / (5 * G)) * 6 * R : R + hh + ((B.y1 - y) / (5 * G)) * 5 * R; k.bar('charcoal', vec(x, y, zr), vec(x + (z ? -0.05 : 0.05), y, zr - 0.02), 0.007, 6); }
  // upper-floor guard beside the lift, over the first flight
  k.layer = 'core-guard'; k.box('glass', B.x0 + 0.02, B.y1 - 0.01, LV.U - 0.05, B.x0 + W + 0.02, B.y1 + 0.002, LV.U + 1.1); k.box('charcoal', B.x0, B.y1 - 0.024, LV.U + 1.1, B.x0 + W + 0.03, B.y1 + 0.016, LV.U + 1.13); k.box('charcoal', B.x0, B.y1 - 0.022, LV.U - 0.06, B.x0 + W + 0.03, B.y1 + 0.012, LV.U + 0.04);

  // dry garden under the stair
  k.layer = 'core'; k.box('charcoal', B.x0 + W + 0.05, B.y0 + 0.02, 0, B.x1, B.y0 + W - 0.02, 0.1); k.box('pebble', B.x0 + W + 0.07, B.y0 + 0.04, 0.1, B.x1, B.y0 + W - 0.04, 0.105);

  for (const [x, y, s, q] of [[5.85, 6.55, 0.3, 61], [6.35, 6.85, 0.24, 62], [7.5, 6.6, 0.4, 63]] as const) shrub(k, x, y, 0.1, s, q, q % 2 ? 'leafDark' : 'leaf', q === 62 ? 'grass' : 'fern');
  for (const [x, y, r] of [[6.1, 6.8, 0.07], [6.62, 6.55, 0.1], [7.1, 6.85, 0.08], [6.75, 6.5, 0.05]]) k.ball('andesite', x, y, 0.1 + r * 0.35, r, 0.6, 14);

  // ---- lift shaft
  const S = LIFT.shaft, C = LIFT.car, D = LIFT.door, p = 0.045;
  k.layer = 'core';
  for (const x of [S.x0, S.x1 - p]) for (const y of [S.y0, S.y1 - p]) k.box('steel', x, y, 0, x + p, y + p, LIFT.top);
  const ring = (z0: number, z1: number) => { k.box('steel', S.x0, S.y0, z0, S.x1, S.y0 + p, z1); k.box('steel', S.x0, S.y1 - p, z0, S.x1, S.y1, z1); k.box('steel', S.x0, S.y0 + p, z0, S.x0 + p, S.y1 - p, z1); k.box('steel', S.x1 - p, S.y0 + p, z0, S.x1, S.y1 - p, z1); };
  ring(0, 0.05); ring(D.h + 0.06, D.h + 0.11); ring(LV.U - 0.2, LV.U); ring(LV.U + D.h + 0.06, LV.U + D.h + 0.11); ring(LIFT.top - 0.06, LIFT.top);
  k.box('glass', S.x0 + p, S.y0 + p, LIFT.top - 0.03, S.x1 - p, S.y1 - p, LIFT.top - 0.018); k.box('black', S.x0 + p, S.y0 + p, -0.1, S.x1 - p, S.y1 - p, 0.005);
  for (const [a, b] of [[0.05, D.h + 0.06], [D.h + 0.11, LV.U - 0.2], [LV.U, LV.U + D.h + 0.06], [LV.U + D.h + 0.11, LIFT.top - 0.06]] as const) {
    k.box('glass', S.x0 + p, S.y0 + 0.016, a, S.x1 - p, S.y0 + 0.028, b); k.box('glass', S.x0 + 0.016, S.y0 + p, a, S.x0 + 0.028, S.y1 - p, b); k.box('glass', S.x1 - 0.028, S.y0 + p, a, S.x1 - 0.016, S.y1 - p, b);
    if (a !== 0.05 && a !== LV.U) k.box('glass', S.x0 + p, S.y1 - 0.028, a, S.x1 - p, S.y1 - 0.016, b);
  }
  // guide rails and drive column on the right side
  k.box('chrome', S.x1 - 0.1, 7.6, 0.02, S.x1 - 0.06, 7.66, LIFT.top - 0.1); k.box('chrome', S.x1 - 0.1, 8.08, 0.02, S.x1 - 0.06, 8.14, LIFT.top - 0.1); k.cyl('chrome', S.x1 - 0.085, 7.87, 0.02, LIFT.top - 0.1, 0.022);
  // landing doors: glass leaf in slim frame, side lights
  for (const [L, z] of [['lift-door-g', 0], ['lift-door-u', LV.U]] as const) {
    k.layer = 'core'; const z1 = z + D.h + 0.06, y0 = S.y1 - p, y1 = S.y1;
    k.box('steel', D.a - 0.05, y0, z, D.a, y1, z1); k.box('steel', D.b, y0, z, D.b + 0.05, y1, z1); k.box('glass', S.x0 + p, y0 + 0.017, z + 0.03, D.a - 0.05, y0 + 0.029, z1); k.box('glass', D.b + 0.05, y0 + 0.017, z + 0.03, S.x1 - p, y0 + 0.029, z1);
    k.box('charcoal', S.x1 - 0.13, S.y1, z + 0.98, S.x1 - 0.055, S.y1 + 0.012, z + 1.18); k.box('led', S.x1 - 0.105, S.y1 + 0.012, z + 1.1, S.x1 - 0.08, S.y1 + 0.014, z + 1.12);
    k.layer = L; for (const [a, b] of [[D.a, (D.a + D.b) / 2], [(D.a + D.b) / 2, D.b]]) { k.box('glass', a + 0.028, y0 + 0.012, z + 0.03, b - 0.028, y0 + 0.022, z1 - 0.03); k.box('steel', a + 0.002, y0 + 0.004, z + 0.01, a + 0.03, y0 + 0.03, z1); k.box('steel', b - 0.03, y0 + 0.004, z + 0.01, b - 0.002, y0 + 0.03, z1); k.box('steel', a, y0 + 0.004, z + 0.005, b, y0 + 0.03, z + 0.04); k.box('steel', a, y0 + 0.004, z1 - 0.035, b, y0 + 0.03, z1); }
    for (const s of [-1, 1]) k.box('chrome', (D.a + D.b) / 2 + s * 0.05 - 0.006, y0 + 0.03, z + 0.85, (D.a + D.b) / 2 + s * 0.05 + 0.006, y0 + 0.06, z + 1.25);
  }
  // platform car, drawn at the ground floor; the viewer moves this layer
  k.layer = 'lift-car';
  k.slab('steel', C, 0.01, 0.05); k.box('walnut', C.x0 + 0.02, C.y0 + 0.02, 0.05, C.x1 - 0.02, C.y1 - 0.02, 0.06, 'y'); k.box('walnut', C.x1 - 0.03, C.y0, 0.06, C.x1, C.y1, 2.12, 'z'); // drive side panel
  k.box('steel', C.x0, C.y0, 2.12, C.x1, C.y1, 2.16); k.box('lamp', C.x0 + 0.12, C.y0 + 0.12, 2.112, C.x1 - 0.12, C.y0 + 0.15, 2.12); k.box('lamp', C.x0 + 0.12, C.y1 - 0.15, 2.112, C.x1 - 0.12, C.y1 - 0.12, 2.12);
  for (const y of [C.y0, C.y1 - 0.025]) k.box('steel', C.x0, y, 0.05, C.x0 + 0.025, y + 0.025, 2.12);
  k.box('glass', C.x0 + 0.004, C.y0 + 0.03, 0.06, C.x0 + 0.014, C.y1 - 0.03, 2.1); k.box('glass', C.x0 + 0.03, C.y0 + 0.004, 0.06, C.x1 - 0.03, C.y0 + 0.014, 2.1);
  k.box('charcoal', C.x1 - 0.045, C.y0 + 0.44, 0.85, C.x1 - 0.03, C.y0 + 0.64, 1.35); k.tube('chrome', [[C.x1 - 0.08, C.y0 + 0.1, 0.92], [C.x1 - 0.08, C.y1 - 0.1, 0.92]], 0.014, 8);
}

const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
