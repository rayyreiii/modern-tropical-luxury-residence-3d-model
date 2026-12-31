import { COLUMNS, DUCTS, ENVELOPE, FURNITURE, LIFT, LV, PLOT, ROOMS, STAIR, TREADS, WALLS, area, overlap, room, type Level, type Rect } from './plan';

export interface Check { group: string; name: string; value: string; target: string; ok: boolean }
const m = (v: number, d = 2) => v.toFixed(d);

/** Solid footprints a person cannot walk through at floor level. */
export function obstacles(level: Level): Rect[] {
  const out: Rect[] = [];
  for (const w of WALLS.filter((q) => q.level === level)) {
    const alongX = w.x1 - w.x0 > w.y1 - w.y0;
    let at = alongX ? w.x0 : w.y0;
    const seg = (a: number, b: number) => { if (b - a > 1e-6) out.push(alongX ? { ...w, x0: a, x1: b } : { ...w, y0: a, y1: b }); };
    for (const o of [...(w.op ?? [])].sort((p, q) => p.a - q.a)) {
      if (o.k === 'window' || o.k === 'curtain') continue;
      seg(at, o.a); at = o.b;
    }
    seg(at, alongX ? w.x1 : w.y1);
  }
  out.push(...FURNITURE.filter((i) => !i.walk && room(i.room).level === level));
  out.push(...COLUMNS.filter((q) => level === 'G' || q.level === 'B'), ...DUCTS, LIFT.shaft);
  if (level === 'G') out.push(...TREADS.filter((t) => t.z < 2.1)); // no walking under low treads
  else { out.push(room('void')); out.push({ ...STAIR.block, x1: STAIR.block.x1 - STAIR.width }); }
  return out;
}

/** Flood fill for a person of the given body width. */
export function reach(level: Level, from: [number, number], body = 0.6) {
  const s = 0.05, nx = Math.round(PLOT.w / s), ny = Math.round(PLOT.l / s), obs = obstacles(level), k = body / 2 - 0.01;
  const free = (i: number, j: number) => {
    const x = (i + 0.5) * s, y = (j + 0.5) * s;
    return !obs.some((o) => { const dx = Math.max(o.x0 - x, 0, x - o.x1), dy = Math.max(o.y0 - y, 0, y - o.y1); return dx * dx + dy * dy < k * k; });
  };
  const seen = new Uint8Array(nx * ny), q = [[Math.floor(from[0] / s), Math.floor(from[1] / s)]];
  seen[q[0][1] * nx + q[0][0]] = 1;
  for (let h = 0; h < q.length; h++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const i = q[h][0] + a, j = q[h][1] + b;
    if (i < 0 || j < 0 || i >= nx || j >= ny || seen[j * nx + i] || !free(i, j)) continue;
    seen[j * nx + i] = 1; q.push([i, j]);
  }
  return (z: Rect) => { for (const [i, j] of q) { const x = (i + 0.5) * s, y = (j + 0.5) * s; if (x > z.x0 && x < z.x1 && y > z.y0 && y < z.y1) return true; } return false; };
}

export function doorSwings() {
  return WALLS.flatMap((w) => (w.op ?? []).filter((o) => o.k === 'hinged' || o.k === 'pivot').map((o) => {
    const alongX = w.x1 - w.x0 > w.y1 - w.y0, n = o.b - o.a, s: Rect = alongX
      ? { x0: o.a, x1: o.b, y0: o.into === 1 ? w.y1 : w.y0 - n, y1: o.into === 1 ? w.y1 + n : w.y0 }
      : { y0: o.a, y1: o.b, x0: o.into === 1 ? w.x1 : w.x0 - n, x1: o.into === 1 ? w.x1 + n : w.x0 };
    return { wall: w.id, level: w.level, o, rect: s };
  }));
}

export function runChecks(): Check[] {
  const c: Check[] = [];
  const add = (group: string, name: string, value: string, target: string, ok: boolean) => c.push({ group, name, value, target, ok });
  // brief
  const beds = ROOMS.filter((q) => /bedroom/i.test(q.name));
  add('Brief', 'Bedrooms', `${beds.length} (${beds.filter((q) => q.level === 'U').length} upstairs)`, 'exactly 4, 3 upstairs', beds.length === 4 && beds.filter((q) => q.level === 'U').length === 3);
  add('Brief', 'Plot', `${m(PLOT.w)} x ${m(PLOT.l)} = ${PLOT.w * PLOT.l} sqm`, '8 x 15 = 120 sqm', PLOT.w === 8 && PLOT.l === 15);
  const inside = [...ROOMS, ...WALLS].every((q) => q.x0 >= -1e-9 && q.y0 >= -1e-9 && q.x1 <= PLOT.w + 1e-9 && q.y1 <= PLOT.l + 1e-9);
  add('Brief', 'Everything within the plot', inside ? 'yes' : 'no', 'yes', inside);
  // geometry
  const clash: string[] = [];
  for (const L of ['G', 'U'] as Level[]) { const q = ROOMS.filter((z) => z.level === L); q.forEach((a, i) => q.slice(i + 1).forEach((b) => overlap(a, b, 1e-4) && clash.push(`${a.id}/${b.id}`))); }
  for (const a of ROOMS) if (a.kind !== 'outdoor' && overlap(a, STAIR.block, 1e-4)) clash.push(`${a.id}/stair`);
  for (const a of ROOMS) for (const b of WALLS) if (a.level === b.level && overlap(a, b, 1e-4)) clash.push(`${a.id}/${b.id}`);
  add('Geometry', 'Rooms, walls and stair overlap', clash.length ? clash.join(', ') : 'none', 'none', !clash.length);
  const fur: string[] = [];
  FURNITURE.forEach((a, i) => {
    const R = room(a.room); if (a.x0 < R.x0 - 1e-6 || a.y0 < R.y0 - 1e-6 || a.x1 > R.x1 + 0.081 || a.y1 > R.y1 + 1e-6) fur.push(`${a.id} outside`);
    if (!a.walk) FURNITURE.slice(i + 1).forEach((b) => { const seat = /chair|stool/.test(a.kind + b.kind) && /table|island|desk/.test(a.kind + b.kind); if (!b.walk && !seat && room(b.room).level === R.level && overlap(a, b, 1e-3)) fur.push(`${a.id}/${b.id}`); });
    for (const d of DUCTS) if (d.serves.includes(a.room) && !a.walk && overlap(a, d, 1e-3)) fur.push(`${a.id}/${d.id}`);
  });
  add('Geometry', 'Furniture fits, no collisions', fur.length ? fur.join(', ') : 'none', 'none', !fur.length);
  const sw = doorSwings().flatMap((d) => FURNITURE.filter((i) => !i.walk && room(i.room).level === d.level && overlap(i, d.rect, 1e-3)).map((i) => `${d.o.room}:${i.id}`));
  add('Geometry', 'Door swings hit furniture', sw.length ? sw.join(', ') : 'none', 'none', !sw.length);
  // rooms
  const min: Record<string, [number, number]> = { master: [12, 3], guest: [9, 2.7], bed2: [8.5, 2.7], bed3: [8.5, 2.7], living: [15, 3], 'master-bath': [4, 1.6], 'guest-bath': [3, 1.4], bath2: [3, 1.5] };
  for (const [id, [a, s]] of Object.entries(min)) { const R = room(id), sh = Math.min(R.x1 - R.x0, R.y1 - R.y0); add('Rooms', R.name, `${m(area(R), 1)} sqm, ${m(sh)} m narrow side`, `at least ${a} sqm, ${s} m`, area(R) >= a && sh >= s - 1e-6); }
  for (const R of ROOMS.filter((q) => ['living', 'guest', 'kitchen', 'master', 'bed2', 'bed3'].includes(q.id))) {
    const g = WALLS.flatMap((w) => w.op ?? []).filter((o) => o.room === R.id && ['window', 'curtain', 'slide'].includes(o.k)).reduce((t, o) => t + (o.b - o.a) * (o.head - (o.sill ?? 0)), 0);
    add('Daylight', R.name, `${Math.round((g / area(R)) * 100)}% glass to floor`, 'at least 10%', g / area(R) >= 0.1);
  }
  // stair
  const R = STAIR.rise, G = STAIR.going;
  add('Stair', 'Riser', `${Math.round(R * 1000)} mm x ${STAIR.risers}`, '150 to 180 mm', R >= 0.15 && R <= 0.18);
  add('Stair', 'Going', `${G * 1000} mm`, 'at least 270 mm', G >= 0.27);
  add('Stair', 'Comfort, 2R + G', `${Math.round((2 * R + G) * 1000)} mm`, '600 to 640 mm', 2 * R + G >= 0.6 && 2 * R + G <= 0.64);
  add('Stair', 'Total rise', `${m(R * STAIR.risers)} m`, `${m(LV.U)} m floor to floor`, Math.abs(R * STAIR.risers - LV.U) < 1e-9);
  add('Stair', 'Risers between landings', String(STAIR.perFlight), 'at most 12', STAIR.perFlight <= 12);
  let head = 99; // above each tread: the upper slab (outside the opening), or higher treads
  for (const t of TREADS) { head = Math.min(head, LV.ceilU - t.z); for (const u of TREADS) if (u.z > t.z && overlap(t, u, 1e-3)) head = Math.min(head, u.z - STAIR.treadT - t.z); }
  const approach = LV.ceilG; head = Math.min(head, approach);
  add('Stair', 'Least headroom on the route', `${m(head)} m`, 'at least 2.00 m', head >= 2);
  add('Stair', 'Arrival landing depth', `${m(room('lounge').y1 - STAIR.block.y1)} m`, 'at least 0.90 m', room('lounge').y1 - STAIR.block.y1 >= 0.9);
  const hit = TREADS.some((t) => overlap(t, LIFT.shaft, 1e-4));
  add('Lift', 'Shaft clear of stair', hit ? 'clash' : `${Math.round((LIFT.shaft.x0 - STAIR.block.x0 - STAIR.width) * 1000)} mm gap`, 'no clash', !hit);
  add('Lift', 'Shaft footprint', `${m(LIFT.shaft.x1 - LIFT.shaft.x0)} x ${m(LIFT.shaft.y1 - LIFT.shaft.y0)} m`, 'within the 1.40 m stair eye', LIFT.shaft.x1 - LIFT.shaft.x0 <= 1.4 && LIFT.shaft.y1 - LIFT.shaft.y0 <= 1.4);
  add('Lift', 'Platform', `${m(LIFT.car.x1 - LIFT.car.x0)} x ${m(LIFT.car.y1 - LIFT.car.y0)} m`, 'at least 0.90 x 1.00 m', LIFT.car.x1 - LIFT.car.x0 >= 0.9 && LIFT.car.y1 - LIFT.car.y0 >= 1);
  add('Lift', 'Door, clear', `${m(LIFT.door.b - LIFT.door.a)} m`, 'at least 0.80 m', LIFT.door.b - LIFT.door.a >= 0.8 - 1e-9);
  const isl = FURNITURE.find((i) => i.kind === 'island')!;
  add('Lift', 'Ground waiting space', `${m(isl.y0 - LIFT.shaft.y1)} m deep`, 'at least 0.90 m', isl.y0 - LIFT.shaft.y1 >= 0.9);
  // circulation
  const g = reach('G', [1.35, 2.4], 0.7), u = reach('U', [7.4, 9.2], 0.7);
  const go = (n: string, f: (z: Rect) => boolean, z: Rect) => add('Circulation', n, f(z) ? 'clear' : 'blocked', '0.70 m wide route', f(z));
  go('Street door to living room', g, { x0: 4.2, y0: 4, x1: 4.7, y1: 6 });
  go('To first step', g, { x0: 4.65, y0: 8.6, x1: 5.55, y1: 9.2 });
  go('To lift, ground', g, { x0: 5.8, y0: 8.6, x1: 6.7, y1: 9.3 });
  go('To kitchen', g, { x0: 6.3, y0: 10.5, x1: 7.1, y1: 11.1 });
  go('To guest bedroom', g, { x0: 1, y0: 10.2, x1: 2.5, y1: 10.9 });
  go('To guest bathroom', g, { x0: 1.2, y0: 7.9, x1: 2.6, y1: 8.7 });
  go('To laundry', g, { x0: 1, y0: 6.5, x1: 2.6, y1: 7.3 });
  go('To rear garden', g, { x0: 4, y0: 13.2, x1: 7, y1: 14.5 });
  go('To lift, upper', u, { x0: 5.8, y0: 8.6, x1: 6.7, y1: 9.3 });
  go('To master bedroom', u, { x0: 2.6, y0: 3.4, x1: 3.6, y1: 5.5 });
  go('To master bathroom', u, { x0: 1.2, y0: 6.5, x1: 2.4, y1: 7.5 });
  go('To front balcony', u, { x0: 1, y0: 1.4, x1: 3.5, y1: 2.2 });
  go('To bedroom 2', u, { x0: 1.7, y0: 11.2, x1: 2.4, y1: 13 });
  go('To bedroom 3', u, { x0: 5.5, y0: 11.2, x1: 6.3, y1: 13 });
  go('To shared bathroom', u, { x0: 3.4, y0: 11, x1: 4.2, y1: 12 });
  // services
  for (const d of DUCTS) { const ok = d.serves.every((id) => { const z = room(id); return z.x0 - 0.12 <= d.x1 && z.x1 + 0.12 >= d.x0 && z.y0 - 0.12 <= d.y1 && z.y1 + 0.12 >= d.y0; }); add('Services', d.label, ok ? 'touches all wet rooms it serves' : 'misaligned', 'continuous both floors', ok); }
  return c;
}
export function areas() {
  const footprint = area(ENVELOPE.G);
  const upper = area({ x0: 0, y0: 2.4, x1: 4.1, y1: 13.85 }) + area({ x0: 4.1, y0: 6.25, x1: 8, y1: 13.85 }) - area(STAIR.block); // floor plate without void or stair opening
  return { footprint, coverage: footprint / area({ x0: 0, y0: 0, x1: PLOT.w, y1: PLOT.l }), upper, gross: footprint + upper, green: 120 - footprint };
}
