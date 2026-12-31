/** Camera presets in plan coordinates. `look` presets stand still and turn on the spot. */
export interface View { id: string; name: string; group: 'Outside' | 'Ground floor' | 'Second floor'; p: [number, number, number]; t: [number, number, number]; look?: boolean; fov?: number }
export const VIEWS: View[] = [
  { id: 'street', name: 'Street', group: 'Outside', p: [-1.2, -11.6, 2.4], t: [4.3, 3, 2.75] },
  { id: 'front-garden', name: 'Front garden', group: 'Outside', p: [8.4, -1.6, 1.6], t: [3.4, 3, 1.5], look: true, fov: 62 },
  { id: 'balcony', name: 'Balcony', group: 'Outside', p: [7.0, -3.6, 5.2], t: [2.2, 2.4, 4.3] },
  { id: 'aerial', name: 'Aerial', group: 'Outside', p: [-8.5, -6.5, 12.5], t: [4, 7, 2] },
  { id: 'above', name: 'From above', group: 'Outside', p: [4, 0.6, 27], t: [4, 7.6, 1.5] },
  { id: 'cut', name: 'Section view', group: 'Outside', p: [-13.5, 3.5, 6.2], t: [6, 7.6, 2.7] },
  { id: 'rear', name: 'Rear garden', group: 'Outside', p: [6.7, 14.05, 1.5], t: [2.2, 13.35, 1.5], look: true, fov: 78 },
  { id: 'living', name: 'Living room', group: 'Ground floor', p: [2.4, 6.1, 1.5], t: [6.9, 4.1, 1.75], look: true, fov: 72 },
  { id: 'double', name: 'Double height', group: 'Ground floor', p: [4.4, 3.35, 1.35], t: [6.6, 7.4, 2.9], look: true, fov: 82 },
  { id: 'stair', name: 'Stair and lift', group: 'Ground floor', p: [4.75, 3.45, 1.5], t: [6.1, 7.4, 2.1], look: true, fov: 70 },
  { id: 'kitchen', name: 'Kitchen and dining', group: 'Ground floor', p: [3.35, 8.95, 1.5], t: [6.6, 12, 1.25], look: true, fov: 68 },
  { id: 'guest', name: 'Guest bedroom', group: 'Ground floor', p: [2.8, 10.2, 1.5], t: [0.9, 12.4, 1.2], look: true, fov: 72 },
  { id: 'lounge', name: 'Family lounge', group: 'Second floor', p: [4.1, 10.2, 4.65], t: [1.2, 9.3, 4.4], look: true, fov: 68 },
  { id: 'landing', name: 'Landing over the void', group: 'Second floor', p: [5.1, 9.9, 4.75], t: [6.4, 5.5, 3.9], look: true, fov: 74 },
  { id: 'master', name: 'Master bedroom', group: 'Second floor', p: [3.75, 6.05, 4.6], t: [1.1, 3.5, 4.35], look: true, fov: 72 },
  { id: 'master-bath', name: 'Master bathroom', group: 'Second floor', p: [2.5, 6.5, 4.65], t: [0.9, 8.2, 4.3], look: true, fov: 80 },
  { id: 'bed2', name: 'Bedroom 2', group: 'Second floor', p: [2.25, 13.5, 4.6], t: [1.1, 10.9, 4.35], look: true, fov: 74 },
  { id: 'bed3', name: 'Bedroom 3', group: 'Second floor', p: [5.62, 10.75, 4.6], t: [7, 13.6, 4.3], look: true, fov: 74 },
];
