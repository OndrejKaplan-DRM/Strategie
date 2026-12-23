// Palcová lišta pro telefon a tablet: tlačítka místo kláves a pravého tlačítka myši, skupiny, potvrzení stavby.
import { icon } from './icons.js';
import { store } from '../core/settings.js';

const DRZENI = 480; // delší stisk než tolik ms uloží skupinu

/** Pravý sloupec pod palcem, levý pod druhou rukou: [klíč, ikona, popisek]. */
const VPRAVO = [
    ['ramecek', 'ramecek', 'Rámeček'],
    ['vojsko', 'vojsko', 'Vojsko'],
    ['postup', 'utok', 'Útočit'],
    ['delnik', 'necinny', 'Dělník'],
    ['domu', 'domu', 'Základna'],
  ],
  VLEVO = [
    ['udalost', 'udalost', 'Kde se bojuje'],
    ['technika', 'technika', 'Dosahy'],
    ['zrus', 'zrusit', 'Zrušit výběr'],
  ];

export class Lista {
  constructor(hud) {
    this.hud = hud;
    this.S = hud.S;
    const tl = ([k, ic, t]) => `<button class="lb" data-l="${k}">${icon(ic)}<span>${t}</span><b></b></button>`,
      r = hud.root;
    r.insertAdjacentHTML(
      'beforeend',
      `<div class="lista vpravo">${VPRAVO.map(tl).join('')}</div><div class="lista vlevo">${VLEVO.map(tl).join('')}</div><div class="skup">${[1, 2, 3, 4].map((k) => `<button class="sk" data-k="${k}"><b>${k}</b><img alt=""><span></span></button>`).join('')}</div><div class="potvrd" hidden><button class="ano">${icon('fajfka')}Postavit</button><button class="ne">${icon('zrusit')}Zrušit</button></div>`
    );
    this.t = {};
    for (const b of r.querySelectorAll('.lb')) {
      this.t[b.dataset.l] = b;
      b.onclick = () => this.stisk(b.dataset.l);
    }
    // technický pohled jako na klávese: ťuknutí i podržení
    const te = this.t.technika;
    te.onclick = null;
    te.onpointerdown = (e) => {
      e.preventDefault();
      te.setPointerCapture(e.pointerId);
      this.S.technika(true);
    };
    te.onpointerup = te.onpointercancel = () => this.S.technika(false);
    this.sk = [...r.querySelectorAll('.sk')];
    for (const b of this.sk) this.skupina(b, +b.dataset.k);
    this.po = r.querySelector('.potvrd');
    [this.ano, this.ne] = this.po.children;
    this.ano.onclick = () => this.S.input.putBuilding({ shiftKey: false });
    this.ne.onclick = () => this.S.input.cancel();
    this.utocne = store.get('dotykPostup', true);
  }
  get I() {
    return this.S.input;
  }
  stisk(k) {
    const { S, I } = this,
      A = S.app.audio;
    navigator.vibrate?.(8);
    if (k === 'ramecek') {
      I.ramecek = !I.ramecek;
      if (I.ramecek) S.hint('Tažením prstu označ skupinu');
      else S.hint('');
    } else if (k === 'vojsko') I.selectArmy();
    else if (k === 'postup') {
      this.utocne = !this.utocne;
      store.set('dotykPostup', this.utocne);
      S.hud.msg(this.utocne ? 'Vojsko půjde na místo a cestou bude útočit.' : 'Vojsko se jen přesune, cestou neútočí.');
    } else if (k === 'delnik') I.nextIdle();
    else if (k === 'domu') I.nextHq();
    else if (k === 'udalost') {
      S.lastEvent();
      this.nova = false;
    } else if (k === 'zrus') {
      if (!I.cancel()) I.select([]);
    }
    A?.ui('klik');
    this.obnov();
  }
  /** Skupina: ťuknutí vybere (dvakrát ukáže), prázdná se ťuknutím uloží, podržením se přepíše výběrem. */
  skupina(b, k) {
    let tm = 0,
      dlouhe = false;
    const uloz = () => {
      this.I.assign(k);
      navigator.vibrate?.(20);
    };
    b.onpointerdown = () => {
      dlouhe = false;
      tm = setTimeout(() => {
        dlouhe = true;
        uloz();
      }, DRZENI);
    };
    b.onpointerup = b.onpointerleave = () => clearTimeout(tm);
    b.oncontextmenu = (e) => e.preventDefault();
    b.onclick = () => {
      if (dlouhe) return;
      if ((this.I.groups[k] || []).some((i) => this.S.W.get(i))) this.I.recall(k);
      else if (this.S.V.sel.size) uloz();
      else this.S.hud.msg('Nejdřív něco vyber, pak ťukni na číslo. Podržením skupinu přepíšeš.');
    };
  }
  /** Desetkrát za vteřinu z desky: počty, zapnuté režimy, obsah skupin, potvrzení stavby. */
  obnov(necinni = this.nec || 0, vojsko = this.voj || 0) {
    this.nec = necinni;
    this.voj = vojsko;
    const { S, I, t } = this;
    if (!I) return;
    t.ramecek.classList.toggle('on', !!I.ramecek);
    t.postup.classList.toggle('on', this.utocne);
    t.delnik.classList.toggle('sviti', necinni > 0);
    t.delnik.lastChild.textContent = necinni || '';
    t.vojsko.lastChild.textContent = vojsko || '';
    t.udalost.classList.toggle('sviti', !!this.nova);
    t.zrus.hidden = !S.V.sel.size && !I.m && !I.placing;
    const g = I.groups;
    for (const b of this.sk) {
      const l = (g[b.dataset.k] || []).map((i) => S.W.get(i)).filter(Boolean),
        sig = l.length ? `${l[0].type}${l.length}` : '';
      if (b.sig === sig) continue;
      b.sig = sig;
      b.classList.toggle('plna', l.length > 0);
      b.children[1].src = l.length ? S.hud.icons[l[0].type] : 'data:,';
      b.children[2].textContent = l.length || '';
    }
    const p = S.V.place;
    this.hud.root.classList.toggle('umistuje', !!p || !!I.m);
    this.po.hidden = !p && !I.m;
    this.ano.hidden = !p;
    this.ano.classList.toggle('nejde', !!p && !p.ok);
  }
}
