import { useRef, useState } from 'react';
import { Viewer } from './viewer/Viewer';
import { Plan, Section } from './drawings/Plan';
import { RENDERS } from './renders';
import { areas, runChecks } from './design/checks';
import { LIFT, STAIR } from './design/plan';

const checks = runChecks(), A = areas();

function Gallery() {
  const [i, setI] = useState(0), strip = useRef<HTMLDivElement>(null), r = RENDERS[i];
  const go = (n: number) => { const k = (n + RENDERS.length) % RENDERS.length; setI(k); const el = strip.current?.children[k] as HTMLElement | undefined; if (el && strip.current) strip.current.scrollTo({ left: el.offsetLeft - strip.current.clientWidth / 2 + el.clientWidth / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  return (
    <section className="band gallery" aria-labelledby="h-g" onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); } }}>
      <div className="wrap">
        <h2 id="h-g">Rendered views</h2>
        <figure className={r.tall ? 'tall' : ''}><img src={`./renders/${r.id}.webp`} alt={`${r.name}. ${r.note}`} /><figcaption><b>{r.name}</b><span>{r.note}</span></figcaption></figure>
        <div className="nav"><button type="button" onClick={() => go(i - 1)}>Previous</button><span>{i + 1} of {RENDERS.length}</span><button type="button" onClick={() => go(i + 1)}>Next</button></div>
        <div className="strip" ref={strip}>{RENDERS.map((q, k) => <button key={q.id} type="button" aria-label={q.name} aria-current={k === i} onClick={() => go(k)}><img src={`./renders/${q.id}-s.webp`} alt="" loading="lazy" /></button>)}</div>
      </div>
    </section>
  );
}
function Plans() {
  const [f, setF] = useState(true);
  return (
    <section className="band plans" aria-labelledby="h-p">
      <div className="wrap">
        <div className="row"><h2 id="h-p">Floor plans</h2><label className="chk"><input id="furnished" type="checkbox" checked={f} onChange={(e) => setF(e.target.checked)} />Show furniture</label></div>
        <p>Dimensions in metres, street at the bottom. External walls are 150 mm, internal walls 100 mm. The dashed tick marks the section line.</p>
        <div className="two"><figure><figcaption>Ground floor</figcaption><div className="scroll"><Plan level="G" furnished={f} /></div></figure><figure><figcaption>Second floor</figcaption><div className="scroll"><Plan level="U" furnished={f} /></div></figure></div>
      </div>
    </section>
  );
}
function Core() {
  const facts: [string, string, string][] = [
    [`${STAIR.risers} risers`, `${STAIR.rise * 1000} mm rise, ${STAIR.going * 1000} mm going`, 'Three flights of six risers with a landing at each turn. Walnut treads on a steel spine, LED under each nosing.'],
    ['0.90 m', 'flight width', 'Laminated glass balustrade with a rail at 1.00 m outside, a walnut handrail at 0.90 m on the lift side, upper-floor guards at 1.10 m.'],
    [`${(LIFT.shaft.x1 - LIFT.shaft.x0).toFixed(2)} x ${(LIFT.shaft.y1 - LIFT.shaft.y0).toFixed(2)} m`, 'glass lift shaft', `Platform ${(LIFT.car.x1 - LIFT.car.x0).toFixed(2)} x ${(LIFT.car.y1 - LIFT.car.y0).toFixed(2)} m, 0.80 m doors, about ${LIFT.pit * 1000} mm pit. Doors face the hall on both floors.`],
    ['6.00 m', 'floor to ceiling in the void', 'The stair rises inside the same void, so its opening also brings skylight down to the living room.'],
  ];
  return (
    <section className="band core" aria-labelledby="h-c">
      <div className="wrap">
        <h2 id="h-c">The stair wraps the lift, so both take one footprint</h2>
        <p>On an 8 m plot a separate stair and lift would cost about 9 sqm on each floor. Turning the stair around the shaft fits both into 3.20 x 2.30 m, 7.4 sqm, at the back of the living room, clear of the routes between rooms.</p>
        <div className="scroll"><Section /></div>
        <dl>{facts.map(([a, b, c]) => <div key={b}><dt>{a}<span>{b}</span></dt><dd>{c}</dd></div>)}</dl>
      </div>
    </section>
  );
}
function Checks() {
  const groups = [...new Set(checks.map((c) => c.group))].filter((g) => g !== 'Circulation'), routes = checks.filter((c) => c.group === 'Circulation');
  return (
    <section className="band checks" aria-labelledby="h-k">
      <div className="wrap">
        <h2 id="h-k">{checks.filter((c) => c.ok).length} of {checks.length} layout checks pass</h2>
        <p>These run on the same data that draws the plans and the 3D model. They test geometry and comfort rules of thumb, not building-code compliance.</p>
        <ul className="nums"><li><b>{A.footprint.toFixed(0)} sqm</b>ground floor footprint, {(A.coverage * 100).toFixed(0)}% of the plot</li><li><b>{A.gross.toFixed(0)} sqm</b>gross floor area, voids excluded</li><li><b>{A.green.toFixed(0)} sqm</b>front and rear garden</li></ul>
        <div className="cols">{groups.map((g) => <table key={g}><caption>{g}</caption><tbody>{checks.filter((c) => c.group === g).map((c) => <tr key={c.name}><th scope="row">{c.name}</th><td>{c.value}<span>{c.ok ? 'Pass' : 'Fail'}{c.value === c.target ? '' : `, needs ${c.target}`}</span></td></tr>)}</tbody></table>)}
          <table><caption>Circulation</caption><tbody><tr><th scope="row">0.70 m wide walking route</th><td>{routes.filter((r) => r.ok).length} of {routes.length} clear<span>{routes.map((r) => r.name.replace(/^To |^Street door to /, '')).join(', ')}</span></td></tr></tbody></table></div>
      </div>
    </section>
  );
}
const MATS: [string, string, string][] = [['white', 'Warm white plaster', 'Walls, balcony frame'], ['limestone', 'Beige limestone tile', 'Ground floor, 0.90 m'], ['travertine', 'Travertine', 'Bathrooms'], ['walnut', 'Natural walnut', 'Stair, joinery, doors'], ['marble', 'Light grey marble', 'Feature wall, island'], ['ledgestone', 'Split-face stone', 'Entrance wall, blade'], ['charcoal', 'Charcoal metal', 'Frames, shaft, rails']];
function Rest() {
  const items: [string, string][] = [
    ['Coverage and setbacks', 'The footprint covers 67% of the plot and sits 3.0 m from the street and 2.0 m from the rear. Many Indonesian zones cap coverage (KDB) near 60% and restrict what may project past the building line (GSB). The master bedroom projects 0.60 m and the balcony 1.65 m.'],
    ['Party walls', 'Side walls stand on the boundary with no windows. Confirm this is allowed and agree the shared foundations and waterproofing.'],
    ['Structure', 'Columns are placed on a grid of three bays. A structural engineer must size columns, beams, the cantilevers and the stair, including earthquake loads.'],
    ['Lift', 'The shaft suits a compact three-person platform lift. Pit, headroom, power and emergency lowering depend on the chosen supplier. A full wheelchair cabin, about 1.10 x 1.40 m, would need a larger shaft.'],
    ['Water and air', 'Two pipe shafts stack the wet rooms. Bathrooms without an outside window need ducted extraction. Roof falls and overflow must be sized for tropical rain.'],
    ['Sun', 'Plot orientation is unknown. If the tall glass faces west it needs solar-control glazing or outside screens.'],
  ];
  return (
    <section className="band rest" aria-labelledby="h-r">
      <div className="wrap">
        <h2 id="h-r">Materials</h2>
        <ul className="mats">{MATS.map(([t, n, w]) => <li key={t}><i style={/white|charcoal/.test(t) ? { background: t === 'white' ? '#f1ebe1' : '#2f2d2b' } : { backgroundImage: `url(./textures/${t}.jpg)` }} /><b>{n}</b><span>{w}</span></li>)}</ul>
        <h2>To confirm with local professionals</h2>
        <p>This is a preliminary design, not a construction document.</p>
        <dl className="verify">{items.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
      </div>
    </section>
  );
}
export const App = () => <main><Viewer />{RENDERS.length > 0 && <Gallery />}<Plans /><Core /><Checks /><Rest /></main>;
