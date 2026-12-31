import { Kit } from './kit';
import { buildShell } from './shell';
import { buildCore } from './core';
import { buildFurniture } from './furniture';
import { buildGarden } from './garden';
import { packAtlas } from './atlas';
/** The whole house as merged meshes, one per layer and material. */
export function buildModel() { const k = new Kit(); buildShell(k); buildCore(k); buildFurniture(k); buildGarden(k); const m = k.meshes(); packAtlas(m);
  // slab and roof edges sit 6 mm behind the party-wall faces; done after packing so chart sizes stay whole
  for (const p of m) if (p.layer === 'u-slab' || p.layer === 'roof') { const a = p.geometry.attributes.position.array as Float32Array; for (let i = 0; i < a.length; i += 3) if (a[i + 1] >= 3) { if (Math.abs(a[i]) < 1e-4) a[i] = 0.006; else if (Math.abs(a[i] - 8) < 1e-4) a[i] = 7.994; } }
  return m; }
export type Part = ReturnType<Kit['meshes']>[number];
/** Meshes lit per vertex, in a fixed order that the baked file follows. */
export const vertexLit = (p: Part) => p.kind === 'v' && !p.layer.startsWith('ctx') && !/^(glass|led|lamp)/.test(p.mat);
