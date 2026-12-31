import { runChecks, areas } from '../src/design/checks';
const c = runChecks(); let g = '';
for (const q of c) { if (q.group !== g) console.log('\n' + (g = q.group)); console.log(`  ${q.ok ? 'ok  ' : 'FAIL'} ${q.name.padEnd(34)} ${q.value}  [${q.target}]`); }
console.log(areas(), `${c.filter((q) => q.ok).length}/${c.length}`); process.exit(c.every((q) => q.ok) ? 0 : 1);
