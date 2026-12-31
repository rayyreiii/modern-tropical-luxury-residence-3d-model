/** Explores the walk-through from the street and reports which rooms can be reached on foot. */
import { step } from '../src/viewer/walk';
import { ROOMS } from '../src/design/plan';
const s = 0.05, seen = new Map<string, [number, number, number]>(), q: [number, number, number][] = [[1.4, 0.6, -0.1]]; const key = (a: number[]) => `${Math.round(a[0] / s)},${Math.round(a[1] / s)},${Math.round(a[2] / 0.1)}`;
seen.set(key(q[0]), q[0]); for (let h = 0; h < q.length; h++) for (const [a, b] of [[s, 0], [-s, 0], [0, s], [0, -s]]) { const x = q[h][0] + a, y = q[h][1] + b, z = step(x, y, q[h][2]); if (z === null) continue; const n: [number, number, number] = [x, y, z], k = key(n); if (!seen.has(k)) { seen.set(k, n); q.push(n); } }
let bad = 0; for (const r of ROOMS) { const up = r.level === 'U', ok = q.some(([x, y, z]) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1 && (up ? z > 3 : z < 0.2)); const want = r.id !== 'void'; if (ok !== want) { bad++; console.log('UNEXPECTED', r.id, ok); } }
console.log(q.length, 'positions,', bad, 'unexpected'); process.exit(bad ? 1 : 0);
