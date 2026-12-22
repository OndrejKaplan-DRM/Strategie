// Vyrobí stránku a dokument do repa ze skladby.mjs
import { writeFileSync } from 'node:fs';
import { SPOLECNE, ODDILY } from './skladby.mjs';
const st = (s) => s.style.replace(', ', ', instrumental, '),
  ly = (s) => s.ly.map((x) => `[${x}]`).join('\n'),
  ti = (s) => `${s.cz} – ${s.en} [${s.slot}]`,
  all = ODDILY.flatMap((o) => o.s);
const data = JSON.stringify(
  ODDILY.map((o) => ({
    ...o,
    s: o.s.map((s) => ({
      slot: s.slot,
      cz: s.cz,
      en: s.en,
      kdy: s.kdy,
      t: s.t,
      w: s.w || 35,
      ucho: s.ucho,
      style: st(s),
      ex: s.ex,
      ly: ly(s),
      ti: ti(s),
    })),
  }))
);
const html = `<!DOCTYPE html>
<html lang="cs"><head><meta charset="utf-8"><title>Hudba Dinferno</title>
<meta name="claude:search" content="Šestnáct zadání pro Suno k hudbě strategie Dinferno: nabídka, pauza, tři národy v klidu a v boji, čtyři krajiny, nebezpečí, anomálie, výhra a prohra. U každé skladby se zkopíruje styl, zákazy, stavba a název a odškrtne se, co je hotové. Průmyslový vzhled, beton a suříková červeň. Jinak: herní soundtrack, prompty pro generátor hudby.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alegreya+Sans:wght@500;700;800&family=Grenze+Gotisch:wght@600&display=swap">
<style>
:root{color-scheme:light dark;--bg:light-dark(#d8d4cb,#191512);--ink:light-dark(#1a1511,#ebe4d8);--deska:light-dark(#e9e5dd,#241e19);--linka:light-dark(#a59e92,#4a4038);--sur:light-dark(#a8261a,#ef6a52);--tlum:light-dark(#51483f,#b8ab9b)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}html{scroll-padding-top:64px;scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--ink);font:500 17px/1.5 'Alegreya Sans','Segoe UI',sans-serif;overflow-x:clip}
.b{padding-inline:max(16px,calc((100vw - 1240px)/2 + 24px))}
h1,h2{font:600 44px/1.05 'Grenze Gotisch',Georgia,serif;margin:0}h2{font-size:36px}h3{font-size:22px;line-height:1.2;margin:0}
p{margin:0;max-width:68ch}button{font:700 15px/1 'Alegreya Sans',sans-serif;min-height:44px;padding:0 16px;border:0;border-radius:3px;background:var(--sur);color:light-dark(#fff,#191512);cursor:pointer}
button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
</style></head><body>
<style>.hlava img{display:block;width:100%;height:clamp(240px,42vw,520px);object-fit:cover;object-position:40% 40%}.uvod{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:24px 48px;padding-block:32px 36px}.uvod p+p{margin-top:10px}dl{margin:0;display:grid;grid-template-columns:max-content minmax(0,1fr);gap:6px 18px;align-content:start}dt{font-weight:800}dd{margin:0}@media(max-width:760px){.uvod{grid-template-columns:minmax(0,1fr)}h1{font-size:36px}}</style>
<header class="hlava"><img src="zakladna.jpg" alt="Noční základna Molotu: vysoká pec, kotle, chladicí věž a rozsvícená továrna"></header>
<section class="uvod b"><div><h1>Šestnáct skladeb, jeden motiv</h1><p style="margin-top:14px">Začni skladbou <b>Inferno d</b>. Nese sestupný motiv čtyř tónů, který se vrací ve všech ostatních, a podle ní poznáš, jestli drží celek. Potom ber národy, krajiny a nakonec zlomové chvíle.</p><p>Z každého generování vezmi lepší ze dvou verzí a <b>stáhni jen tu</b>: stažení je omezené, generování ne tolik. Název nech tak, jak ho zkopíruješ, slovo v hranaté závorce mi řekne, kam skladba patří. Skladby vygenerované ještě pod názvy Wolfram, Abyssalis a Axiom nepředělávej, zařadím je k Molotu, Benthosu a Plutonu.</p><p>Přechody mezi klidem, nebezpečím a bojem udělám já: všechny skladby mají příbuzné tempo a stejný základní tón a z bojových si oddělím bicí, basy a zbytek, aby se vrstvy přidávaly podle dění.</p></div>
<div><h3 style="margin-bottom:12px">Nastavení v Suno, pro všechny stejné</h3><dl>${SPOLECNE.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div></section>
<style>nav{position:sticky;top:0;z-index:2;background:var(--ink);color:var(--bg)}nav .r{display:flex;gap:22px;overflow-x:auto;align-items:center;min-height:52px;scrollbar-width:none}nav a{color:inherit;text-decoration:none;font-weight:700;flex:none;padding:12px 0}nav a:hover{text-decoration:underline}#stav{flex:none;margin-left:auto;font-weight:800}</style>
<nav><div class="r b">${ODDILY.map((o) => `<a href="#${o.id}">${o.name.split(',')[0]}</a>`).join('')}<span id="stav"></span></div></nav>
<style>.odd{padding-block:44px 8px}.odd>p{color:var(--tlum);margin-top:6px}.sk{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,9fr);gap:14px 36px;padding-block:26px;border-top:2px solid var(--ink);margin-top:22px}.sk .l p{margin-top:8px}.sk .l .u{border-top:1px solid var(--linka);padding-top:10px;margin-top:14px;color:var(--tlum)}.en{color:var(--tlum);font-weight:700}.hot{display:flex;gap:10px;align-items:center;min-height:44px;margin-top:10px;font-weight:700;cursor:pointer}.hot input{width:22px;height:22px;accent-color:var(--sur)}.pole{background:var(--deska);border-radius:3px;padding:14px 16px;margin-bottom:10px}.pole .z{display:flex;justify-content:space-between;gap:12px;align-items:center;margin-bottom:8px}.pole b{font-weight:800}.pole pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:500 16px/1.5 'Alegreya Sans',sans-serif}.dve{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}.dve .pole{margin:0}.pod{display:flex;flex-wrap:wrap;gap:10px 26px;align-items:center;margin-top:12px}.sk.ok h3{color:var(--tlum);text-decoration:line-through}@media(max-width:820px){.sk{grid-template-columns:minmax(0,1fr)}}@media(max-width:560px){.dve{grid-template-columns:minmax(0,1fr)}}</style>
<main id="m" class="b"></main>
<style>.konec{margin-top:40px;padding-block:36px 48px;background:var(--ink);color:var(--bg)}.konec p+p{margin-top:10px}.konec h2{margin-bottom:12px}</style>
<section class="konec b"><h2>Až budeš mít hotovo</h2><p>Soubory mi pošli sem do chatu, nebo je na GitHubu přetáhni do složky <b>prijem/hudba</b> v repu Strategie. Nemusí být všechny naráz: jakmile dorazí Inferno d a jeden národ, zapojím je a zkusíme přechody.</p><p>Repo je veřejné, takže i nahrané skladby uvidí kdokoli. Suno k placenému tarifu převádí práva ke skladbám stáhnutým v kvótě, jestli na ně vzniká i autorské právo, je právně nejisté.</p></section>
<script>{
const D=${data.replace(/</g, '\\u003c')};
const e=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pole=(n,k,s,i)=>'<div class="pole"><div class="z"><b>'+n+'</b><button data-k="'+k+'" data-i="'+i+'" id="k-'+i+'-'+k+'">Kopírovat</button></div><pre id="t-'+i+'-'+k+'">'+e(s)+'</pre></div>';
document.getElementById('m').innerHTML=D.map(o=>'<section class="odd" id="'+o.id+'"><h2>'+e(o.name)+'</h2><p>'+e(o.text)+'</p>'+o.s.map(s=>'<article class="sk" id="s-'+s.slot+'"><div class="l"><h3>'+e(s.cz)+'</h3><span class="en">'+e(s.en)+'</span><p>'+e(s.kdy)+'</p><p>Délka <b>'+s.t+'</b>'+(s.w!==35?', Weirdness <b>'+s.w+' %</b>':'')+'</p><p class="u">'+e(s.ucho)+'</p><label class="hot"><input type="checkbox" id="h-'+s.slot+'">Staženo</label></div><div>'+pole('Styles','style',s.style,s.slot)+'<div class="dve">'+pole('Exclude styles','ex',s.ex,s.slot)+pole('Lyrics','ly',s.ly,s.slot)+'</div><div class="pod"><span>Song Title: <b id="t-'+s.slot+'-ti">'+e(s.ti)+'</b></span><button data-k="ti" data-i="'+s.slot+'" id="k-'+s.slot+'-ti">Kopírovat název</button></div></div></article>').join('')+'</section>').join('');
let H={};try{H=JSON.parse(localStorage.getItem('hudba.hotovo')||'{}')}catch{}
const S=D.flatMap(o=>o.s),kresli=()=>{let n=0;for(const s of S){const c=document.getElementById('h-'+s.slot);c.checked=!!H[s.slot];n+=c.checked;document.getElementById('s-'+s.slot).classList.toggle('ok',c.checked)}document.getElementById('stav').textContent=n+' ze '+S.length};kresli();
document.addEventListener('change',v=>{if(!v.target.id.startsWith('h-'))return;H[v.target.id.slice(2)]=v.target.checked;try{localStorage.setItem('hudba.hotovo',JSON.stringify(H))}catch{}kresli()});
document.addEventListener('click',async v=>{const b=v.target.closest('button[data-k]');if(!b)return;const t=document.getElementById('t-'+b.dataset.i+'-'+b.dataset.k),p=b.dataset.p||(b.dataset.p=b.textContent);let ok=true;try{await navigator.clipboard.writeText(t.textContent)}catch{getSelection().selectAllChildren(t);ok=document.execCommand('copy')}b.textContent=ok?'Zkopírováno':'Označeno, dej Ctrl+C';setTimeout(()=>b.textContent=p,1600)});
}</script></body></html>`;
writeFileSync('index.html', html);
let md = `# Hudba: 16 zadání pro Suno\n\nVyrobeno z \`tools/hudba/skladby.mjs\`. Stránka s kopírováním: viz \`docs/ZVUK.md\`. Společné nastavení:\n\n${SPOLECNE.map(([a, b]) => `- **${a}:** ${b}`).join('\n')}\n`;
for (const o of ODDILY) {
  md += `\n## ${o.name}\n\n${o.text}\n`;
  for (const s of o.s)
    md += `\n### ${ti(s)}\n\n${s.kdy} Délka ${s.t}${s.w ? `, Weirdness ${s.w} %` : ''}. Při výběru: ${s.ucho}\n\n- **Styles:** ${st(s)}\n- **Exclude styles:** ${s.ex}\n- **Lyrics:** ${s.ly.map((x) => `\`[${x}]\``).join(' ')}\n`;
}
writeFileSync('HUDBA_SUNO.md', md);
console.log('nejdelší styl', Math.max(...all.map((s) => st(s).length)), 'znaků,', all.length, 'skladeb');
