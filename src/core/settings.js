// Nastavení se schématem: jeden zdroj pravdy pro nabídku, ukládání i výchozí hodnoty.
export const SCHEMA = [
  { sec: 'Obraz' },
  {
    id: 'kvalita',
    name: 'Kvalita',
    type: 'enum',
    opts: [
      ['auto', 'Automatická'],
      ['usporna', 'Úsporná'],
      ['vyvazena', 'Vyvážená'],
      ['plna', 'Plná'],
    ],
    def: 'auto',
    tip: 'Automatická hlídá plynulost a sama ubírá, co stojí nejvíc.',
  },
  { id: 'stiny', name: 'Stíny', type: 'bool', def: true },
  { id: 'kvetena', name: 'Květena', type: 'bool', def: true },
  {
    id: 'jas',
    name: 'Jas',
    type: 'range',
    min: 0.7,
    max: 1.6,
    step: 0.05,
    def: 1,
    pct: true,
    tip: 'Zesvětlí hlavně noc a stíny, světlá místa nepřepálí.',
  },
  {
    id: 'molot',
    name: 'Vzhled Molotu',
    type: 'enum',
    opts: [
      ['barevny', 'Barevný'],
      ['puvodni', 'Původní'],
    ],
    def: 'barevny',
    tip: 'Barevný má každou stavbu a stroj jiný. Původní jednobarevná sada je schovaná tady; v rozehrané bitvě se projeví až v té další.',
    kdyz: () => !globalThis.__DATA, // do jednoho souboru na flashku se druhá sada nevejde
  },
  { id: 'zare', name: 'Záře', type: 'range', min: 0, max: 1, step: 0.1, def: 0.6, pct: true },
  {
    id: 'ukazatel',
    name: 'Ukazatel výkonu',
    type: 'bool',
    def: false,
    tip: 'Snímky za vteřinu a zátěž v rohu obrazovky. Přepíná ho i klávesa F8.',
  },
  { id: 'otresy', name: 'Otřesy obrazu', type: 'range', min: 0, max: 1, step: 0.1, def: 0.7, pct: true },
  { sec: 'Zvuk' },
  { id: 'hlasitost', name: 'Celková hlasitost', type: 'range', min: 0, max: 1, step: 0.05, def: 0.8, pct: true },
  { id: 'hudba', name: 'Hudba', type: 'range', min: 0, max: 1, step: 0.05, def: 0.6, pct: true },
  { id: 'zvuky', name: 'Zvuky', type: 'range', min: 0, max: 1, step: 0.05, def: 0.85, pct: true },
  { id: 'hlasy', name: 'Hlasy', type: 'range', min: 0, max: 1, step: 0.05, def: 0.9, pct: true },
  {
    id: 'rec',
    name: 'Řeč jednotek',
    type: 'enum',
    opts: [
      ['vlastni', 'Podle národa'],
      ['cesky', 'Česky'],
    ],
    def: 'vlastni',
    tip: 'Molot česky, Benthos latinsky, Pluton anglicky (překlad je v bublině). Příběh vždy česky.',
  },
  { id: 'titulky', name: 'Titulky', type: 'bool', def: true },
  { sec: 'Hra' },
  {
    id: 'rychlost',
    name: 'Rychlost hry',
    type: 'enum',
    opts: [
      [0.7, 'Pomalá'],
      [1, 'Normální'],
      [1.3, 'Rychlá'],
      [1.7, 'Závratná'],
    ],
    def: 1,
  },
  {
    id: 'zdravi',
    name: 'Ukazatele zdraví',
    type: 'enum',
    opts: [
      ['zranene', 'U zraněných'],
      ['vsechny', 'U všech'],
      ['sel', 'Jen u vybraných'],
    ],
    def: 'zranene',
  },
  {
    id: 'obrys',
    name: 'Obrys jednotek',
    type: 'enum',
    opts: [
      [0, 'Žádný'],
      [1.2, 'Jemný'],
      [2, 'Výrazný'],
    ],
    def: 1.2,
    tip: 'Linka v barvě hráče kolem jednotek a staveb, aby nesplynuly se zemí.',
  },
  {
    id: 'rozlozeni',
    name: 'Rozložení',
    type: 'enum',
    opts: [
      ['auto', 'Samo'],
      ['pocitac', 'Počítač'],
      ['telefon', 'Telefon'],
    ],
    def: 'auto',
    tip: 'Telefon má větší tlačítka a palcovou lištu místo kláves.',
  },
  { id: 'okraj', name: 'Posun u okraje obrazovky', type: 'bool', def: true },
  { id: 'posun', name: 'Rychlost posunu', type: 'range', min: 0.4, max: 2, step: 0.1, def: 1, pct: true },
  {
    id: 'klavesy',
    name: 'Rozložení kláves',
    type: 'enum',
    opts: [
      ['qwertz', 'QWERTZ (česká)'],
      ['qwerty', 'QWERTY'],
    ],
    def: 'qwertz',
  },
  { id: 'napoveda', name: 'Rady během hry', type: 'bool', def: true },
];
const KEY = 'dinferno.nastaveni.1';
// Hra se do verze 2 jmenovala jinak: uložené partie, postup a nastavení převezmeme pod novým jménem.
try {
  for (const k of Object.keys(localStorage))
    if (k.startsWith('svetlolom.')) {
      const n = 'dinferno.' + k.slice(10);
      if (localStorage.getItem(n) === null) localStorage.setItem(n, localStorage.getItem(k));
      localStorage.removeItem(k);
    }
} catch {
  /* úložiště nemusí být k dispozici */
}
export class Settings {
  constructor() {
    this.v = {};
    this.subs = [];
    for (const s of SCHEMA) if (s.id) this.v[s.id] = s.def;
    try {
      const o = JSON.parse(localStorage.getItem(KEY) || '{}');
      for (const s of SCHEMA) if (s.id && typeof o[s.id] === typeof s.def) this.v[s.id] = o[s.id];
    } catch {
      /* úložiště nemusí být k dispozici */
    }
  }
  get(id) {
    return this.v[id];
  }
  set(id, val) {
    this.v[id] = val;
    try {
      localStorage.setItem(KEY, JSON.stringify(this.v));
    } catch {
      /* bez uložení */
    }
    for (const f of this.subs) f(id, val);
  }
  on(f) {
    this.subs.push(f);
    f('*');
  }
  reset() {
    for (const s of SCHEMA) if (s.id) this.set(s.id, s.def);
  }
}
export const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem('dinferno.' + k);
      return v === null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('dinferno.' + k, JSON.stringify(v));
      return true;
    } catch {
      return false;
    }
  },
  del(k) {
    try {
      localStorage.removeItem('dinferno.' + k);
    } catch {
      /* nic */
    }
  },
};
