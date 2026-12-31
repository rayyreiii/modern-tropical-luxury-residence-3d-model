import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OC } from 'three-stdlib';
import * as THREE from 'three';
import { buildModel, vertexLit } from '../model';
import { bakedQuad } from '../model/atlas';
import { LIFT, LV, ROOMS, area } from '../design/plan';
import { bakedMaterial, makeEnv, shared, skyMaterial } from './baked';
import { step } from './walk';
import { VIEWS } from './views';

export type Floor = 'full' | 'ground' | 'upper';
export interface ViewerState { floor: Floor; roof: boolean; walls: boolean; furniture: boolean; labels: boolean; night: boolean; walk: boolean; section: number | null; view: string; viewKey: number; lift: 0 | 1; liftKey: number }
export interface Baked { irrDay: Uint8Array; irrNight: Uint8Array }
export const input = { keys: new Set<string>(), zoom: 0 };
const toW = (p: [number, number, number]) => new THREE.Vector3(p[0], p[2], -p[1]);
const EYE = 1.58;

export function House({ s, baked }: { s: ViewerState; baked: Baked }) {
  const car = useRef<THREE.Group>(null), invalidate = useThree((q) => q.invalidate);
  const parts = useMemo(() => {
    const mats = new Map<string, THREE.Material>(); let off = 0;
    return buildModel().map((p) => {
      const light = bakedQuad(p) ? 'map' : vertexLit(p) ? 'vertex' : 'flat', n = p.geometry.attributes.position.count;
      if (light === 'vertex') { p.geometry.setAttribute('irrD', new THREE.BufferAttribute(baked.irrDay.subarray(off, off + n * 3), 3, true)); p.geometry.setAttribute('irrN', new THREE.BufferAttribute(baked.irrNight.subarray(off, off + n * 3), 3, true)); off += n * 3; }
      const name = p.layer === 'ctx' && p.mat === 'grass' ? 'plinth' : p.mat, k = name + light; if (!mats.has(k)) mats.set(k, bakedMaterial(name, light)); return { ...p, material: mats.get(k)! };
    }).filter((p) => !['ctx-houses', 'ctx-rear'].includes(p.layer));
  }, [baked]);
  const cut = s.section !== null;
  useEffect(() => { shared.cut.value = cut ? 1 : 0; for (const p of parts) { const m = p.material as THREE.MeshStandardMaterial; if (m.userData.leaf || m.transparent || (m as unknown as THREE.MeshBasicMaterial).type === 'MeshBasicMaterial') continue; const side = cut ? THREE.DoubleSide : THREE.FrontSide; if (m.side !== side) { m.side = side; m.needsUpdate = true; } } invalidate(); }, [cut, parts, invalidate]);
  useFrame((_, dt) => { if (car.current) { const z = s.lift * LV.U, d = z - car.current.position.z; car.current.position.z = Math.abs(d) < 0.004 ? z : car.current.position.z + Math.sign(d) * Math.min(Math.abs(d), dt * Math.min(1.1, 0.12 + Math.abs(d) * 1.6)); liftZ.v = car.current.position.z; } });
  const show = (l: string) => {
    if (l === 'roof') return s.roof && s.floor === 'full';
    if (s.floor === 'ground' && (l.startsWith('u-') || l === 'core-guard' || l === 'lift-door-u')) return false;
    if (!s.walls && /shell|doors/.test(l)) return false;
    if (s.walk && /doors|lift-door/.test(l)) return false;
    if (!s.furniture && /furn/.test(l)) return false; return true;
  };
  const mesh = (p: (typeof parts)[number]) => <mesh key={p.name} geometry={p.geometry} material={p.material} visible={show(p.layer)} renderOrder={p.mat === 'glass' ? 2 : p.mat === 'sheer' ? 1 : 0} matrixAutoUpdate={false} />;
  return (
    <group rotation-x={-Math.PI / 2}>
      {parts.filter((p) => p.layer !== 'lift-car').map(mesh)}
      <group ref={car}>{parts.filter((p) => p.layer === 'lift-car').map(mesh)}</group>
      {s.labels && s.floor !== 'full' && !s.walk && ROOMS.filter((r) => r.level === (s.floor === 'ground' ? 'G' : 'U') && r.id !== 'void').map((r) => (
        <Html key={r.id} position={[(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2, r.level === 'G' ? 1.2 : LV.U + 1.2]} center zIndexRange={[5, 0]} className="tag">{r.name}<span>{area(r).toFixed(1)} sqm</span></Html>))}
    </group>
  );
}
const liftZ = { v: 0 };

export function Sky() { const m = useMemo(() => skyMaterial(shared.night), []); return <mesh material={m} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[180, 32, 24]} /></mesh>; }

/** Day and night blend, exposure, reflections and the section plane. */
export function Atmosphere({ s }: { s: ViewerState }) {
  const { gl, scene, camera } = useThree(); const env = useMemo(() => [makeEnv(gl, 0), makeEnv(gl, 1)], [gl]), plane = useMemo(() => new THREE.Plane(new THREE.Vector3(1, 0, 0), 0), []);
  useEffect(() => { scene.environment = env[s.night ? 1 : 0]; }, [env, s.night, scene]);
  useEffect(() => { gl.clippingPlanes = s.section === null ? [] : [plane]; if (s.section !== null) plane.constant = -s.section; }, [gl, s.section, plane]);
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 4); shared.night.value += ((s.night ? 1 : 0) - shared.night.value) * k;
    const c = camera.position, inside = c.x > 0 && c.x < 8 && -c.z > 3 && -c.z < 13.8 && c.y < 6.3, day = inside ? 1.4 : s.section !== null ? 1.2 : s.floor === 'full' ? 0.05 : 0.9, nit = inside ? 0.95 : 1.15;
    const e = 2 ** (s.night ? nit : day); gl.toneMappingExposure += (e - gl.toneMappingExposure) * (1 - Math.exp(-dt * 3));
  });
  return null;
}

export function Rig({ s, onFloorChange }: { s: ViewerState; onFloorChange: (z: number) => void }) {
  const { camera, gl } = useThree(), orbit = useRef<OC>(null), cam = camera as THREE.PerspectiveCamera;
  const go = useRef<{ p: THREE.Vector3; t: THREE.Vector3; fov: number; p0: THREE.Vector3; t0: THREE.Vector3; f0: number; k: number } | null>(null);
  const w = useRef({ yaw: 0, pitch: 0, z: -0.1, ride: 0, on: false });
  const view = VIEWS.find((v) => v.id === s.view)!, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = cam.aspect < 1 ? 1.28 : 1;
  useEffect(() => { // fly to the preset
    if (s.walk || !orbit.current) return; const p = toW(view.p), t = toW(view.t); if (!view.look && cam.aspect < 1.25) p.sub(t).multiplyScalar(view.id === 'above' ? Math.max(1, 0.5 / cam.aspect) : Math.min(2.2, 1.35 / cam.aspect)).add(t);
    if (view.look) t.sub(p).setLength(0.25).add(p); go.current = { p, t, fov: Math.min(95, (view.look ? view.fov! : 42) * (view.look ? wide : 1)), p0: camera.position.clone(), t0: orbit.current.target.clone(), f0: cam.fov, k: still || s.viewKey === 0 ? 1 : 0 };
  }, [s.view, s.viewKey, s.walk]);
  useEffect(() => { // enter and leave walk mode
    const q = w.current; if (!s.walk) { q.on = false; return; } q.on = true; go.current = null; const indoor = view.look, p = indoor ? toW(view.p) : toW([1.4, 0.6, 1.4]); q.z = indoor && view.group === 'Second floor' ? LV.U : indoor && view.group === 'Ground floor' ? 0 : -0.1;
    camera.position.set(p.x, q.z + EYE, p.z); const d = toW(view.t).sub(toW(view.p)); q.yaw = indoor ? Math.atan2(-d.x, -d.z) : 0; q.pitch = 0; cam.fov = 68 * (cam.aspect < 1 ? 1.15 : 1); cam.updateProjectionMatrix(); onFloorChange(q.z);
  }, [s.walk]);
  useEffect(() => { if (s.liftKey && s.walk) w.current.ride = 1; }, [s.liftKey]);
  useEffect(() => { // drag to look around while walking
    const el = gl.domElement; let id = -1, x = 0, y = 0; const dn = (e: PointerEvent) => { if (w.current.on) { id = e.pointerId; x = e.clientX; y = e.clientY; } }, up = () => { id = -1; }, mv = (e: PointerEvent) => { if (e.pointerId !== id || !w.current.on) return; w.current.yaw += (e.clientX - x) * 0.0042; w.current.pitch = THREE.MathUtils.clamp(w.current.pitch + (e.clientY - y) * 0.0036, -1.2, 1.2); x = e.clientX; y = e.clientY; };
    el.addEventListener('pointerdown', dn); addEventListener('pointerup', up); addEventListener('pointermove', mv); return () => { el.removeEventListener('pointerdown', dn); removeEventListener('pointerup', up); removeEventListener('pointermove', mv); };
  }, [gl]);
  useFrame((_, dt0) => {
    const dt = Math.min(dt0, 0.05), o = orbit.current!, q = w.current;
    if (q.on) {
      const c = camera.position, C = LIFT.car, cx = (C.x0 + C.x1) / 2, cy = (C.y0 + C.y1) / 2;
      if (q.ride) { const to = s.lift * LV.U, tx = q.ride === 1 ? cx : 6.25, ty = q.ride === 1 ? cy : 9.15; if (q.ride === 1) c.y = Math.max(c.y, liftZ.v + EYE - 0.4); const k = 1 - Math.exp(-dt * 5); c.x += (tx - c.x) * k; c.z += (-ty - c.z) * k; c.y += ((q.ride === 1 ? liftZ.v : to) + EYE - c.y) * (1 - Math.exp(-dt * 14)); if (q.ride === 1 && Math.abs(liftZ.v - to) < 0.004 && Math.hypot(c.x - cx, -c.z - cy) < 0.05) { q.ride = 2; q.z = to; q.yaw = 0; q.pitch = 0; onFloorChange(to); } if (q.ride === 2 && Math.hypot(c.x - 6.25, -c.z - 9.15) < 0.04) q.ride = 0; }
      else {
        const K = input.keys, f = (K.has('w') || K.has('arrowup') ? 1 : 0) - (K.has('s') || K.has('arrowdown') ? 1 : 0), r = (K.has('d') ? 1 : 0) - (K.has('a') ? 1 : 0); q.yaw += ((K.has('arrowleft') ? 1 : 0) - (K.has('arrowright') ? 1 : 0)) * dt * 1.7;
        if (f || r) { const v = (K.has('shift') ? 3.4 : 1.9) * dt / Math.hypot(f, r), sx = Math.sin(q.yaw), cz = Math.cos(q.yaw), dx = (-sx * f + cz * r) * v, dy = (cz * f + sx * r) * v; const tr = (x: number, y: number) => { const z = step(x, y, q.z); if (z === null) return false; c.x = x; c.z = -y; if ((z > 1.6) !== (q.z > 1.6)) onFloorChange(z); q.z = z; return true; }; if (!tr(c.x + dx, -c.z + dy) && !tr(c.x + dx, -c.z)) tr(c.x, -c.z + dy); }
        c.y += (q.z + EYE - c.y) * (1 - Math.exp(-dt * 10));
      }
      camera.rotation.set(q.pitch, q.yaw, 0, 'YXZ'); return;
    }
    const g = go.current; if (g) { g.k = Math.min(1, g.k + dt / 1.5); const e = g.k * g.k * (3 - 2 * g.k); camera.position.lerpVectors(g.p0, g.p, e); o.target.lerpVectors(g.t0, g.t, e); cam.fov = g.f0 + (g.fov - g.f0) * e; cam.updateProjectionMatrix(); if (g.k >= 1) go.current = null; }
    if (input.zoom) { if (view.look) { cam.fov = THREE.MathUtils.clamp(cam.fov * (input.zoom > 0 ? 0.88 : 1.14), 28, 100); cam.updateProjectionMatrix(); } else camera.position.sub(o.target).multiplyScalar(input.zoom > 0 ? 0.84 : 1.19).add(o.target); input.zoom = 0; }
    o.update();
  });
  return <OrbitControls ref={orbit} enabled={!s.walk} enableDamping dampingFactor={0.09} rotateSpeed={view.look ? -0.32 : 0.75} enableZoom={!view.look} enablePan={!view.look} minDistance={0.1} maxDistance={48} maxPolarAngle={view.look ? 2.6 : 1.53} />;
}
