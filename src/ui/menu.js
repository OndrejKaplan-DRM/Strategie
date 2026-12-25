// Nabídky: hlavní, bitva, tažení, kronika, nastavení, pauza, konec.
import { EPIZODY, MISSIONS, UROVNE } from '../game/missions.js';
import { store } from '../core/settings.js';
import { icon } from './icons.js';
import { el } from './hud.js';
import { mmss } from './spolecne.js';
import { MenuBitva } from './menu_bitva.js';
import { MenuTazeni } from './menu_tazeni.js';
import { MenuKronika } from './menu_kronika.js';
import { MenuNastaveni } from './menu_nastaveni.js';
import { MenuHra } from './menu_hra.js';
import { MenuPozice } from './menu_pozice.js';

export class Menu {
  constructor(app) {
    this.app = app;
    this.root = el('div', 'menu f-none');
    this.root.hidden = true;
    app.ui.append(this.root);
    this.root.addEventListener('mouseover', (e) => {
      const b = e.target.closest('button');
      if (b && b !== this.hv) {
        this.hv = b;
        app.audio?.ui('najeti');
      } else if (!b) this.hv = null;
    });
    this.root.addEventListener('click', (e) => {
      if (e.target.closest('button')) app.audio?.unlock();
    });
    window.addEventListener('keydown', (e) => this.key(e));
    this.kro = { f: 'hut', t: 'pribeh' };
  }
  open(name, arg) {
    this.app.audio?.cti?.();
    this.name = name;
    this.app.vit = null;
    this.root.hidden = false;
    this.root.className = 'menu f-none';
    this.root.innerHTML = '';
    this.logo = null;
    const s = el('div', 'scr');
    this.root.append(s);
    this.scr = s;
    this[name](s, arg);
    (s.querySelector('[data-first]') || s.querySelector('button'))?.focus({ preventScroll: true });
  }
  close() {
    this.app.audio?.cti?.();
    this.root.hidden = true;
    this.root.innerHTML = '';
    this.name = '';
    this.app.vit = null;
    this.logo = null;
  }
  get shown() {
    return !this.root.hidden;
  }
  key(e) {
    if (!this.shown || (e.target.tagName === 'INPUT' && e.key !== 'Escape')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (this.name === 'pauza') this.app.resume();
      else if (this.back) this.back();
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const l = [...this.root.querySelectorAll('.nav button:not([disabled]), .mlist button')];
      if (!l.length) return;
      e.preventDefault();
      const i = l.indexOf(document.activeElement);
      l[(i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length].focus();
    }
  }
  head(s, title, back) {
    this.back = back;
    const h = el(
      'div',
      'hd',
      `<button class="back">${icon('zpet')}Zpět</button><h1>${title}</h1><div class="sp"></div>`
    );
    h.firstChild.onclick = () => {
      this.app.audio?.ui('zpet');
      back();
    };
    s.append(h);
    return h;
  }
  nav(items) {
    const n = el('nav', 'nav');
    for (const [t, sub, fn, dotaz] of items) {
      const b = el('button', '', `<span>${t}</span><small>${sub || ''}</small>`);
      b.onclick = () => {
        this.app.audio?.ui('vyber');
        // co nejde vzít zpátky, se napoprvé jen zeptá
        if (dotaz && !b.dataset.jo) {
          b.dataset.jo = 1;
          b.firstChild.textContent = dotaz;
          return;
        }
        fn();
      };
      n.append(b);
    }
    return n;
  }

  // ── hlavní nabídka ──
  hlavni(s) {
    this.back = null;
    const a = this.app,
      sv = a.poz.seznam(),
      done = store.get('tazeni', {}),
      next = MISSIONS.findIndex((m) => !done[m.id]),
      ep = EPIZODY.find((e) => !e.skryta && e.mise.some((m) => !done[m.id])),
      ur = UROVNE.find((m) => !done[m.id]);
    s.append(
      (this.logo = el('h1', 'logo', 'Dinferno')),
      el(
        'p',
        'tagl',
        'Noční strana planety Dinferno zná jen pás světla od zrcadel na obloze. Před šesti sty lety tu přistála jedna loď. Dnes z ní jsou tři národy a každý chce to světlo jinak.'
      )
    );
    if (a.stage) a.stage.r = null;
    const it = [];
    if (sv[0]) it.push(['Pokračovat', `${sv[0].title}, ${mmss(sv[0].t)}`, () => a.poz.nahraj(sv[0])]);
    it.push(
      [
        'Tažení',
        next < 0
          ? ep
            ? `Epizoda ${ep.id}: ${ep.name}`
            : 'Dokončeno'
          : next === 0
            ? 'Příběh tří národů, začni tady'
            : `Další mise: ${MISSIONS[next].name}`,
        () => this.open('tazeni'),
      ],
      ['Zkušební úrovně', ur ? `${UROVNE.indexOf(ur) + 1}. ${ur.name}` : 'Všechny dohrané', () => this.open('urovne')],
      ['Vlastní hra', 'Mapa, soupeři, druh hry a pravidla podle tebe', () => this.open('bitva')],
      ['Kronika', 'Jednotky, stavby a pravidla zblízka', () => this.open('kronika')]
    );
    if (sv.length || a.poz.seznam(true).length)
      it.push(['Nahrát hru', 'Uložené pozice i záznamy', () => this.open('pozice')]);
    it.push(
      ['Nastavení', '', () => this.open('nastaveni', () => this.open('hlavni'))],
      ['O hře', '', () => this.open('ohre')]
    );
    if (window.obal) it.push(['Ukončit hru', '', () => window.obal.konec()]);
    else if (document.fullscreenEnabled)
      it.push([
        document.fullscreenElement ? 'Zmenšit okno' : 'Celá obrazovka',
        '',
        () => {
          a.full();
        },
      ]);
    const n = this.nav(it);
    n.classList.toggle('dlouha', it.length > 8);
    n.firstChild.dataset.first = 1;
    s.append(
      n,
      el(
        'div',
        'foot',
        `Verze ${a.version}${matchMedia('(any-pointer: fine)').matches ? '' : '<br><span class="tch">Dotykem: ťuknutí vybírá a rozkazuje, prst posouvá, dva prsty přibližují. Klávesy nahrazuje lišta tlačítek u okrajů. Nejlíp se ale hraje s myší.</span>'}`
      )
    );
  }
}
Object.assign(Menu.prototype, MenuBitva, MenuTazeni, MenuKronika, MenuNastaveni, MenuHra, MenuPozice);
