/**
 * Single source of truth for the house. Every drawing, the 3D model, the
 * path-traced stills and the feasibility checks are generated from this file.
 *
 * Units: metres. x = 0..8 across the plot (left to right seen from the street),
 * y = 0 at the street boundary, 15 at the rear boundary, z = height above ground-floor level.
 */
export type Rect = { x0: number; y0: number; x1: number; y1: number };
export type Level = 'G' | 'U';
export type RoomId = string;

export const PLOT = { w: 8, l: 15 };
export const LV = {
  G: 0, U: 3.15, // finished floor levels
  ceilG: 2.75, ceilU: 6.0, roofTop: 6.3, parapet: 6.75, ground: -0.15,
};
export const EXT = 0.15; // external and party walls
export const INT = 0.1; // internal walls, plastered light block
export const ENVELOPE = {
  G: { x0: 0, y0: 3.0, x1: 8, y1: 13.0 } as Rect,
  U: { x0: 0, y0: 2.4, x1: 8, y1: 13.85 } as Rect, // front-right part of this is open above the garden
};

export interface Room extends Rect {
  id: RoomId; name: string; level: Level;
  kind: 'habitable' | 'wet' | 'service' | 'circulation' | 'outdoor' | 'void';
  open?: boolean; // part of an open-plan zone
}
const r = (id: string, name: string, level: Level, kind: Room['kind'], x0: number, y0: number, x1: number, y1: number, open = false): Room =>
  ({ id, name, level, kind, x0, y0, x1, y1, open });

export const ROOMS: Room[] = [
  r('front-garden', 'Front garden', 'G', 'outdoor', 0, 0, 8, 3.0),
  r('foyer', 'Foyer', 'G', 'circulation', 0.15, 3.15, 2.05, 6.35, true),
  r('living', 'Living room', 'G', 'habitable', 2.05, 3.15, 7.85, 6.25, true),
  r('hall', 'Hall', 'G', 'circulation', 3.05, 6.25, 4.5, 8.55, true),
  r('utility', 'Laundry and store', 'G', 'service', 0.15, 6.45, 2.95, 7.75),
  r('guest-bath', 'Guest bathroom', 'G', 'wet', 0.15, 7.85, 2.95, 9.4),
  r('guest', 'Guest bedroom', 'G', 'habitable', 0.15, 9.5, 2.95, 12.85),
  r('kitchen', 'Kitchen and dining', 'G', 'habitable', 3.05, 8.55, 7.85, 12.85, true),
  r('rear-garden', 'Rear garden', 'G', 'outdoor', 0.15, 13.0, 7.85, 14.85),

  r('balcony', 'Front balcony', 'U', 'outdoor', 0, 1.35, 4.1, 2.4),
  r('master', 'Master bedroom', 'U', 'habitable', 0.15, 2.55, 4.0, 6.3),
  r('master-bath', 'Master bathroom', 'U', 'wet', 0.15, 6.4, 2.65, 8.4),
  r('dressing', 'Walk-in closet', 'U', 'service', 2.75, 6.4, 4.55, 8.4),
  r('void', 'Void over living', 'U', 'void', 4.1, 3.15, 7.85, 6.25),
  r('lounge', 'Family lounge', 'U', 'habitable', 0.15, 8.55, 7.85, 10.5, true),
  r('bed2', 'Bedroom 2', 'U', 'habitable', 0.15, 10.6, 3.05, 13.7),
  r('bath2', 'Shared bathroom', 'U', 'wet', 3.15, 10.6, 4.75, 13.7),
  r('bed3', 'Bedroom 3', 'U', 'habitable', 4.85, 10.6, 7.85, 13.7),
];

/* ---------- stair and lift: one centrepiece ---------- */
export const STAIR = {
  risers: 18, rise: 3.15 / 18, going: 0.28, width: 0.9, treadT: 0.06,
  block: { x0: 4.65, y0: 6.25, x1: 7.85, y1: 8.55 } as Rect,
  perFlight: 6, // risers per flight, so never more than 6 before a landing
};
export interface Tread extends Rect { z: number; landing?: boolean; flight: number }
/** 5 treads + quarter landing, 5 treads + quarter landing, 5 treads to the upper floor. */
export const TREADS: Tread[] = (() => {
  const { block: b, going: g, width: w, rise } = STAIR;
  const out: Tread[] = []; let n = 1;
  for (let i = 0; i < 5; i++, n++) out.push({ x0: b.x0, x1: b.x0 + w, y1: b.y1 - i * g, y0: b.y1 - (i + 1) * g, z: n * rise, flight: 1 });
  out.push({ x0: b.x0, x1: b.x0 + w, y0: b.y0, y1: b.y0 + w, z: n++ * rise, landing: true, flight: 1 });
  for (let i = 0; i < 5; i++, n++) out.push({ x0: b.x0 + w + i * g, x1: b.x0 + w + (i + 1) * g, y0: b.y0, y1: b.y0 + w, z: n * rise, flight: 2 });
  out.push({ x0: b.x1 - w, x1: b.x1, y0: b.y0, y1: b.y0 + w, z: n++ * rise, landing: true, flight: 2 });
  for (let i = 0; i < 5; i++, n++) out.push({ x0: b.x1 - w, x1: b.x1, y0: b.y0 + w + i * g, y1: b.y0 + w + (i + 1) * g, z: n * rise, flight: 3 });
  return out;
})();
export const LIFT = {
  shaft: { x0: 5.58, y0: 7.18, x1: 6.92, y1: 8.55 } as Rect, // outside of glass: 1.34 x 1.37
  car: { x0: 5.72, y0: 7.32, x1: 6.78, y1: 8.4 } as Rect, // 1.06 x 1.08 platform
  door: { a: 5.85, b: 6.65, h: 2.05 }, // 0.80 clear, opens to y+ on both floors
  top: 3.15 + 2.6, pit: 0.12,
};

/* ---------- walls ---------- */
export interface Opening {
  k: 'hinged' | 'slide' | 'pivot' | 'window' | 'open' | 'curtain' | 'pocket';
  a: number; b: number; sill?: number; head: number;
  hinge?: 'a' | 'b'; into?: 1 | -1; // swing direction along +/- the wall normal
  room?: RoomId; id?: string;
}
export interface Wall extends Rect { id: string; level: Level; z0: number; z1: number; ext?: boolean; stone?: boolean; op?: Opening[] }
const w = (id: string, level: Level, x0: number, y0: number, x1: number, y1: number, o: Partial<Wall> = {}): Wall =>
  ({ id, level, x0, y0, x1, y1, z0: level === 'G' ? 0 : LV.U, z1: level === 'G' ? LV.U : LV.roofTop, ...o });

export const WALLS: Wall[] = [
  // ground, external
  w('g-left', 'G', 0, 3.0, 0.15, 13.0, { ext: true }),
  w('g-right', 'G', 7.85, 3.0, 8, 13.0, { ext: true }),
  w('g-front', 'G', 0.15, 3.0, 4.15, 3.15, { ext: true, stone: true, op: [
    { k: 'pivot', a: 0.8, b: 1.9, head: 2.5, hinge: 'a', into: 1, id: 'main', room: 'foyer' },
    { k: 'window', a: 2.15, b: 3.95, sill: 0, head: 2.6, room: 'living' }] }),
  w('front-glass', 'G', 4.15, 3.0, 7.4, 3.15, { ext: true, z1: LV.roofTop, op: [{ k: 'curtain', a: 4.15, b: 7.4, sill: 0, head: 5.9, room: 'living' }] }),
  w('pylon', 'G', 7.4, 3.0, 7.85, 3.15, { ext: true, z1: LV.roofTop }),
  w('g-rear', 'G', 0.15, 12.85, 7.85, 13.0, { ext: true, op: [
    { k: 'window', a: 0.6, b: 2.5, sill: 0, head: 2.5, room: 'guest' },
    { k: 'slide', a: 3.45, b: 7.65, sill: 0, head: 2.6, room: 'kitchen', id: 'garden' }] }),
  // ground, internal
  w('g-util-f', 'G', 0.15, 6.35, 3.05, 6.45),
  w('g-spine', 'G', 2.95, 6.45, 3.05, 12.85, { op: [
    { k: 'hinged', a: 6.75, b: 7.5, head: 2.2, hinge: 'a', into: -1, room: 'utility' },
    { k: 'hinged', a: 7.95, b: 8.7, head: 2.2, hinge: 'a', into: -1, room: 'guest-bath' },
    { k: 'hinged', a: 9.58, b: 10.43, head: 2.2, hinge: 'a', into: -1, room: 'guest' }] }),
  w('g-bath-f', 'G', 0.15, 7.75, 2.95, 7.85),
  w('g-bath-r', 'G', 0.15, 9.4, 2.95, 9.5),

  // upper, external
  w('u-left', 'U', 0, 2.4, 0.15, 13.85, { ext: true }),
  w('u-right', 'U', 7.85, 3.0, 8, 13.85, { ext: true }),
  w('u-front', 'U', 0.15, 2.4, 4.0, 2.55, { ext: true, op: [{ k: 'slide', a: 0.7, b: 3.6, sill: 0, head: 2.55, room: 'master', id: 'balcony' }] }),
  w('u-rear', 'U', 0.15, 13.7, 7.85, 13.85, { ext: true, op: [
    { k: 'window', a: 0.5, b: 2.6, sill: 0.45, head: 2.5, room: 'bed2' },
    { k: 'window', a: 3.5, b: 4.4, sill: 1.6, head: 2.4, room: 'bath2' },
    { k: 'window', a: 5.3, b: 7.4, sill: 0.45, head: 2.5, room: 'bed3' }] }),
  // upper, internal
  w('u-void', 'U', 4.0, 2.4, 4.1, 6.4, { ext: true }),
  w('u-suite', 'U', 0.15, 6.3, 4.0, 6.4, { op: [
    { k: 'pocket', a: 1.55, b: 2.3, head: 2.2, room: 'master-bath' },
    { k: 'open', a: 2.9, b: 3.85, head: 2.4, room: 'dressing', id: 'to-master' }] }),
  w('u-suite2', 'U', 4.1, 6.3, 4.55, 6.4),
  w('u-dress', 'U', 2.65, 6.4, 2.75, 8.4),
  w('u-core', 'U', 4.55, 6.3, 4.65, 8.5),
  w('u-lounge', 'U', 0.15, 8.4, 4.55, 8.5, { op: [{ k: 'hinged', a: 2.85, b: 3.7, head: 2.2, hinge: 'a', into: -1, room: 'dressing' }] }),
  w('u-beds', 'U', 0.15, 10.5, 7.85, 10.6, { op: [
    { k: 'hinged', a: 2.12, b: 2.97, head: 2.2, hinge: 'b', into: 1, room: 'bed2' },
    { k: 'hinged', a: 3.42, b: 4.17, head: 2.2, hinge: 'a', into: 1, room: 'bath2' },
    { k: 'hinged', a: 4.93, b: 5.78, head: 2.2, hinge: 'a', into: 1, room: 'bed3' }] }),
  w('u-b2', 'U', 3.05, 10.6, 3.15, 13.7),
  w('u-b3', 'U', 4.75, 10.6, 4.85, 13.7),
];

/* ---------- structure and services ---------- */
export interface Column extends Rect { id: string; level: 'G' | 'B' }
const c = (id: string, x0: number, y0: number, x1: number, y1: number, level: 'G' | 'B' = 'B'): Column => ({ id, x0, y0, x1, y1, level });
export const COLUMNS: Column[] = [
  c('A1', 0, 3.0, 0.15, 3.4), c('A2', 0, 6.2, 0.15, 6.6), c('A3', 0, 9.25, 0.15, 9.65), c('A4', 0, 12.6, 0.15, 13.0),
  c('C1', 7.85, 3.0, 8, 3.4), c('C2', 7.85, 6.2, 8, 6.6), c('C3', 7.85, 9.25, 8, 9.65), c('C4', 7.85, 12.6, 8, 13.0),
  c('B1', 4.0, 3.0, 4.15, 3.3), c('B2', 4.5, 6.25, 4.65, 6.55), c('B3', 2.9, 9.3, 3.05, 9.6, 'G'), c('B4', 3.05, 12.7, 3.2, 13.0, 'G'),
];
export interface Duct extends Rect { id: string; label: string; serves: RoomId[] }
export const DUCTS: Duct[] = [
  { id: 'S1', label: 'Pipe and vent shaft 1', x0: 0.15, y0: 7.85, x1: 0.45, y1: 8.35, serves: ['guest-bath', 'master-bath', 'utility'] },
  { id: 'S2', label: 'Pipe and vent shaft 2', x0: 3.15, y0: 12.2, x1: 3.4, y1: 12.7, serves: ['bath2', 'kitchen'] },
];
export const SKYLIGHTS: Rect[] = [{ x0: 4.95, y0: 6.55, x1: 7.55, y1: 8.25 }, { x0: 0.9, y0: 9.0, x1: 2.9, y1: 9.7 }, { x0: 0.5, y0: 6.7, x1: 1.4, y1: 7.6 }];

/* ---------- furniture ---------- */
export interface Item extends Rect { id: string; kind: string; room: RoomId; h: number; face?: 'x+' | 'x-' | 'y+' | 'y-'; label?: string; walk?: boolean }
const f = (kind: string, room: RoomId, x0: number, y0: number, x1: number, y1: number, h: number, face?: Item['face'], label?: string, walk = false): Item =>
  ({ id: `${room}-${kind}-${x0}-${y0}`, kind, room, x0, y0, x1, y1, h, face, label, walk });
export const FURNITURE: Item[] = [
  // foyer
  f('console', 'foyer', 0.15, 4.45, 0.5, 5.85, 0.8, 'x+', 'Console'),
  f('screen', 'foyer', 2.05, 3.75, 2.13, 5.55, 2.75, undefined, 'Walnut screen'),
  // living
  f('rug', 'living', 3.45, 3.35, 6.95, 6.05, 0.02, undefined, undefined, true),
  f('sofa', 'living', 3.2, 3.25, 4.2, 5.6, 0.78, 'x+', 'Sofa 2.35 x 1.00'),
  f('coffee', 'living', 4.95, 3.95, 5.65, 5.2, 0.34, undefined, 'Coffee table'),
  f('armchair', 'living', 5.95, 3.28, 6.7, 4.03, 0.74, 'y+', 'Armchair'),
  f('media', 'living', 7.45, 3.45, 7.85, 6.05, 0.4, 'x-', 'Media console'),
  // utility
  f('laundry', 'utility', 0.15, 6.45, 0.8, 7.75, 0.92, 'x+', 'Washer, dryer, sink'),
  f('store', 'utility', 0.85, 7.4, 2.1, 7.75, 2.4, 'y-', 'Shelving'),
  // guest bath
  f('shower', 'guest-bath', 0.15, 8.35, 1.1, 9.4, 2.1, 'x+', 'Shower', true),
  f('wc', 'guest-bath', 1.28, 8.75, 1.66, 9.4, 0.42, 'y-'),
  f('vanity', 'guest-bath', 1.85, 8.95, 2.9, 9.4, 0.85, 'y-', 'Vanity'),
  // guest bedroom
  f('wardrobe', 'guest', 0.15, 9.5, 1.85, 10.1, 2.5, 'y+', 'Wardrobe'),
  f('bed', 'guest', 0.15, 10.98, 2.25, 12.38, 0.55, 'x+', 'Bed 1.40 x 2.00'),
  f('night', 'guest', 0.15, 12.42, 0.55, 12.82, 0.45, 'x+'),
  // kitchen and dining
  f('tall', 'kitchen', 7.2, 8.7, 7.85, 10.3, 2.5, 'x-', 'Fridge, oven tower'),
  f('counter', 'kitchen', 7.2, 10.3, 7.85, 12.75, 0.9, 'x-', 'Counter, sink, hob'),
  f('island', 'kitchen', 5.25, 9.5, 6.15, 11.1, 0.9, 'x-', 'Island 1.60 x 0.90'),
  f('table', 'kitchen', 5.25, 11.1, 6.15, 12.6, 0.75, undefined, 'Table 1.50 x 0.90'),
  f('stool', 'kitchen', 4.88, 9.72, 5.28, 10.12, 0.65, 'x+'),
  f('stool', 'kitchen', 4.88, 10.44, 5.28, 10.84, 0.65, 'x+'),
  f('chair', 'kitchen', 4.78, 11.2, 5.28, 11.7, 0.8, 'x+'), f('chair', 'kitchen', 4.78, 11.95, 5.28, 12.45, 0.8, 'x+'),
  f('chair', 'kitchen', 6.12, 11.2, 6.58, 11.7, 0.8, 'x-'), f('chair', 'kitchen', 6.12, 11.95, 6.58, 12.45, 0.8, 'x-'),
  // master suite
  f('rug', 'master', 1.2, 2.95, 3.2, 5.7, 0.02, undefined, undefined, true),
  f('bedking', 'master', 0.15, 3.42, 2.35, 5.22, 0.6, 'x+', 'King bed 1.80 x 2.00'),
  f('night', 'master', 0.15, 2.85, 0.6, 3.35, 0.45, 'x+'), f('night', 'master', 0.15, 5.29, 0.6, 5.79, 0.45, 'x+'),
  f('mediaslim', 'master', 3.7, 3.5, 4.0, 5.2, 0.4, 'x-', 'TV'),
  f('wardrobe', 'dressing', 3.95, 6.4, 4.55, 8.4, 2.6, 'x-', 'Wardrobe 2.00'),
  f('shower', 'master-bath', 0.15, 6.4, 1.1, 7.8, 2.1, 'x+', 'Shower', true),
  f('wc', 'master-bath', 0.72, 7.75, 1.1, 8.4, 0.42, 'y-'),
  f('vanity', 'master-bath', 1.25, 7.9, 2.65, 8.4, 0.85, 'y-', 'Double vanity'),
  // lounge
  f('rug', 'lounge', 0.6, 8.7, 2.6, 10.3, 0.02, undefined, undefined, true),
  f('sofa', 'lounge', 0.15, 8.6, 1.05, 10.4, 0.74, 'x+', 'Sofa'),
  f('sidetable', 'lounge', 1.4, 9.0, 1.85, 9.45, 0.38),
  f('armchair', 'lounge', 1.3, 9.75, 2.0, 10.45, 0.74, 'y-'),
  f('tvwall', 'lounge', 1.3, 8.55, 2.4, 8.63, 1.8, 'y+', 'TV'),
  // bedroom 2
  f('bed', 'bed2', 0.15, 10.6, 1.55, 12.7, 0.55, 'y+', 'Bed 1.40 x 2.00'),
  f('night', 'bed2', 1.6, 10.6, 2.0, 11.0, 0.45, 'y+'),
  f('wardrobe', 'bed2', 2.45, 11.55, 3.05, 13.05, 2.5, 'x-', 'Wardrobe'),
  f('desk', 'bed2', 0.2, 13.15, 1.7, 13.7, 0.75, 'y-', 'Desk'), f('chair', 'bed2', 0.7, 12.82, 1.15, 13.27, 0.8, 'y+'),
  // bedroom 3
  f('bed', 'bed3', 6.45, 10.6, 7.85, 12.7, 0.55, 'y+', 'Bed 1.40 x 2.00'),
  f('night', 'bed3', 6.0, 10.6, 6.4, 11.0, 0.45, 'y+'),
  f('wardrobe', 'bed3', 4.85, 11.55, 5.45, 13.05, 2.5, 'x+', 'Wardrobe'),
  f('desk', 'bed3', 6.3, 13.15, 7.8, 13.7, 0.75, 'y-', 'Desk'), f('chair', 'bed3', 6.85, 12.82, 7.3, 13.27, 0.8, 'y+'),
  // shared bath
  f('vanity', 'bath2', 4.3, 11.35, 4.75, 12.2, 0.85, 'x-', 'Vanity'),
  f('wc', 'bath2', 4.1, 12.3, 4.75, 12.68, 0.42, 'x-'),
  f('shower', 'bath2', 3.15, 12.8, 4.75, 13.7, 2.1, 'y-', 'Shower', true),
];

export const area = (q: Rect) => (q.x1 - q.x0) * (q.y1 - q.y0);
export const room = (id: RoomId) => ROOMS.find((q) => q.id === id)!;
export const overlap = (a: Rect, b: Rect, tol = 1e-6) =>
  Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > tol && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > tol;
