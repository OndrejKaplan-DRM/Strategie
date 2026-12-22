// Nabídka: nastavení, údaje o výkonu, uložené hry a O hře.
import { SCHEMA } from '../core/settings.js';
import { el } from './hud.js';
import { seg } from './spolecne.js';

const KEYS = [
  ['Levé tlačítko', 'výběr, tažením celá skupina'],
  ['Dvojklik', 'všechny stejné jednotky na obrazovce'],
  ['Pravé tlačítko', 'jít, útočit, těžit, opravit'],
  ['Shift', 'přidat do výběru, řadit rozkazy'],
  ['A', 'útok s postupem'],
  ['S', 'zastavit'],
  ['D', 'držet pozici'],
  ['F', 'hlídka'],
  ['Q W', 'schopnosti jednotky'],
  ['B', 'nabídka staveb'],
  ['Q až V', 'políčka příkazové karty'],
  ['Ctrl + číslo', 'uložit skupinu (funguje i Alt)'],
  ['Číslo', 'vybrat skupinu, dvakrát = ukázat'],
  ['Tab', 'další druh ve výběru'],
  ['H', 'další hlavní stavba'],
  ['F1', 'nečinný dělník'],
  ['F2', 'celé vojsko'],
  ['Levý Alt', 'technický pohled: síť polí, siluety, dosahy (ťuknutí 3 s, podržení stále)'],
  ['F5', 'rychlé uložení'],
  ['F9', 'zpět na rychlé uložení'],
  ['F8', 'ukazatel výkonu'],
  ['Mezerník', 'poslední událost'],
  ['P', 'zastavit čas, rozkazy platí dál'],
  ['Esc', 'zrušit nebo nabídka'],
  ['Kolečko', 'přiblížení'],
  ['Šipky, okraj', 'posun, taky prostřední tlačítko'],
];
const CREDITS = `<h2>Z čeho je postavená</h2><p>Kreslí ji three.js (MIT). Stroje, tvorové i krajina jsou vymodelované pro tuhle hru, jejich povrchy jsou zapečené ze skenů skutečného kovu, kamene a hlíny ze sbírek Poly Haven a ambientCG (CC0). Písmo Grenze Gotisch a Alegreya Sans (SIL OFL). Hudba je složená pro tuhle hru a hrají ji nahrané nástroje z volné sbírky VSCO 2 Community Edition (CC0), ze stejné sbírky je i část úderů a tónů v boji. Zvuky natočily stovky lidí ze sbírek Freesound a OpenGameArt, kteří je dali k volnému použití (CC0); jejich seznam je v repozitáři hry.</p>`;

/** Metody třídy Menu (this = nabídka). */
export const MenuNastaveni = {
  nastaveni(s, back) {
    this.root.classList.add('full');
    const a = this.app;
    const h = this.head(s, 'Nastavení', back);
    const rs = el('button', 'back pill', 'Vrátit výchozí');
    rs.onclick = () => {
      a.set.reset();
      a.audio?.ui('klik');
      this.open('nastaveni', back);
    };
    h.append(rs);
    const box = el('div', 'sets scroll');
    s.append(box);
    for (const d of SCHEMA) {
      if (d.sec) {
        box.append(el('h2', '', d.sec));
        box.lastChild.style.margin = '.7em 0 .2em';
        continue;
      }
      const r = el('div', 'set'),
        v = a.set.get(d.id);
      r.dataset.id = d.id;
      r.innerHTML = `<div>${d.name}${d.tip ? `<small>${d.tip}</small>` : ''}</div>`;
      if (d.type === 'bool') {
        const b = el('button', 'tog');
        b.setAttribute('role', 'switch');
        b.setAttribute('aria-label', d.name);
        b.setAttribute('aria-checked', v);
        b.onclick = () => {
          const n = !a.set.get(d.id);
          a.set.set(d.id, n);
          b.setAttribute('aria-checked', n);
          a.audio?.ui('klik');
        };
        r.append(b);
      } else if (d.type === 'enum') {
        const w = el('div', '', seg(d.opts, v));
        w.onclick = (e) => {
          const x = e.target.dataset.v;
          if (x === undefined) return;
          const o = d.opts.find((q) => String(q[0]) === x)[0];
          a.set.set(d.id, o);
          for (const b of w.querySelectorAll('button')) b.classList.toggle('on', b.dataset.v === x);
          a.audio?.ui('klik');
        };
        r.append(w);
      } else {
        const w = el('div', 'rng'),
          i = document.createElement('input'),
          o = el('output');
        i.type = 'range';
        i.min = d.min;
        i.max = d.max;
        i.step = d.step;
        i.value = v;
        i.setAttribute('aria-label', d.name);
        const show = () => {
          o.textContent = Math.round(i.value * 100) + ' %';
        };
        show();
        i.oninput = () => {
          a.set.set(d.id, +i.value);
          show();
        };
        i.onchange = () => a.audio?.ui('klik');
        w.append(i, o);
        r.append(w);
      }
      box.append(r);
    }
    box.append(el('h2', '', 'Údaje o výkonu'));
    box.lastChild.style.margin = '.9em 0 .2em';
    const m = el('p', 'dd mereni');
    m.textContent = a.vykon.text();
    const c = el('button', 'back pill', 'Zkopírovat údaje');
    c.onclick = () => {
      const done = (ok) => (c.textContent = ok ? 'Zkopírováno' : 'Označ text a zkopíruj ho ručně');
      a.audio?.ui('klik');
      const sel = getSelection();
      sel.selectAllChildren(m);
      (navigator.clipboard?.writeText(m.textContent) || Promise.reject()).then(
        () => done(true),
        () => done(document.execCommand('copy'))
      );
    };
    box.append(m, c);
  },
  ohre(s, zpet = 'hlavni') {
    this.root.classList.add('full');
    this.head(s, zpet === 'pauza' ? 'Ovládání' : 'O hře', () => this.open(zpet));
    const lay = this.app.set.get('klavesy'),
      k = (q) => (lay === 'qwertz' ? q.replace('Y', '#').replace('Z', 'Y').replace('#', 'Z') : q);
    s.append(
      el(
        'div',
        'about scroll',
        `<p>Dinferno je původní strategie v reálném čase. Svět, národy, jednotky, hudba i mapy vznikly jen pro ni.</p><p class="dd">Verze ${this.app.version}, sestavení ${this.app.build}</p><h2>Ovládání</h2><div class="keys">${KEYS.map(([a, b]) => `<kbd>${k(a)}</kbd><span>${b}</span>`).join('')}</div>${CREDITS}`
      )
    );
  },
};
