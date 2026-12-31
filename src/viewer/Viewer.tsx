import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, SMAA, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { Atmosphere, House, Rig, Sky, input, type Baked, type Floor, type ViewerState } from './Scene';
import { shared } from './baked';
import { VIEWS } from './views';

const small = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
/** Loads the baked light with real byte progress. */
async function load(onP: (f: number) => void): Promise<Baked> {
  const size = small ? '2k' : '4k', files = [`baked/lm-day-${size}.webp`, `baked/lm-night-${size}.webp`, 'baked/irr-day.bin', 'baked/irr-night.bin'], got = files.map(() => 0);
  const total: number[] = await fetch('./baked/sizes.json').then((r) => r.json()).then((s) => files.map((f) => s[f.slice(6)]));
  const sum = total.reduce((a, b) => a + b, 0);
  const bufs = await Promise.all(files.map(async (f, i) => { const r = await fetch('./' + f); if (!r.ok || !r.body) throw new Error(f + ' ' + r.status); const out: Uint8Array[] = [], rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; out.push(value); got[i] += value.length; onP(Math.min(1, got.reduce((a, b) => a + b, 0) / sum)); } return new Blob(out as BlobPart[], { type: f.endsWith('webp') ? 'image/webp' : '' }); }));
  const map = async (b: Blob) => { const im = await createImageBitmap(b, { colorSpaceConversion: 'none', imageOrientation: 'flipY' }); const t = new THREE.Texture(im); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  [shared.lmDay.value, shared.lmNight.value] = await Promise.all([map(bufs[0]), map(bufs[1])]);
  return { irrDay: new Uint8Array(await bufs[2].arrayBuffer()), irrNight: new Uint8Array(await bufs[3].arrayBuffer()) };
}
class Guard extends Component<{ children: ReactNode }, { bad: boolean }> { state = { bad: false }; static getDerivedStateFromError() { return { bad: true }; } render() { return this.state.bad ? <p className="fail">This device could not start the 3D view. The rendered views, plans and section below show the same model.</p> : this.props.children; } }

const Tog = ({ id, on, set, children }: { id: string; on: boolean; set: (v: boolean) => void; children: ReactNode }) => <button id={id} type="button" className="tog" aria-pressed={on} onClick={() => set(!on)}>{children}</button>;

export function Viewer() {
  const [s, setS] = useState<ViewerState>({ floor: 'full', roof: true, walls: true, furniture: true, labels: true, night: false, walk: false, section: null, view: 'street', viewKey: 0, lift: 0, liftKey: 0 });
  const [baked, setBaked] = useState<Baked | null>(null), [p, setP] = useState(0), [err, setErr] = useState(''), [tools, setTools] = useState(innerWidth > 900), [active, setActive] = useState(true), [lv, setLv] = useState('Ground floor');
  const box = useRef<HTMLDivElement>(null), up = (q: Partial<ViewerState>) => setS((o) => ({ ...o, ...q }));
  useEffect(() => { let last = 0; load((f) => { if (f - last > 0.01 || f === 1) { last = f; setP(f); } }).then(setBaked, (e) => setErr(String(e.message ?? e))); }, []);
  useEffect(() => { const o = new IntersectionObserver(([e]) => setActive(e.isIntersecting)); o.observe(box.current!); return () => o.disconnect(); }, []);
  useEffect(() => { const K = /^(w|a|s|d|shift|arrow(up|down|left|right))$/, dn = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (s.walk && k === 'escape') return up({ walk: false, view: 'street', viewKey: s.viewKey + 1 }); if (!s.walk || !K.test(k)) return; input.keys.add(k); if (k.startsWith('arrow')) e.preventDefault(); }, u = (e: KeyboardEvent) => input.keys.delete(e.key.toLowerCase()), bl = () => input.keys.clear(); addEventListener('keydown', dn); addEventListener('keyup', u); addEventListener('blur', bl); return () => { removeEventListener('keydown', dn); removeEventListener('keyup', u); removeEventListener('blur', bl); input.keys.clear(); }; }, [s.walk]);
  const go = (id: string) => { const v = VIEWS.find((q) => q.id === id)!; up({ view: id, viewKey: s.viewKey + 1, walk: false, section: null, ...(v.look || v.group === 'Outside' ? { floor: 'full', roof: true, walls: true } : {}) }); };
  const floor = (f: Floor) => up({ floor: f, walk: false, section: null, ...(f !== 'full' ? { view: 'above', viewKey: s.viewKey + 1 } : { roof: true, view: s.view === 'above' || VIEWS.find((v) => v.id === s.view)!.look ? 'aerial' : s.view, viewKey: s.viewKey + 1 }) });
  const onFloor = useCallback((z: number) => { setLv(z > 1.6 ? 'Second floor' : z < -0.05 ? 'Garden' : 'Ground floor'); setS((o) => ({ ...o, lift: z > 1.6 ? 1 : 0 })); }, []);
  const pad = (k: string, label: string, d: string) => <button type="button" aria-label={label} className={'pad ' + k} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); input.keys.add(k); }} onPointerUp={() => input.keys.delete(k)} onPointerCancel={() => input.keys.delete(k)} onContextMenu={(e) => e.preventDefault()}><svg viewBox="0 0 24 24"><path d={d} /></svg></button>;
  return (
    <section className={'viewer' + (s.night ? ' night' : '')} ref={box} aria-label="Interactive 3D model">
      <Guard>{baked && <Canvas frameloop={active ? 'always' : 'never'} dpr={small ? [1, 1.6] : [1, 1.75]} gl={{ antialias: small, powerPreference: 'high-performance', toneMapping: THREE.AgXToneMapping }} camera={{ fov: 42, near: 0.04, far: 400, position: [-1.2, 2.4, 11.6] }}>
        <Sky /><House s={s} baked={baked} /><Atmosphere s={s} /><Rig s={s} onFloorChange={onFloor} />
        {!small && <EffectComposer multisampling={4} enableNormalPass={false}><Bloom intensity={s.night ? 0.55 : 0.18} luminanceThreshold={1.1} luminanceSmoothing={0.4} mipmapBlur /><ToneMapping mode={ToneMappingMode.AGX} /><BrightnessContrast brightness={0.015} contrast={0.13} /><HueSaturation saturation={s.night ? -0.06 : 0.1} /><SMAA /></EffectComposer>}
      </Canvas>}</Guard>
      {!baked && <div className="load" role="status">{err ? <p>The model light files did not load ({err}). Reload the page to try again.</p> : <><p>Loading the model, {Math.round(p * 100)}%</p><div><i style={{ width: `${p * 100}%` }} /></div></>}</div>}
      <header><h1>Tropical house, 8 x 15 m</h1><p>{s.walk ? `${lv}. ${small ? 'Drag to look, use the pad to move.' : 'Drag to look, W A S D or arrows to move, Shift to hurry.'}` : 'Two floors, four bedrooms, one glass lift inside the stair.'}</p></header>
      <div className={'tools' + (tools ? ' open' : '')}>
        <button id="tools" type="button" className="tog more" aria-expanded={tools} onClick={() => setTools(!tools)}>{tools ? 'Close' : 'View options'}</button>
        {tools && <>
          <Tog id="t-night" on={s.night} set={(night) => up({ night })}>Night</Tog>
          <Tog id="t-roof" on={s.roof && s.floor === 'full'} set={(roof) => up(s.floor === 'full' ? { roof } : { roof: true, floor: 'full' })}>Roof</Tog>
          <Tog id="t-walls" on={s.walls} set={(walls) => up({ walls })}>Walls</Tog>
          <Tog id="t-fur" on={s.furniture} set={(furniture) => up({ furniture })}>Furniture</Tog>
          <Tog id="t-lab" on={s.labels} set={(labels) => up({ labels })}>Labels</Tog>
          <Tog id="t-cut" on={s.section !== null} set={(v) => up(v ? { section: 5.5, floor: 'full', roof: true, walk: false, view: 'cut', viewKey: s.viewKey + 1 } : { section: null, view: 'aerial', viewKey: s.viewKey + 1 })}>Section cut</Tog>
          {s.section !== null && <label className="cut">Cut at {s.section.toFixed(1)} m<input id="cut" type="range" min="0.3" max="7.7" step="0.1" value={s.section} onChange={(e) => up({ section: +e.target.value })} /></label>}
          <button id="lift" type="button" className="tog act" onClick={() => up({ lift: s.lift ? 0 : 1, liftKey: s.liftKey + 1 })}>{s.walk ? `Ride lift ${s.lift ? 'down' : 'up'}` : `Send lift ${s.lift ? 'down' : 'up'}`}</button>
          {!s.walk && <div className="zoom"><button type="button" aria-label="Zoom in" onClick={() => { input.zoom = 1; }}>+</button><button type="button" aria-label="Zoom out" onClick={() => { input.zoom = -1; }}>−</button></div>}
        </>}
      </div>
      {s.walk && small && <div className="pads">{pad('w', 'Forward', 'M12 5l7 9H5z')}{pad('a', 'Left', 'M5 12l9-7v14z')}{pad('s', 'Back', 'M12 19l7-9H5z')}{pad('d', 'Right', 'M19 12l-9-7v14z')}</div>}
      <footer>
        <div className="seg" role="group" aria-label="Floor">{([['ground', 'Ground floor'], ['upper', 'Second floor'], ['full', 'Full building']] as const).map(([f, n]) => <button key={f} id={'f-' + f} type="button" aria-pressed={!s.walk && s.floor === f} onClick={() => floor(f)}>{n}</button>)}</div>
        <label className="sel"><span className="sr">Camera</span><select id="view" value={VIEWS.some((v) => v.id === s.view) ? s.view : ''} onChange={(e) => go(e.target.value)}>{s.view === 'cut' && <option value="">Section view</option>}{(['Outside', 'Ground floor', 'Second floor'] as const).map((g) => <optgroup key={g} label={g}>{VIEWS.filter((v) => v.group === g && v.id !== 'cut').map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</optgroup>)}</select></label>
        <button id="walk" type="button" className="walk" aria-pressed={s.walk} onClick={() => up(s.walk ? { walk: false, view: 'street', viewKey: s.viewKey + 1 } : { walk: true, floor: 'full', roof: true, walls: true, section: null })}>{s.walk ? 'Stop walking' : 'Walk through'}</button>
      </footer>
    </section>
  );
}
