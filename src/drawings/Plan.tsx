import type { ReactNode } from 'react';
import { COLUMNS, DUCTS, FURNITURE, LIFT, LV, PLOT, ROOMS, STAIR, TREADS, WALLS, area, room, type Item, type Level, type Opening, type Rect, type Wall } from '../design/plan';

/** Dimensioned floor plan drawn from the plan data. Street at the bottom, 1 unit = 1 m. */
const Y = (y: number) => PLOT.l - y;
const R = ({ q, ...p }: { q: Rect } & React.SVGProps<SVGRectElement>) => <rect x={q.x0} y={Y(q.y1)} width={q.x1 - q.x0} height={q.y1 - q.y0} {...p} />;
const L = ({ a, b, ...p }: { a: [number, number]; b: [number, number] } & React.SVGProps<SVGLineElement>) => <line x1={a[0]} y1={Y(a[1])} x2={b[0]} y2={Y(b[1])} {...p} />;
const ax = (w: Rect) => w.x1 - w.x0 > w.y1 - w.y0;

function WallShape({ w }: { w: Wall }) {
  const x = ax(w), out: ReactNode[] = []; let at = x ? w.x0 : w.y0; const end = x ? w.x1 : w.y1;
  const seg = (a: number, b: number) => { if (b - a > 1e-4) out.push(<R key={'s' + a} q={x ? { ...w, x0: a, x1: b } : { ...w, y0: a, y1: b }} className="wall" />); };
  for (const o of [...(w.op ?? [])].sort((p, q) => p.a - q.a)) { seg(at, o.a); at = o.b; out.push(<OpeningShape key={'o' + o.a} w={w} o={o} />); } seg(at, end); return <>{out}</>;
}
function OpeningShape({ w, o }: { w: Wall; o: Opening }) {
  const x = ax(w), n0 = x ? w.y0 : w.x0, n1 = x ? w.y1 : w.x1, c = (n0 + n1) / 2, P = (a: number, n: number): [number, number] => (x ? [a, n] : [n, a]), W = o.b - o.a;
  if (o.k === 'window' || o.k === 'curtain' || o.k === 'slide') { const n = o.k === 'slide' ? (W > 3 ? 3 : 2) : 0; return <g className="win"><R q={x ? { x0: o.a, x1: o.b, y0: n0, y1: n1 } : { x0: n0, x1: n1, y0: o.a, y1: o.b }} className="winbox" />{n ? Array.from({ length: n }, (_, i) => <L key={i} a={P(o.a + (W * i) / n, c + (i % 2 ? 0.03 : -0.03))} b={P(o.a + (W * (i + 1)) / n, c + (i % 2 ? 0.03 : -0.03))} className="pane" />) : <L a={P(o.a, c)} b={P(o.b, c)} className="pane" />}</g>; }
  if (o.k === 'open') return null;
  if (o.k === 'pocket') return <L a={P(o.a, c)} b={P(o.b, c)} className="leaf" strokeDasharray=".12 .06" />;
  const h = o.hinge === 'b' ? o.b : o.a, e = o.hinge === 'b' ? o.a : o.b, base = o.into === 1 ? n1 : n0, tip = P(h, base + (o.into ?? 1) * W), H = P(h, base), E = P(e, base);
  const cross = (tip[0] - H[0]) * -(E[1] - H[1]) - -(tip[1] - H[1]) * (E[0] - H[0]);
  return <g><L a={H} b={tip} className="leaf" /><path d={`M${tip[0]} ${Y(tip[1])} A${W} ${W} 0 0 ${cross > 0 ? 1 : 0} ${E[0]} ${Y(E[1])}`} className="swing" /></g>;
}
function Symbol({ i }: { i: Item }) {
  const cx = (i.x0 + i.x1) / 2, cy = (i.y0 + i.y1) / 2, f = i.face ?? 'y+', horiz = f[0] === 'x', s = f[1] === '+' ? 1 : -1; const band = (d0: number, d1: number, inset = 0): Rect => { const [a, b] = [d0, d1]; if (horiz) return s > 0 ? { x0: i.x0 + a, x1: i.x0 + b, y0: i.y0 + inset, y1: i.y1 - inset } : { x0: i.x1 - b, x1: i.x1 - a, y0: i.y0 + inset, y1: i.y1 - inset }; return s > 0 ? { y0: i.y0 + a, y1: i.y0 + b, x0: i.x0 + inset, x1: i.x1 - inset } : { y0: i.y1 - b, y1: i.y1 - a, x0: i.x0 + inset, x1: i.x1 - inset }; };
  const extra: ReactNode[] = [];
  if (/^bed/.test(i.kind)) { const w = horiz ? i.y1 - i.y0 : i.x1 - i.x0; for (const k of [0, 1]) { const b = band(0.14, 0.52); extra.push(<R key={k} q={horiz ? { ...b, y0: i.y0 + 0.08 + (k * w) / 2, y1: i.y0 - 0.08 + ((k + 1) * w) / 2 } : { ...b, x0: i.x0 + 0.08 + (k * w) / 2, x1: i.x0 - 0.08 + ((k + 1) * w) / 2 }} rx=".05" />); } extra.push(<R key="q" q={band(0.7, 0.72)} />); }
  if (i.kind === 'sofa' || i.kind === 'armchair') extra.push(<R key="b" q={band(0, 0.22)} />, <R key="s" q={band(0.22, horiz ? i.x1 - i.x0 : i.y1 - i.y0, 0.16)} />);
  if (i.kind === 'chair' || i.kind === 'stool') extra.push(<R key="b" q={band(0, 0.08, 0.03)} />);
  if (i.kind === 'wardrobe') extra.push(<R key="w" q={band(0.28, 0.3, 0.06)} />);
  if (i.kind === 'shower') extra.push(<L key="1" a={[i.x0, i.y0]} b={[i.x1, i.y1]} />, <L key="2" a={[i.x0, i.y1]} b={[i.x1, i.y0]} />);
  if (i.kind === 'vanity') { const w = horiz ? i.y1 - i.y0 : i.x1 - i.x0; for (const k of w > 1.3 ? [0.27, 0.73] : [0.5]) extra.push(<ellipse key={k} cx={horiz ? cx : i.x0 + w * k} cy={Y(horiz ? i.y0 + w * k : cy)} rx=".17" ry=".14" />); }
  if (i.kind === 'wc') { const b = band(0.12, horiz ? i.x1 - i.x0 : i.y1 - i.y0, 0.01); extra.push(<R key="t" q={band(0, 0.12)} />); return <g className="fur">{extra}<rect x={b.x0} y={Y(b.y1)} width={b.x1 - b.x0} height={b.y1 - b.y0} rx=".16" /></g>; }
  if (i.kind === 'counter') { extra.push(<rect key="h" x={7.3} y={Y(12.5)} width=".45" height=".8" rx=".02" />, <rect key="s" x={7.3} y={Y(11.28)} width=".4" height=".55" rx=".06" />); }
  if (i.kind === 'laundry') for (const y of [6.76, 7.36]) extra.push(<circle key={y} cx=".48" cy={Y(y)} r=".2" />);
  if (/tall|store/.test(i.kind)) extra.push(<L key="x" a={[i.x0, i.y0]} b={[i.x1, i.y1]} />);
  return <g className={i.kind === 'rug' ? 'fur rug' : 'fur'}><R q={i} rx={/sofa|chair|stool|bed/.test(i.kind) ? 0.07 : 0.01} />{extra}</g>;
}
/** Dimension chain along x (below) or y (left). */
function Dim({ pts, at, v = false }: { pts: number[]; at: number; v?: boolean }) {
  return <g className="dim">{pts.map((p) => (v ? <L key={p} a={[at - 0.08, p - 0.08]} b={[at + 0.08, p + 0.08]} /> : <L key={p} a={[p - 0.08, at - 0.08]} b={[p + 0.08, at + 0.08]} />))}{v ? <L a={[at, pts[0]]} b={[at, pts[pts.length - 1]]} /> : <L a={[pts[0], at]} b={[pts[pts.length - 1], at]} />}
    {pts.slice(1).map((p, i) => { const m = (p + pts[i]) / 2, d = (p - pts[i]).toFixed(2); return v ? <text key={p} transform={`translate(${at - 0.12} ${Y(m)}) rotate(-90)`}>{d}</text> : <text key={p} x={m} y={Y(at) - 0.12}>{d}</text>; })}</g>;
}
const LABEL: Record<string, [number, number]> = { living: [6.35, 5.72], kitchen: [4.05, 11.1], foyer: [1.25, 5.9], hall: [3.78, 7.6], 'front-garden': [3.4, 0.75], 'rear-garden': [4, 13.75], lounge: [4.2, 9.75], master: [2.85, 4.65], 'master-bath': [1.88, 7.35], guest: [1.9, 10.55], 'guest-bath': [1.9, 8.55], utility: [1.55, 6.85], bed2: [2.0, 11.5], bed3: [5.95, 11.6], bath2: [3.85, 11.75], dressing: [3.35, 7.55], balcony: [2.05, 1.95], void: [6, 4.9] };
export function Plan({ level, furnished }: { level: Level; furnished: boolean }) {
  const g = level === 'G', B = STAIR.block, S = LIFT.shaft;
  return (
    <svg viewBox={g ? '-1.35 -.5 9.75 16.9' : '-1.35 .55 9.75 15.85'} className="plan" role="img" aria-label={`${g ? 'Ground' : 'Second'} floor plan, 8 by 15 metre plot, street at the bottom`}>
      {g ? <><rect x="0" y="0" width="8" height="15" className="garden" /><rect x="0" y={Y(13)} width="8" height="10" className="floor" /><R q={{ x0: 0.15, y0: 1.75, x1: 4.15, y1: 3 }} className="pave" />{[0, 0.5, 0.98].map((y) => <R key={y} q={{ x0: 0.7, x1: 2.05, y0: y, y1: y + 0.42 }} className="pave" />)}<R q={{ x0: 4.55, x1: 7.35, y0: 1.75, y1: 2.8 }} className="pool" /><R q={{ x0: 0.15, x1: 7.85, y0: 13, y1: 13.95 }} className="pave" /><R q={{ x0: 2.5, x1: 8, y0: 0, y1: 0.2 }} className="low" />{[[0, 13, 0.15, 15], [7.85, 13, 8, 15], [0, 14.85, 8, 15], [0, 0.2, 0.1, 3], [7.9, 0.2, 8, 3]].map((q, i) => <R key={i} q={{ x0: q[0], y0: q[1], x1: q[2], y1: q[3] }} className="low" />)}
        {[[3.35, 1.05, 0.75], [7.5, 0.95, 0.42], [7.05, 0.62, 0.32], [7.35, 14.45, 0.4], [0.65, 14.42, 0.4]].map(([x, y, r]) => <g key={x} className="tree"><circle cx={x} cy={Y(y)} r={r} /><circle cx={x} cy={Y(y)} r=".05" /></g>)}</>
        : <><rect x="0" y={Y(13.85)} width="8" height="11.45" className="floor" /><R q={room('balcony')} className="pave" /><rect x="4.1" y={Y(3)} width="3.9" height=".62" className="paper" /><R q={room('void')} className="void" /><L a={[4.1, 3.15]} b={[7.85, 6.25]} className="voidx" /><L a={[4.1, 6.25]} b={[7.85, 3.15]} className="voidx" /><path d={`M.075 ${Y(2.4)} V${Y(1.42)} H4.05 V${Y(2.4)}`} className="rail" /></>}
      {ROOMS.filter((r) => r.level === level && r.kind === 'wet').map((r) => <R key={r.id} q={r} className="wet" />)}
      {furnished && FURNITURE.filter((i) => room(i.room).level === level).map((i) => <Symbol key={i.id} i={i} />)}
      {/* stair and lift */}
      <g className="stair"><R q={B} className="stairbg" />{TREADS.filter((t) => !g || t.z < 2.2).map((t) => <R key={t.z} q={t} />)}{g && TREADS.filter((t) => t.z >= 2.2).map((t) => <R key={t.z} q={t} strokeDasharray=".08 .06" />)}
        <path d={`M5.1 ${Y(8.5)} V${Y(6.7)} H7.4 V${Y(g ? 7.1 : 8.35)}`} className="walk" /><path d={g ? `M7.4 ${Y(7.2)} l-.09 -.0 .09 -.16 .09 .16z` : `M7.4 ${Y(8.5)} l-.09 .16 h.18z`} className="arrow" transform={g ? `rotate(0)` : undefined} /></g>
      <g className="lift"><R q={S} /><R q={LIFT.car} /><L a={[LIFT.car.x0, LIFT.car.y0]} b={[LIFT.car.x1, LIFT.car.y1]} /><L a={[LIFT.car.x0, LIFT.car.y1]} b={[LIFT.car.x1, LIFT.car.y0]} /><L a={[LIFT.door.a, S.y1]} b={[LIFT.door.b, S.y1]} className="liftdoor" /></g>
      {WALLS.filter((w) => w.level === level || w.id === 'front-glass' || w.id === 'pylon').map((w) => <WallShape key={w.id} w={w} />)}
      {COLUMNS.filter((c) => g || c.level === 'B').map((c) => <R key={c.id} q={c} className="col" />)}
      {DUCTS.map((d) => <g key={d.id} className="duct"><R q={d} /><L a={[d.x0, d.y0]} b={[d.x1, d.y1]} /></g>)}
      {ROOMS.filter((r) => r.level === level).map((r) => { const [x, y] = LABEL[r.id]; const small = /hall|dressing|bath2|utility|guest-bath|master-bath/.test(r.id), nm: Record<string, string[]> = { dressing: ['Walk-in', 'closet'], bath2: ['Shared', 'bath'], kitchen: ['Kitchen', 'and dining'], utility: ['Laundry, store'], 'guest-bath': ['Guest bath'], 'master-bath': ['Master bath'], void: ['Void over living'] }; const l = nm[r.id] ?? [r.name], w = (r.x1 - r.x0).toFixed(2), h = (r.y1 - r.y0).toFixed(2);
        return <text key={r.id} x={x} y={Y(y)} className={small ? 'lab sm' : 'lab'}>{l.map((t, i) => <tspan key={t} x={x} dy={i ? '.24' : 0}>{t}</tspan>)}<tspan x={x} dy=".25" className="ds">{w} x {h}</tspan>{!small && r.kind !== 'void' && <tspan x={x} dy=".23" className="ds">{area(r).toFixed(1)} sqm</tspan>}</text>; })}
      <text x="6.25" y={Y(7.82)} className="lab sm lt">Lift</text><text x="5.1" y={Y(8.66)} className="lab sm">{g ? 'up' : 'down'}</text>
      <Dim pts={g ? [0, 4.15, 7.4, 8] : [0, 4.1, 8]} at={-0.45} /><Dim pts={[0, 8]} at={-0.95} /><Dim v pts={g ? [0, 3, 6.4, 7.8, 9.45, 13, 15] : [1.35, 2.4, 6.35, 8.45, 10.55, 13.85]} at={-0.4} />{g && <Dim v pts={[0, 15]} at={-0.9} />}
      {g && <text x="4" y={15.32} className="lab sm" style={{ opacity: 0 }}>street</text>}
      <line x1={6.25} x2={6.25} y1={g ? -0.4 : 0.65} y2={g ? -0.08 : 1.02} className="cutline" />
    </svg>
  );
}

/** Long section through the lift, looking towards the feature wall. Street on the right. */
export function Section() {
  const X = (y: number) => 15 - y, Z = (z: number) => 7.1 - z, r = (y0: number, z0: number, y1: number, z1: number, c: string, k?: string) => <rect key={k} x={X(y1)} y={Z(z1)} width={y1 - y0} height={z1 - z0} className={c} />;
  const S = LIFT.shaft, B = STAIR.block, zA = 6 * STAIR.rise, zB = 12 * STAIR.rise;
  const lev: [string, number][] = [['Garden', -0.15], ['Ground floor', 0], ['Second floor', LV.U], ['Ceiling', LV.ceilU], ['Roof', LV.roofTop]];
  return (
    <svg viewBox="-.5 -.1 18.3 8.35" className="plan section" role="img" aria-label="Long section through stair, lift and double-height void">
      <rect x="0" y={Z(-0.15)} width="15" height=".5" className="earth" />
      {r(3, 0, 13, 6.0, 'inside')}{r(13, LV.U, 13.85, 6, 'inside')}{r(3.15, 0, 6.25, LV.ceilU, 'void')}
      {r(3.4, 0, 6.1, LV.ceilU, 'marble')}{r(6.25, 0, 8.5, LV.ceilU, 'slats')}
      {/* beyond: furniture against the wall */}
      <g className="fur">{r(3.45, 0.16, 6.05, 0.4, '')}{r(3.89, 0.79, 5.61, 1.75, 'tv')}{r(8.7, 0, 10.3, 2.75, '')}{r(10.3, 0, 12.75, 0.9, '')}{r(10.3, 1.5, 12.75, 2.75, '')}{r(9.5, 0, 11.1, 0.9, 'front')}{r(11.1, 0.7, 12.6, 0.75, 'front')}{r(10.65, 3.25, 12.7, 3.7, '')}{r(10.6, 3.15, 10.68, 4.2, '')}{r(13.15, 3.86, 13.7, 3.9, '')}</g>
      <circle cx={X(4.55)} cy={Z(4.6)} r=".32" className="fur" /><line x1={X(4.55)} x2={X(4.55)} y1={Z(6)} y2={Z(4.9)} className="thin" />
      {/* lift shaft and car */}
      <g className="lift">{r(S.y0, -LIFT.pit, S.y1, LIFT.top, '')}{r(LIFT.car.y0, 0.01, LIFT.car.y1, 2.16, 'car')}{r(LIFT.car.y0, LV.U, LIFT.car.y1, LV.U + 2.16, 'ghost')}</g>
      {/* stair flights */}
      <g className="stair">{TREADS.filter((t) => t.flight === 3 || t.landing).map((t) => r(t.y0, t.z - 0.06, t.y1, t.z, 'tread', 't' + t.z))}{TREADS.filter((t) => t.flight === 2 && !t.landing).map((t) => r(B.y0, t.z - 0.06, B.y0 + 0.9, t.z, 'tread', 't' + t.z))}{TREADS.filter((t) => t.flight === 1 && !t.landing).map((t) => <rect key={t.z} x={X(t.y1)} y={Z(t.z)} width={t.y1 - t.y0} height=".06" className="ghost" />)}
        <path d={`M${X(B.y1)} ${Z(LV.U + 0.9)} L${X(7.15)} ${Z(zB + 0.9)} H${X(6.3)}`} className="thin" /><path d={`M${X(B.y1)} ${Z(STAIR.rise + 0.9)} L${X(7.15)} ${Z(zA + 0.9)} H${X(6.3)}`} className="thin ghost" /></g>
      {/* cut structure */}
      <g className="wall">{r(3, -0.3, 13, 0, 'cutb')}{r(8.55, LV.ceilG, 13.85, LV.U, 'cutb')}{r(2.4, LV.ceilU, 6.55, LV.roofTop, 'cutb')}{r(8.25, LV.ceilU, 14.35, LV.roofTop, 'cutb')}{r(1.75, LV.ceilU, 2.4, LV.roofTop + 0.3, 'cutb')}{r(14.2, LV.ceilU, 14.35, LV.roofTop + 0.3, 'cutb')}{r(10.5, LV.U, 10.6, LV.ceilU, 'cutb')}{r(13.7, LV.U, 13.85, LV.U + 0.45, 'cutb')}{r(13.7, 5.65, 13.85, LV.ceilU, 'cutb')}{r(14.85, -0.5, 15, 2.45, 'cutb')}{r(0, -0.5, 0.2, 0.42, 'cutb')}{r(3, 5.9, 3.15, 6, 'cutb')}{r(12.85, 2.6, 13, 2.8, 'cutb')}</g>
      {r(3.04, 0, 3.1, 5.9, 'glz')}{r(12.9, 0, 12.95, 2.6, 'glz')}{r(13.75, LV.U + 0.45, 13.8, 5.65, 'glz')}{r(6.55, LV.roofTop + 0.12, 8.25, LV.roofTop + 0.17, 'glz')}{r(1.75, -0.4, 2.8, -0.13, 'pool')}
      <g className="tree"><circle cx={X(0.95)} cy={Z(4.4)} r=".75" /><line x1={X(0.95)} x2={X(0.95)} y1={Z(-0.15)} y2={Z(4.3)} className="thin" /></g>
      <g className="lab">{([[4.85, 2.35, 'Living, void 6.00 high'], [7.86, 5.4, 'Lift'], [10.9, 2.35, 'Kitchen and dining'], [9.5, 4.9, 'Lounge'], [12.2, 5.1, 'Bedroom 3'], [14, 1.4, 'Garden']] as const).map(([y, z, t]) => <text key={t} x={X(y)} y={Z(z)} className="lab sm">{t}</text>)}</g>
      <g className="dim">{lev.map(([n, z]) => <g key={n}><line x1="15.1" x2="15.45" y1={Z(z)} y2={Z(z)} /><text x="15.55" y={Z(z) + (z === 0 ? 0 : z === -0.15 ? 0.22 : z === 6 ? 0.12 : 0.03)} style={{ textAnchor: 'start' }}>{n} {z > 0 ? '+' : ''}{z.toFixed(2)}</text></g>)}
        {([[0, 3], [3, 13], [13, 15]] as const).map(([a, b]) => <g key={a}><line x1={X(b)} x2={X(a)} y1={Z(-0.72)} y2={Z(-0.72)} /><line x1={X(a) - 0.07} x2={X(a) + 0.07} y1={Z(-0.79)} y2={Z(-0.65)} /><line x1={X(b) - 0.07} x2={X(b) + 0.07} y1={Z(-0.79)} y2={Z(-0.65)} /><text x={(X(a) + X(b)) / 2} y={Z(-0.95)}>{(b - a).toFixed(2)}</text></g>)}</g>
    </svg>
  );
}
