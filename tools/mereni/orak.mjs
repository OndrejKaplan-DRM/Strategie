import { readFileSync } from 'fs';
process.argv[1] = 'x';
const { popis, odpovedi } = await import('/home/claude/svetlolom/tools/orakulum.mjs');
for (const s of process.argv.slice(2)) for (const [k, r] of Object.entries(JSON.parse(readFileSync(s, 'utf8')))) { const [f, g] = r.d.split('-'); console.log(`\n${k}: rovnováha ${r.v.toFixed(2)}`); const [a, b] = odpovedi(r); for (const [q, l, v] of [[f, a, r.x], [g, b, r.y]]) l.forEach((o, i) => console.log(`  ${q.padEnd(6)} ${(Math.round(v[i] * 100) + ' %').padStart(5)}  ${popis(o.m).padEnd(48)} ← ${popis(o.odpoved)} (${o.zisk >= 0 ? '+' : ''}${o.zisk.toFixed(2)})`)); console.log(r.M.map((q) => q.map((v) => v.toFixed(2).padStart(6)).join('')).join('\n')); }
