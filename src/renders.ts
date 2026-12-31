declare const __STILLS__: string[];
/** Path-traced stills, in the order of the brief. */
const ALL: { id: string; name: string; note: string; tall?: boolean }[] = [
  { id: 'facade-day', name: 'Front facade, day', note: 'A white-framed balcony floats over the entrance; the living room glazes both floors beside a stone blade.' },
  { id: 'facade-night', name: 'Front facade, night', note: 'Warm coves, uplit palms and the stair glowing behind the tall glass.' },
  { id: 'rear', name: 'Rear facade', note: 'Boundary wall cut away for the view. The bedrooms overhang the deck by 0.85 m for shade.' },
  { id: 'rear-garden', name: 'Rear garden', note: 'Timber deck, stone wall and bench, open to the kitchen through 4.2 m of sliding glass.' },
  { id: 'front-garden', name: 'Front garden', note: 'Stepping path, plumeria, palms and a reflecting pool. No parking area.' },
  { id: 'balcony', name: 'Front balcony', note: 'Glass balustrade, timber lining and a planted view for the master bedroom.' },
  { id: 'living', name: 'Living room', note: 'Seating under the low ceiling opens into six metres of height at the marble wall.' },
  { id: 'double-height', name: 'Double-height living', note: 'Void, chandelier, stair and lift seen together from the front window.', tall: true },
  { id: 'stair', name: 'Main staircase', note: 'Three short flights of walnut treads on a steel spine, turning around the lift.', tall: true },
  { id: 'lift', name: 'Glass lift', note: 'The first step and the lift door sit side by side, facing the kitchen.', tall: true },
  { id: 'kitchen', name: 'Kitchen and dining', note: 'A 3.1 m line of marble island and walnut table, full-height joinery behind.' },
  { id: 'lounge', name: 'Family lounge', note: 'Skylit, between the bedrooms and the stair.' },
  { id: 'master', name: 'Master bedroom', note: 'King bed, full-width upholstered headboard, sliding doors to the balcony.' },
  { id: 'master-bath', name: 'Master bathroom', note: 'Walk-in shower, floating double vanity, backlit mirror.' },
  { id: 'bedroom-2', name: 'Bedroom 2', note: '1.40 m bed, wardrobe and a desk at the window.' },
  { id: 'bedroom-3', name: 'Bedroom 3', note: 'The mirrored plan, overlooking the rear garden.' },
  { id: 'guest', name: 'Guest bedroom', note: 'On the ground floor, a step from the guest bathroom and the lift.' },
  { id: 'plan-ground', name: 'Ground floor from above', note: 'Furnished, upper floor removed.', tall: true },
  { id: 'plan-upper', name: 'Second floor from above', note: 'Furnished, roof removed.', tall: true },
  { id: 'section', name: 'Cross-section', note: 'Stair, lift and void cut lengthwise, street on the right.' },
];
export const RENDERS = ALL.filter((r) => __STILLS__.includes(r.id));
