// Obrázek pro Ondřeje: jak vyrovnané jsou národy v celých partiích, s předchozím měřením pro srovnání, a k tomu snímky ze hry.
// node tools/zprava_narody.mjs out/narody.png "docs/mereni/partie_1.jsonl,docs/mereni/partie_2.jsonl" docs/mereni/prubezne_x.jsonl out/a.png "popisek" out/b.png "popisek"
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from './prohlizec.mjs';

const [, , kam, nova, stara, ...obr] = process.argv,
  cti = (f) =>
    f
      .split(',')
      .flatMap((q) => readFileSync(q, 'utf8').split('\n'))
      .filter((l) => l.endsWith('}'))
      .map((l) => JSON.parse(l)),
  JM = { hut: 'Molot', priliv: 'Benthos', chor: 'Pluton' },
  DV = [
    ['hut', 'priliv'],
    ['priliv', 'chor'],
    ['chor', 'hut'],
  ],
  VAHA = { vyrovnany: 0.5, spech: 0.25, hospodar: 0.25 },
  /** Podíl výher prvního národa vážený tím, jak často si soupeř které otevření vybírá, a jeho 95% nejistota. */
  podil = (P, a, b) => {
    let m = 0,
      v = 0;
    for (const x in VAHA)
      for (const y in VAHA) {
        const q = P.filter((p) => p.vitez && p.a === a && p.b === b && p.sa === x && p.sb === y),
          w = VAHA[x] * VAHA[y],
          p = (q.filter((r) => r.vitez === a).length + 1) / (q.length + 2);
        m += w * p;
        v += (w * w * p * (1 - p)) / Math.max(1, q.length);
      }
    return [100 * m, 196 * Math.sqrt(v)];
  },
  N = cti(nova),
  S = stara && stara !== '-' ? cti(stara) : null,
  T = N.map((p) => p.t).sort((x, y) => x - y),
  X = (q) => 170 + q * 11.6,
  radky = DV.map(([a, b], i) => {
    const y = 62 + i * 78,
      [m, e] = podil(N, a, b),
      s = S && podil(S, a, b);
    return `<text x="150" y="${y + 7}" class="l">${JM[a]}</text><text x="${X(100) + 20}" y="${y + 7}" class="p">${JM[b]}</text>
      <line x1="${X(0)}" x2="${X(100)}" y1="${y}" y2="${y}" stroke="#303030"/>
      ${s ? `<line x1="${X(s[0])}" x2="${X(m)}" y1="${y}" y2="${y}" stroke="#666" stroke-dasharray="3 4"/><circle cx="${X(s[0])}" cy="${y}" r="8" fill="#0f0f0f" stroke="#9c9c9c" stroke-width="2"/><text x="${X(s[0])}" y="${y - 16}" class="s">${Math.round(s[0])} %</text>` : ''}
      <line x1="${X(m - e)}" x2="${X(m + e)}" y1="${y}" y2="${y}" stroke="#338ced" stroke-width="4" stroke-linecap="round"/><circle cx="${X(m)}" cy="${y}" r="10" fill="#338ced" stroke="#191919" stroke-width="2"/>
      <text x="${X(m)}" y="${y - 18}" class="n">${Math.round(m)} %</text>`;
  }).join(''),
  osa = [0, 25, 50, 75, 100].map((q) => `<text x="${X(q)}" y="272" class="o">${q} %</text>`).join(''),
  html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="${pathToFileURL(resolve('src/ui/fonts.css'))}">
<style>
*{font-variant-numeric:lining-nums tabular-nums}body{margin:0;background:#0b0b0b;color:#efefef;font:20px 'Alegreya Sans',system-ui;width:1600px;padding:44px 48px 40px;box-sizing:border-box}
h1{font-size:44px;margin:0 0 6px;font-weight:800;line-height:1.1}p{margin:0;color:#9c9c9c;max-width:1300px;line-height:1.35}
.k{background:#191919;border-radius:10px;padding:22px 26px;margin-top:26px}.k h2{font-size:23px;margin:0 0 4px}.k p{font-size:18px}
svg{display:block;margin:6px auto 0;overflow:visible}text{font-family:'Alegreya Sans',system-ui;fill:#efefef;font-size:20px}.l{text-anchor:end;font-size:22px}.p{font-size:22px}
.n{text-anchor:middle;font-weight:700;font-size:22px}.s,.o{text-anchor:middle;fill:#9c9c9c;font-size:17px}
.r{display:flex;gap:24px;margin-top:26px}.f{flex:1}.f img{width:100%;aspect-ratio:1536/690;object-fit:cover;object-position:top;border-radius:8px;display:block}.f div{margin-top:10px;line-height:1.35}
i{font-style:normal;display:inline-block;width:14px;height:14px;border-radius:50%;background:#338ced;margin:0 6px 0 0;vertical-align:-1px}i.st{background:none;border:2px solid #9c9c9c;box-sizing:border-box;margin-left:18px}
</style>
<h1>Má některý národ navrch?</h1>
<p>Celé partie počítače proti počítači na úrovni Velitel: ${N.length} partií na všech sedmi mapách, každé otevření proti každému, z obou startovních míst. Obvyklá délka ${Math.round(T[T.length >> 1] / 60)} minut.</p>
<div class="k"><h2>Kolik partií vyhraje národ vlevo</h2><p><i></i>teď, čára ukazuje nejistotu měření${S ? '<i class="st"></i>dnes odpoledne, před opravou soupeře' : ''}. Tmavší pás je cíl, 43 až 57 %.</p>
<svg width="1480" height="284"><rect x="${X(43)}" y="22" width="${X(57) - X(43)}" height="228" fill="#262b31"/>${radky}${osa}</svg></div>
<div class="r">${[0, 1].map((i) => (obr[2 * i] ? `<div class="f"><img src="${pathToFileURL(resolve(obr[2 * i]))}"><div>${obr[2 * i + 1] || ''}</div></div>` : '')).join('')}</div>`;
for (const [a, b] of DV)
  console.log(
    JM[a],
    '–',
    JM[b],
    podil(N, a, b)
      .map((q) => q.toFixed(0))
      .join(' ± '),
    S ? `(předtím ${podil(S, a, b)[0].toFixed(0)})` : ''
  );
const b = await launch(),
  p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto(pathToFileURL(resolve('package.json')).href);
await p.setContent(html, { waitUntil: 'load' });
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: kam, fullPage: true });
await b.close();
