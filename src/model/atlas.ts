import * as THREE from 'three';
import type { Part } from './index';

/** Packs every flat box face into one lightmap atlas and writes it to the uv1 channel. */
export const ATLAS = 4096;
const density: Record<string, number> = { site: 34, roof: 22, 'g-floor': 64, 'u-floor': 60, core: 46 };
export const bakedQuad = (p: { layer: string; mat: string; kind: string }) => p.kind === 'q' && !p.layer.startsWith('ctx') && !/^(glass|led|lamp|water)/.test(p.mat);
export function packAtlas(parts: Part[]) {
  type C = { g: THREE.BufferGeometry; q: number; w: number; h: number; turn: boolean; x: number; y: number };
  const charts: C[] = [];
  for (const p of parts) {
    if (!bakedQuad(p)) continue; const P = p.geometry.attributes.position.array as Float32Array, n = P.length / 18, d = density[p.layer] ?? 50;
    p.geometry.setAttribute('uv1', new THREE.Float32BufferAttribute(new Float32Array(n * 12), 2));
    for (let i = 0; i < n; i++) { const o = i * 18, l = (a: number, b: number) => Math.hypot(P[o + a] - P[o + b], P[o + a + 1] - P[o + b + 1], P[o + a + 2] - P[o + b + 2]); let w = Math.max(2, Math.round(l(0, 3) * d)) + 2, h = Math.max(2, Math.round(l(3, 6) * d)) + 2; const turn = h > w; if (turn) [w, h] = [h, w]; charts.push({ g: p.geometry, q: i, w, h, turn, x: 0, y: 0 }); }
  }
  charts.sort((a, b) => b.h - a.h || b.w - a.w); // shelf packing, tallest first
  const shelves: { y: number; h: number; x: number }[] = []; let top = 0;
  for (const c of charts) { let s = shelves.find((q) => q.x + c.w <= ATLAS && q.h >= c.h && q.h <= c.h * 1.6 + 3); if (!s) { s = { y: top, h: c.h, x: 0 }; top += c.h; shelves.push(s); } c.x = s.x; c.y = s.y; s.x += c.w; }
  if (top > ATLAS) throw new Error('lightmap atlas overflow ' + top);
  for (const c of charts) {
    const a = c.g.attributes.uv1.array as Float32Array, x0 = (c.x + 1) / ATLAS, y0 = (c.y + 1) / ATLAS, x1 = (c.x + c.w - 1) / ATLAS, y1 = (c.y + c.h - 1) / ATLAS;
    const k = c.turn ? [[x0, y0], [x0, y1], [x1, y1], [x1, y0]] : [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    [0, 1, 2, 0, 2, 3].forEach((v, i) => { a[c.q * 12 + i * 2] = k[v][0]; a[c.q * 12 + i * 2 + 1] = k[v][1]; });
  }
  return { charts: charts.length, used: top / ATLAS };
}
