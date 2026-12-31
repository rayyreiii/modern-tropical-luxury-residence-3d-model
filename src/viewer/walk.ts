import { FURNITURE, LIFT, LV, STAIR, TREADS, WALLS, COLUMNS, DUCTS, PLOT, room, type Level, type Rect } from '../design/plan';
import { obstacles } from '../design/checks';
/** Collision and floor height for the walk-through. Same plan data as the drawings. */
const B = STAIR.block;
const solid = (level: Level): Rect[] => {
  void obstacles; const out: Rect[] = [];
  for (const w of WALLS.filter((q) => q.level === level)) { const ax = w.x1 - w.x0 > w.y1 - w.y0; let at = ax ? w.x0 : w.y0; const seg = (a: number, b: number) => b > a && out.push(ax ? { ...w, x0: a, x1: b } : { ...w, y0: a, y1: b }); for (const o of [...(w.op ?? [])].sort((p, q) => p.a - q.a)) if (o.k !== 'window' && o.k !== 'curtain') { seg(at, o.a); at = o.b; } seg(at, ax ? w.x1 : w.y1); }
  return [...out, ...FURNITURE.filter((i) => !i.walk && !/chair|stool/.test(i.kind) && room(i.room).level === level), ...COLUMNS.filter((c) => c.level === 'B' || level === 'G'), ...DUCTS, LIFT.shaft];
};
const S = { G: solid('G'), U: solid('U') }, inR = (r: Rect, x: number, y: number) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
const PLATES: Rect[] = [{ x0: 0, y0: 1.45, x1: 4.05, y1: 6.25 }, { x0: 0, y0: 6.25, x1: B.x0, y1: 13.8 }, { x0: B.x0, y0: B.y1, x1: 8, y1: 13.8 }];
/** Returns the floor height at the new position, or null when the step is blocked. */
export function step(x: number, y: number, z: number): number | null {
  if (x < 0.25 || y < -1 || x > PLOT.w - 0.25 || y > 14.6) return null;
  const level: Level = z > 1.9 ? 'U' : 'G', R = 0.2;
  for (const o of S[level]) { const dx = Math.max(o.x0 - x, 0, x - o.x1), dy = Math.max(o.y0 - y, 0, y - o.y1); if (dx * dx + dy * dy < R * R) return null; }
  const c: number[] = [y > 3 && y < 13 ? 0 : -0.1];
  for (const p of PLATES) if (inR(p, x, y)) c.push(LV.U);
  for (const t of TREADS) if (inR(t, x, y)) { c.push(t.z); if (t.z > z + 0.4 && t.z - 0.1 < z + 1.75) return null; }
  const f = Math.max(...c.filter((v) => v <= z + 0.4)); return f < z - 0.5 ? null : f;
}
