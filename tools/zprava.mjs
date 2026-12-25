// Obrázek s výsledky zkoušky „jen základní jednotky“ pro Ondřeje: graf podle délky partie, tabulka národů a dva snímky ze hry.
// node tools/zprava.mjs out/zprava.png docs/mereni/souboje.jsonl out/souboj_a.png "popisek" out/souboj_b.png "popisek"
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from './prohlizec.mjs';

const [, , kam, data, ...obr] = process.argv,
  P = readFileSync(data, 'utf8')
    .split('\n')
    .filter((l) => l.endsWith('}'))
    .map((l) => JSON.parse(l))
    .filter((p) => (p.druh || 'zaklad') === 'zaklad'),
  JM = { hut: 'Molot', priliv: 'Benthos', chor: 'Pluton' },
  N = Object.keys(JM),
  pocet = (l) => [l.filter((p) => p.vyhra).length, l.length],
  USEKY = [
    ['do 8', 0, 480],
    ['8–9', 480, 540],
    ['9–10', 540, 600],
    ['10–11', 600, 660],
    ['11–13', 660, 780],
    ['13–15', 780, 900],
    ['nad 15', 900, 1e9],
  ];
const V = 190, // výška grafu
  S = 88, // šířka sloupce i s mezerou
  sloupce = USEKY.map(([jm, od, po], i) => {
    const [k, n] = pocet(P.filter((p) => p.t >= od && p.t < po)),
      v = n ? (k / n) * V : 0,
      x = 46 + i * S,
      y = 24 + V - v,
      r = Math.min(4, v);
    return `${v ? `<path d="M${x} ${24 + V}V${y + r}q0 ${-r} ${r} ${-r}H${x + 40 - r}q${r} 0 ${r} ${r}V${24 + V}z" fill="#338ced"/>` : ''}
      <text x="${x + 20}" y="${y - 8}" class="h">${k} z ${n}</text><text x="${x + 20}" y="${24 + V + 22}" class="o">${jm}</text>`;
  }).join(''),
  mrizka = [0, 50, 100]
    .map(
      (q) =>
        `<line x1="34" x2="${46 + USEKY.length * S - 40}" y1="${24 + V - (q / 100) * V}" y2="${24 + V - (q / 100) * V}" stroke="${q ? '#303030' : '#474747'}"/><text x="28" y="${28 + V - (q / 100) * V}" class="y">${q} %</text>`
    )
    .join(''),
  bunka = (a, b) => {
    const [k, n] = pocet(P.filter((p) => p.a === a && p.b === b));
    return `<td style="background:rgba(51,140,237,${(0.08 + (n ? k / n : 0) * 0.85).toFixed(2)})">${k} z ${n}</td>`;
  },
  [vk, vn] = pocet(P),
  pozde = pocet(P.filter((p) => p.t >= 660)),
  html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="${pathToFileURL(resolve('src/ui/fonts.css'))}">
<style>
*{font-variant-numeric:lining-nums tabular-nums}body{margin:0;background:#0b0b0b;color:#efefef;font:20px 'Alegreya Sans',system-ui;width:1600px;padding:44px 48px 40px;box-sizing:border-box}
h1{font-size:44px;margin:0 0 6px;font-weight:800;line-height:1.1}p{margin:0;color:#9c9c9c;max-width:1240px;line-height:1.35}
.r{display:flex;gap:24px;margin-top:26px}.k{background:#191919;border-radius:10px;padding:22px 26px}.k h2{font-size:23px;margin:0 0 4px}.k p{font-size:18px}
svg{display:block;margin-top:8px;overflow:visible}.h,.o,.y{font:18px 'Alegreya Sans',system-ui;text-anchor:middle;fill:#efefef}.o{fill:#9c9c9c}.y{fill:#9c9c9c;text-anchor:end;font-size:15px}
table{border-spacing:3px;margin-top:14px;font-size:20px}th{color:#9c9c9c;font-weight:500;padding:4px 12px;text-align:center}th.l{text-align:left;padding-left:0;white-space:nowrap}td{width:112px;height:54px;text-align:center;border-radius:4px}
.f{flex:1}.f img{width:100%;aspect-ratio:1536/690;object-fit:cover;object-position:top;border-radius:8px;display:block}.f div{margin-top:10px;line-height:1.35;color:#efefef}
</style>
<h1>Stačí stavět jen základní jednotky a kašlat na výzkum?</h1>
<p>Jedna strana staví jen jednotky ze základní dílny a nic nezkoumá, druhá hraje normálně. Obě řídí počítač na úrovni Velitel. ${vn} partií na čtyřech mapách.
Strana bez výzkumu vyhrála ${vk} z nich (${Math.round((100 * vk) / vn)} %), po 11. minutě ${pozde[0] ? `${pozde[0]} z ${pozde[1]}` : 'ani jednou'}. Podle národů: ${N.map((a) => `${JM[a]} ${pocet(P.filter((p) => p.a === a)).join(' z ')}`).join(', ')}.</p>
<div class="r"><div class="k"><h2>Kdy strana bez výzkumu vyhrávala</h2><p>podíl jejích výher podle toho, v které minutě partie skončila</p>
<svg width="${46 + USEKY.length * S}" height="${V + 58}">${mrizka}${sloupce}</svg></div>
<div class="k" style="flex:1"><h2>Kdo na koho</h2><p>výhry strany bez výzkumu (řádek) proti normální hře (sloupec)</p>
<table><tr><th></th>${N.map((b) => `<th>${JM[b]}</th>`).join('')}</tr>${N.map((a) => `<tr><th class="l">${JM[a]} bez výzkumu</th>${N.map((b) => bunka(a, b)).join('')}</tr>`).join('')}</table></div></div>
<div class="r">${[0, 1].map((i) => (obr[2 * i] ? `<div class="f"><img src="${pathToFileURL(resolve(obr[2 * i]))}"><div>${obr[2 * i + 1] || ''}</div></div>` : '')).join('')}</div>`;
const b = await launch(),
  p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto(pathToFileURL(resolve('package.json')).href);
await p.setContent(html, { waitUntil: 'load' });
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: kam, fullPage: true });
await b.close();
