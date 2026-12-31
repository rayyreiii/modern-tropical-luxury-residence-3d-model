import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Item, Rect } from '../design/plan';
import { MATS } from './materials';

/**
 * Collects geometry in plan coordinates (x right, y to the rear, z up), then
 * merges it into one mesh per layer and material. Flat box faces are kept as
 * quads so they can share a baked lightmap; everything else is lit per vertex.
 */
type Grain = 'x' | 'y' | 'z';
interface Bin { pos: number[]; nor: number[]; uv: number[] }
export type LayerName = string;

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const zUp = new THREE.Matrix4().makeRotationX(Math.PI / 2); // three primitives are y-up

export class Kit {
  bins = new Map<string, Bin>();
  private stack = [new THREE.Matrix4()];
  layer = 'site';
  private bin(mat: string, kind: 'q' | 'v') {
    if (!MATS[mat]) throw new Error('unknown material ' + mat);
    const k = `${this.layer}|${mat}|${kind}`; let b = this.bins.get(k);
    if (!b) this.bins.set(k, (b = { pos: [], nor: [], uv: [] })); return b;
  }
  get m() { return this.stack[this.stack.length - 1]; }
  push(m: THREE.Matrix4) { this.stack.push(this.m.clone().multiply(m)); }
  pop() { this.stack.pop(); }
  at(x: number, y: number, z: number, rz: number, fn: () => void, s = 1) {
    this.push(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), rz), V(s, s, s))); fn(); this.pop();
  }
  /** Local frame for a furniture item: x along its width, y from back to front. */
  item(i: Item, z: number, fn: (w: number, d: number, h: number) => void) {
    const f = i.face ?? 'y+', dx = i.x1 - i.x0, dy = i.y1 - i.y0;
    const [ox, oy, a, w, d] = f === 'y+' ? [i.x0, i.y0, 0, dx, dy] : f === 'x+' ? [i.x0, i.y1, -Math.PI / 2, dy, dx] : f === 'x-' ? [i.x1, i.y0, Math.PI / 2, dy, dx] : [i.x1, i.y1, Math.PI, dx, dy];
    this.at(ox as number, oy as number, z, a as number, () => fn(w as number, d as number, i.h));
  }
  private uv(b: Bin, p: THREE.Vector3, n: THREE.Vector3, s: number, g?: Grain) {
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    let u: number, v: number, pair: [Grain, Grain];
    if (az >= ax && az >= ay) { u = p.x; v = p.y; pair = ['x', 'y']; } else if (ax >= ay) { u = p.y; v = p.z; pair = ['y', 'z']; } else { u = p.x; v = p.z; pair = ['x', 'z']; }
    if (g && pair[1] === g) [u, v] = [v, u];
    b.uv.push(u / s, v / s);
  }
  /** Axis-aligned box in the current frame. Grain is a world axis for wood direction. */
  box(mat: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, grain?: Grain) {
    if (x1 - x0 < 1e-6 || y1 - y0 < 1e-6 || z1 - z0 < 1e-6) return;
    const d: Record<Grain, number> = { x: x1 - x0, y: y1 - y0, z: z1 - z0 };
    const g = grain ?? ((Object.keys(d) as Grain[]).sort((a, b) => d[b] - d[a])[0]);
    const world = g === 'z' ? 'z' : Math.abs(this.m.elements[0]) > 0.7 ? g : g === 'x' ? 'y' : 'x';
    const c = [V(x0, y0, z0), V(x1, y0, z0), V(x1, y1, z0), V(x0, y1, z0), V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1)].map((p) => p.applyMatrix4(this.m));
    const b = this.bin(mat, 'q'), s = MATS[mat].s ?? 1;
    for (const [a, e, f, h] of [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) {
      const n = c[e].clone().sub(c[a]).cross(c[f].clone().sub(c[a])).normalize();
      for (const q of [a, e, f, a, f, h]) { b.pos.push(c[q].x, c[q].y, c[q].z); b.nor.push(n.x, n.y, n.z); this.uv(b, c[q], n, s, world); }
    }
  }
  slab(mat: string, q: Rect, z0: number, z1: number, grain?: Grain) { this.box(mat, q.x0, q.y0, z0, q.x1, q.y1, z1, grain); }
  /** Plate with rectangular holes, cut into boxes. */
  plate(mat: string, q: Rect, holes: Rect[], z0: number, z1: number, grain?: Grain) {
    const xs = [...new Set([q.x0, q.x1, ...holes.flatMap((h) => [h.x0, h.x1])])].filter((x) => x >= q.x0 && x <= q.x1).sort((a, b) => a - b);
    for (let i = 0; i < xs.length - 1; i++) {
      const mid = (xs[i] + xs[i + 1]) / 2; let y = q.y0;
      for (const h of holes.filter((o) => o.x0 < mid && o.x1 > mid && o.y1 > q.y0 && o.y0 < q.y1).sort((a, b) => a.y0 - b.y0)) { this.box(mat, xs[i], y, z0, xs[i + 1], h.y0, z1, grain); y = Math.max(y, h.y1); }
      this.box(mat, xs[i], y, z0, xs[i + 1], q.y1, z1, grain);
    }
  }
  geo(mat: string, g: THREE.BufferGeometry, m?: THREE.Matrix4, grain?: Grain, maxEdge = 0) {
    let q = g.index ? g.toNonIndexed() : g.clone(); if (maxEdge) q = split(q, maxEdge); if (m) q.applyMatrix4(m); q.applyMatrix4(this.m);
    if (!q.attributes.normal) q.computeVertexNormals();
    const P = q.attributes.position, N = q.attributes.normal, b = this.bin(mat, 'v'), s = MATS[mat].s ?? 1;
    const p = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)], n = V(0, 0, 0);
    for (let i = 0; i < P.count; i += 3) {
      p.forEach((v, j) => v.fromBufferAttribute(P, i + j));
      const fn = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])); if (fn.lengthSq() < 1e-16) continue; fn.normalize();
      for (let j = 0; j < 3; j++) { n.fromBufferAttribute(N, i + j).normalize(); b.pos.push(p[j].x, p[j].y, p[j].z); b.nor.push(n.x, n.y, n.z); this.uv(b, p[j], fn, s, grain); }
    }
  }
  /** Rounded box given by its corners. */
  rbox(mat: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r = 0.03, seg = 2) {
    const g = new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, seg, Math.min(r, (x1 - x0) / 2.01, (y1 - y0) / 2.01, (z1 - z0) / 2.01));
    this.geo(mat, g, new THREE.Matrix4().makeTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), undefined, Math.min(x1 - x0, y1 - y0, z1 - z0) > 0.03 ? Math.max(0.24, Math.max(x1 - x0, y1 - y0, z1 - z0) / 10) : 0);
  }
  /** Soft cushion: superellipsoid. */
  pillow(mat: string, cx: number, cy: number, cz: number, w: number, d: number, h: number, rx = 0, rz = 0) {
    const g = new THREE.SphereGeometry(1, 18, 12), P = g.attributes.position;
    const sp = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); P.setXYZ(i, sp(x, 0.55) * w / 2, sp(z, 0.55) * d / 2, sp(y, 0.9) * h / 2 * (1 - 0.35 * Math.abs(x * z))); }
    // orientation flips when y and z are swapped
    const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 2)); ix.setX(i + 2, a); }
    g.computeVertexNormals();
    this.geo(mat, g, new THREE.Matrix4().compose(V(cx, cy, cz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz, 'ZYX')), V(1, 1, 1)));
  }
  cyl(mat: string, x: number, y: number, z0: number, z1: number, r0: number, r1 = r0, seg = 20) {
    this.geo(mat, new THREE.CylinderGeometry(r1, r0, z1 - z0, seg), new THREE.Matrix4().makeTranslation(x, y, (z0 + z1) / 2).multiply(zUp), 'z');
  }
  ball(mat: string, x: number, y: number, z: number, r: number, sz = 1, seg = 16) {
    this.geo(mat, new THREE.SphereGeometry(r, seg, Math.max(6, seg * 0.6 | 0)), new THREE.Matrix4().makeTranslation(x, y, z).scale(V(1, 1, sz)).multiply(zUp));
  }
  lathe(mat: string, x: number, y: number, z: number, pts: [number, number][], seg = 20) {
    this.geo(mat, new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg), new THREE.Matrix4().makeTranslation(x, y, z).multiply(zUp));
  }
  tube(mat: string, pts: [number, number, number][], r: number, seg = 8, curve = false) {
    const v = pts.map((p) => V(...p));
    if (curve) { this.geo(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v), v.length * 6, r, seg)); return; }
    for (let i = 0; i < v.length - 1; i++) this.bar(mat, v[i], v[i + 1], r, seg);
  }
  bar(mat: string, a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 8, r1 = r) {
    const d = b.clone().sub(a), l = d.length(); if (l < 1e-5) return;
    this.geo(mat, new THREE.CylinderGeometry(r1, r, l, seg), new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1)));
  }
  /** Rectangular beam between two points. */
  beam(mat: string, a: [number, number, number], b: [number, number, number], w: number, h: number) {
    const A = V(...a), B = V(...b), d = B.clone().sub(A), l = d.length(), dir = d.clone().normalize();
    const side = dir.clone().cross(V(0, 0, 1)).normalize(), up = side.clone().cross(dir).normalize();
    const M = new THREE.Matrix4().makeBasis(dir, side.clone().negate(), up).setPosition(A.add(B).multiplyScalar(0.5));
    this.geo(mat, new THREE.BoxGeometry(l, w, h), M);
  }
  /** Flat polygon in a vertical or sloped plane, given thickness along t. */
  prism(mat: string, pts: [number, number, number][], t: [number, number, number]) {
    const a = pts.map((p) => V(...p)), b = a.map((p) => p.clone().add(V(...t))), out: number[] = [];
    const n = a[1].clone().sub(a[0]).cross(a[2].clone().sub(a[0])), flip = n.dot(V(...t)) > 0;
    const tri = (p: THREE.Vector3, q: THREE.Vector3, r: THREE.Vector3) => { const s = flip ? [p, r, q] : [p, q, r]; s.forEach((v) => out.push(v.x, v.y, v.z)); };
    for (let i = 1; i < a.length - 1; i++) { tri(a[0], a[i], a[i + 1]); tri(b[0], b[i + 1], b[i]); }
    for (let i = 0; i < a.length; i++) { const j = (i + 1) % a.length; tri(a[i], b[i], b[j]); tri(a[i], b[j], a[j]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); g.computeVertexNormals(); this.geo(mat, g);
  }
  /** Raw triangles with computed flat normals. */
  tris(mat: string, pos: number[]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); this.geo(mat, g); }

  meshes() {
    return [...this.bins].map(([name, b]) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      const [layer, mat, kind] = name.split('|'); return { name, layer, mat, kind: kind as 'q' | 'v', geometry: g };
    });
  }
}
/** Splits long triangles so per-vertex light has somewhere to live. */
function split(g: THREE.BufferGeometry, max: number) {
  const P = g.attributes.position, N = g.attributes.normal, pos: number[] = [], nor: number[] = []; type T = [THREE.Vector3, THREE.Vector3][];
  const rec = (t: T, depth: number) => { const l = [0, 1, 2].map((i) => t[i][0].distanceToSquared(t[(i + 1) % 3][0])), k = l.indexOf(Math.max(...l)); if (l[k] <= max * max || depth > 9) { for (const [p, n] of t) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); } return; }
    const a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3], m: T[number] = [a[0].clone().add(b[0]).multiplyScalar(0.5), a[1].clone().add(b[1]).normalize()]; rec([a, m, c], depth + 1); rec([m, b, c], depth + 1); };
  for (let i = 0; i < P.count; i += 3) rec([0, 1, 2].map((j) => [new THREE.Vector3().fromBufferAttribute(P, i + j), new THREE.Vector3().fromBufferAttribute(N, i + j)]) as T, 0);
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return o;
}
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
