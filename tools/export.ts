/** Writes the model for Blender: raw buffers plus the material table. */
import { writeFileSync, mkdirSync } from 'node:fs';
import { buildModel, vertexLit } from '../src/model';
import { MATS, NORMALS } from '../src/model/materials';
import { DOWN_G, DOWN_U } from '../src/model/furniture';
import { LV, SKYLIGHTS } from '../src/design/plan';
const out = process.argv[2]; mkdirSync(out, { recursive: true });
const parts = buildModel(), chunks: Buffer[] = [], idx: unknown[] = []; let off = 0;
for (const p of parts) { const rec: Record<string, unknown> = { name: p.name, layer: p.layer, mat: p.mat, kind: p.kind, n: p.geometry.attributes.position.count, off, uv1: !!p.geometry.attributes.uv1, vlit: vertexLit(p) }; for (const a of ['position', 'normal', 'uv', ...(p.geometry.attributes.uv1 ? ['uv1'] : [])]) { const b = Buffer.from((p.geometry.attributes[a].array as Float32Array).buffer); chunks.push(b); off += b.length; } idx.push(rec); }
writeFileSync(out + '/geo.bin', Buffer.concat(chunks)); writeFileSync(out + '/scene.json', JSON.stringify({ parts: idx, mats: MATS, normals: NORMALS, downG: DOWN_G, downU: DOWN_U, LV, SKYLIGHTS }));
const v = parts.reduce((t, p) => t + p.geometry.attributes.position.count, 0); console.log(parts.length, 'meshes', v / 3, 'tris', (off / 1e6).toFixed(1), 'MB');
const L: Record<string, number> = {}; for (const p of parts) L[p.layer + '|' + p.kind] = (L[p.layer + '|' + p.kind] ?? 0) + p.geometry.attributes.position.count / 3; if (process.argv[3]) console.log(L);
