// Nabídky: hlavní, bitva, tažení, kronika, nastavení, pauza, konec.
import { models } from '../gfx/view.js';
import { MAPS } from '../data/maps.js';
import { FACTIONS, FACTION_IDS, COLORS } from '../data/factions.js';
import { UNITS, ABILITIES } from '../data/units.js';
import { BUILDINGS, UPGRADES } from '../data/buildings.js';
import { MISSIONS } from '../game/missions.js';
import { VS } from '../data/vs.js';
import { DIFFS } from '../sim/ai.js';
import { buildMap } from '../sim/mapgen.js';
import { SCHEMA, store } from '../core/settings.js';
import { mapPreview } from './minimap.js';
import { Light } from '../sim/light.js';
import { icon } from './icons.js';
import { el } from './hud.js';

export const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const LIGHTS = [
  ['mapa', 'Podle mapy'],
  ['rychle', 'Rychlé střídání'],
  ['svetlo', 'Trvalé světlo'],
  ['tma', 'Trvalá tma'],
];
const LT = {
  mapa: 'Pás světla obejde mapu zhruba za tři a půl minuty.',
  rychle: 'Světlo se střídá dvakrát rychleji, než je zvykem.',
  svetlo: 'Chór má pořád lesk, Příliv se nehojí. Pára se sráží pomalu.',
  tma: 'Příliv je ve svém, Chór závisí na Majácích. Pára se sráží naplno.',
};
export const LIGHT_OPT = { mapa: undefined, rychle: { k: 0.55 }, svetlo: { lock: 1 }, tma: { lock: 0 } };
const seg = (opts, cur, cls = '') =>
  `<div class="seg ${cls}">${opts.map(([v, n, t]) => `<button data-v="${v}" class="${v === cur ? 'on' : ''}"${t ? ` title="${t}"` : ''}>${n}</button>`).join('')}</div>`;
const TAGN = {
  lehky: 'lehký',
  tezky: 'těžký',
  stroj: 'stroj',
  tvor: 'tvor',
  sklo: 'sklo',
  obr: 'kolos',
  vzduch: 'letec',
  stavba: 'stavba',
};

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
    this.kro = { f: 'hut', t: 'nytar' };
  }
  open(name, arg) {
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
    for (const [t, sub, fn, dis] of items) {
      const b = el('button', '', `${t}<small>${sub || ''}</small>`);
      b.disabled = !!dis;
      b.onclick = () => {
        this.app.audio?.ui('vyber');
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
      sv = a.saves(),
      done = store.get('tazeni', {}),
      next = MISSIONS.findIndex((m) => !done[m.id]);
    s.append(
      (this.logo = el('h1', 'logo', 'Světlolom')),
      el(
        'p',
        'tagl',
        'Planeta Morana nemá slunce. Má pás světla od zrcadel na obloze a tři národy, které ho chtějí každý jinak.'
      )
    );
    if (a.stage) a.stage.r = null;
    const it = [];
    if (sv[0]) it.push(['Pokračovat', `${sv[0].title}, ${mmss(sv[0].t)}`, () => a.load(sv[0])]);
    it.push(
      [
        'Tažení',
        next < 0 ? 'Dokončeno' : next === 0 ? 'Příběh tří národů, začni tady' : `Další mise: ${MISSIONS[next].name}`,
        () => this.open('tazeni'),
      ],
      ['Bitva', 'Volná partie proti soupeřům', () => this.open('bitva')],
      ['Kronika', 'Jednotky, stavby a pravidla zblízka', () => this.open('kronika')]
    );
    if (sv.length) it.push(['Uložené hry', 'Pokračování i záznamy', () => this.open('ulozene')]);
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
    n.firstChild.dataset.first = 1;
    s.append(
      n,
      el(
        'div',
        'foot',
        `Verze ${a.version}${matchMedia('(any-pointer: fine)').matches ? '' : '<br><span class="tch">Nejlíp se hraje s myší a klávesnicí. Dotykem: ťuknutí vybírá a rozkazuje, prst posouvá, podržení vybírá skupinu.</span>'}`
      )
    );
  }

  // ── volná bitva ──
  bitva(s) {
    this.root.classList.add('full');
    const a = this.app,
      c = (this.cfg ||= {
        map: 'hraz',
        f: 'hut',
        color: 0,
        light: 'mapa',
        ai: [
          { on: 1, f: 'nahodny', d: 1 },
          { on: 0, f: 'nahodny', d: 1 },
          { on: 0, f: 'nahodny', d: 1 },
        ],
        ...store.get('bitva', {}),
      });
    if (!MAPS[c.map]) c.map = 'hraz';
    this.head(s, 'Bitva', () => this.open('hlavni'));
    const g = el('div', 'skir');
    s.append(g);
    const L = el('div', 'scroll'),
      R = el('div', 'scroll');
    g.append(L, R);
    const maps = el('div', 'maps'),
      mt = el('p', 'mapt');
    L.append(maps, mt);
    const cards = {};
    for (const id in MAPS) {
      const m = MAPS[id],
        b = el(
          'button',
          'map',
          `<canvas></canvas><b>${m.name}</b><span>${m.players === 2 ? '2 hráči' : m.players + ' hráči'}, ${m.size} mapa</span>`
        );
      b.onclick = () => {
        c.map = id;
        a.audio?.ui('klik');
        draw();
      };
      maps.append(b);
      cards[id] = b;
    }
    const todo = Object.keys(MAPS);
    const step = () => {
      if (this.name !== 'bitva' || !todo.length) return;
      const id = todo.shift(),
        cv = cards[id].querySelector('canvas');
      a.maps ||= {};
      a.maps[id] ||= buildMap(structuredClone(MAPS[id]));
      mapPreview(a.maps[id], cv);
      setTimeout(step, 16);
    };
    setTimeout(step, 30);
    const FO = [...FACTION_IDS.map((f) => [f, FACTIONS[f].name]), ['nahodny', 'Náhoda']];
    const draw = () => {
      store.set('bitva', c);
      for (const id in cards) cards[id].classList.toggle('on', id === c.map);
      const M = MAPS[c.map];
      mt.textContent = M.text;
      R.innerHTML = '';
      const rows = el('div', 'rows');
      R.append(rows);
      const free = COLORS.map((_, i) => i).filter((i) => i !== c.color);
      if (!c.ai.slice(0, M.players - 1).some((q) => q.on === 1)) c.ai[0].on = 1;
      const me = el(
        'div',
        'row',
        `<div class="em">${icon(c.f === 'nahodny' ? 'kostka' : c.f)}</div><b>Ty</b><div class="ss"><span class="sws">Barva<button class="sw" title="Barva: ${COLORS[c.color].name}" aria-label="Změnit barvu"></button></span>${seg(FO, c.f)}</div>`
      );
      me.style.setProperty('--col', COLORS[c.color].hex);
      me.querySelector('.seg').onclick = (e) => {
        const v = e.target.dataset.v;
        if (v) {
          c.f = v;
          a.audio?.ui('klik');
          draw();
        }
      };
      me.querySelector('.sw').onclick = () => {
        c.color = (c.color + 1) % COLORS.length;
        a.audio?.ui('klik');
        draw();
      };
      rows.append(me);
      for (let i = 0; i < M.players - 1; i++) {
        const q = c.ai[i],
          r = el('div', 'row' + (q.on ? '' : ' off'));
        r.style.setProperty('--col', COLORS[free[i]].hex);
        r.innerHTML = `<div class="em">${icon(q.f === 'nahodny' ? 'kostka' : q.f)}</div><div>${
          M.players > 2
            ? seg(
                [
                  [1, 'Soupeř'],
                  [2, 'Spojenec'],
                  [0, 'Nikdo'],
                ],
                q.on,
                'k'
              )
            : '<b>Soupeř</b>'
        }</div><div class="ss">${seg(FO, q.f, 'f')}${seg(
          DIFFS.map((d, j) => [j, d.name]),
          q.d,
          'd'
        )}</div>`;
        r.querySelector('.k')?.addEventListener('click', (e) => {
          if (e.target.dataset.v) {
            q.on = +e.target.dataset.v;
            a.audio?.ui('klik');
            draw();
          }
        });
        r.querySelector('.f').onclick = (e) => {
          if (e.target.dataset.v) {
            q.f = e.target.dataset.v;
            a.audio?.ui('klik');
            draw();
          }
        };
        r.querySelector('.d').onclick = (e) => {
          if (e.target.dataset.v) {
            q.d = +e.target.dataset.v;
            a.audio?.ui('klik');
            draw();
          }
        };
        rows.append(r);
      }
      const dm = Math.max(
        ...c.ai
          .slice(0, M.players - 1)
          .filter((q) => q.on === 1)
          .map((q) => q.d)
      );
      R.append(el('p', 'dd', DIFFS[dm].text));
      const o = el('div', 'opt', `<span>Světlo</span>${seg(LIGHTS, c.light)}`);
      o.querySelector('.seg').onclick = (e) => {
        if (e.target.dataset.v) {
          c.light = e.target.dataset.v;
          a.audio?.ui('klik');
          draw();
        }
      };
      R.append(o, el('p', 'dd', LT[c.light]));
      if (c.f !== 'nahodny') {
        const F = FACTIONS[c.f],
          d = el(
            'div',
            `facd pan f-${c.f}`,
            `<h2>${F.name}</h2><p>${F.lead}</p><div class="t">${F.traits.map((t) => `<div><b>${t[0]}</b>${t[1]}</div>`).join('')}</div>`
          );
        R.append(d);
      } else R.append(el('div', 'facd pan', '<h2>Náhoda</h2><p>Národ se vylosuje při startu.</p>'));
      const bt = el('div', 'btns'),
        go = el('button', 'go', 'Do boje'),
        wa = el('button', 'go alt', 'Jen se dívat');
      go.onclick = () => {
        a.audio?.ui('vyber');
        a.startSkirmish(c);
      };
      wa.onclick = () => {
        a.audio?.ui('vyber');
        a.startSkirmish(c, true);
      };
      wa.title = 'Za tebe bude hrát soupeř a ty jen sleduješ celou mapu.';
      go.dataset.first = 1;
      bt.append(go, wa);
      R.append(bt);
    };
    draw();
  }

  // ── tažení ──
  tazeni(s, sel) {
    this.root.classList.add('full');
    const done = store.get('tazeni', {}),
      a = this.app;
    this.head(s, 'Tažení', () => this.open('hlavni'));
    const g = el('div', 'miss');
    s.append(g);
    const l = el('div', 'mlist scroll'),
      B = el('div', 'brief pan');
    g.append(l, B);
    const open = (i) => i === 0 || done[MISSIONS[i - 1].id] || done[MISSIONS[i].id] || a.dev;
    let cur =
      sel ??
      Math.max(
        0,
        MISSIONS.findIndex((m) => !done[m.id])
      );
    let diff = store.get('tazeniObt', 1);
    const draw = () => {
      l.innerHTML = '';
      MISSIONS.forEach((m, i) => {
        const b = el(
          'button',
          `mi f-${m.f}${i === cur ? ' on' : ''}${open(i) ? '' : ' lock'}`,
          `<div class="em">${icon(m.f)}</div><div><b>${i + 1}. ${m.name}</b><span>${m.sub}</span></div><div class="st">${done[m.id] ? icon('fajfka') : open(i) ? '' : icon('zamek')}</div>`
        );
        b.onclick = () => {
          cur = i;
          a.audio?.ui('klik');
          draw();
        };
        l.append(b);
      });
      const m = MISSIONS[cur];
      B.className = `brief pan f-${m.f}`;
      B.innerHTML = `<h2>${m.name}</h2><div class="scroll" style="flex:1;min-height:0">${m.brief.map((t) => `<p>${t}</p>`).join('')}<div class="mrow"><canvas class="mprev"></canvas><div><h2 style="font-size:1.2em">Úkoly</h2><ul>${m.goals.map((t) => `<li>${t}</li>`).join('')}</ul></div></div></div><div class="opt"><span>Obtížnost</span>${seg(
        [
          [0, 'Lehká'],
          [1, 'Střední'],
          [2, 'Těžká'],
        ],
        diff
      )}</div>`;
      {
        const mp = (this.mm ||= {}),
          q = (mp[m.id] ||= buildMap(structuredClone(m.map)));
        mapPreview(
          q,
          B.querySelector('.mprev'),
          520,
          new Light(q, { ...m.light, lock: m.light.lock ?? null }),
          m.marks
        );
      }
      B.querySelector('.seg').onclick = (e) => {
        if (e.target.dataset.v) {
          diff = +e.target.dataset.v;
          store.set('tazeniObt', diff);
          a.audio?.ui('klik');
          draw();
        }
      };
      const bt = el('div', 'btns'),
        go = el('button', 'go', open(cur) ? 'Začít misi' : 'Zamčeno');
      go.disabled = !open(cur);
      go.onclick = () => {
        a.audio?.ui('vyber');
        a.startMission(m.id, diff);
      };
      go.dataset.first = 1;
      bt.append(go);
      if (!open(cur)) bt.append(el('p', 'dd', 'Nejdřív dokonči předchozí misi.'));
      B.append(bt);
    };
    draw();
  }

  // ── kronika ──
  kronika(s) {
    this.root.classList.add('vit');
    const a = this.app,
      K = this.kro;
    this.head(s, 'Kronika', () => this.open('hlavni'));
    const g = el('div', 'chron');
    s.append(g);
    const L = el('div', 'scroll');
    g.append(L);
    const draw = () => {
      const F = FACTIONS[K.f];
      this.root.className = `menu vit f-${K.f}`;
      L.innerHTML = '';
      const tb = el(
        'div',
        'tabs',
        FACTION_IDS.map(
          (f) =>
            `<button class="tab f-${f}${f === K.f && !K.rules ? ' on' : ''}" data-f="${f}">${icon(f)}${FACTIONS[f].name}</button>`
        ).join('') +
          `<button class="tab${K.rules ? ' on' : ''}" data-r="1" style="--ac:#ffd27a">${icon('slunce')}Pravidla</button>`
      );
      tb.onclick = (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        a.audio?.ui('klik');
        if (b.dataset.r) K.rules = true;
        else {
          K.rules = false;
          K.f = b.dataset.f;
          K.t = FACTIONS[K.f].lead_unit || { hut: 'nytar', priliv: 'hejno', chor: 'tenor' }[K.f];
        }
        draw();
      };
      L.append(tb);
      const us = Object.values(UNITS).filter((u) => u.f === K.f),
        bs = Object.values(BUILDINGS).filter((u) => u.f === K.f),
        M = models(),
        need = K.rules ? ['majak'] : [...us, ...bs].map((u) => u.id);
      if (need.some((k) => !M.has(k))) {
        a.vit = null;
        L.append(el('p', 'cd2 pan', 'Vytahuji modely ze skladu…'));
        M.load(need).then(() => {
          if (this.name === 'kronika') draw();
        });
        return;
      }
      if (K.rules) {
        a.vit = { type: 'majak', color: 2, zoom: 1.9 };
        L.append(el('div', 'cd2 pan', RULES));
        return;
      }
      const col = { hut: 0, priliv: 1, chor: 4 }[K.f],
        ic = a.iconsFor(col);
      const gr = (l) => {
        const e = el(
          'div',
          'cgr',
          l
            .map(
              (u) =>
                `<button class="ci${u.id === K.t ? ' on' : ''}" data-t="${u.id}" title="${u.name}" aria-label="${u.name}"><img src="${ic[u.id]}" alt=""></button>`
            )
            .join('')
        );
        e.onclick = (q) => {
          const b = q.target.closest('button');
          if (b) {
            K.t = b.dataset.t;
            a.audio?.ui('klik');
            draw();
            if (UNITS[K.t]) a.audio?.unit({ type: K.t, def: UNITS[K.t] }, 'vyber', null);
          }
        };
        return e;
      };
      L.append(gr(us), gr(bs));
      const u = UNITS[K.t] || BUILDINGS[K.t];
      a.vit = { type: u.id, color: col, walk: u.kind === 'u' && !u.air, hit: !!u.w };
      L.append(el('div', 'cd2 pan', this.detail(u, F)));
    };
    draw();
  }
  detail(u) {
    const w = u.w,
      st = [
        ['Zdraví', u.hp],
        u.lesk && ['Lesk', u.lesk],
        ['Pancíř', u.armor],
        u.speed && ['Rychlost', String(u.speed).replace('.', ',')],
        w && [
          'Útok',
          w.kind === 'canon'
            ? `${w.dmg}, ${w.dmg + w.step}, ${w.dmg + 2 * w.step}`
            : w.kind === 'ramp'
              ? `${w.dmg} až ${w.max}`
              : `${w.dmg}${w.targets ? ' × ' + w.targets : ''}`,
        ],
        w && ['Dostřel', w.range < 1 ? 'zblízka' : String(w.range).replace('.', ',')],
        w && ['Rána každých', String(w.cd).replace('.', ',') + ' s'],
        w && ['Na letce', w.air ? 'ano' : 'ne'],
        ['Cena', `${u.cost[0]}${u.cost[1] ? ' + ' + u.cost[1] + ' vody' : ''}`],
        ['Čas', u.time + ' s'],
        u.sup && [u.kind === 'u' ? 'Zázemí' : 'Dává zázemí', u.sup],
      ].filter(Boolean);
    const v = VS[u.id];
    return `<h3>${u.name}</h3><div class="rl">${u.role || (u.hq ? 'Hlavní stavba' : u.tower ? 'Obranná věž' : u.lab ? 'Výzkum' : u.train ? 'Výrobna' : u.well ? 'Sběr vody' : 'Zázemí')} <span style="color:var(--dim);font-weight:500">${(
      u.tags || []
    )
      .filter((t) => t !== 'stavba')
      .map((t) => TAGN[t])
      .join(
        ', '
      )}</span></div><p>${u.desc}</p><div class="cst">${st.map(([k, q]) => `<i>${k}</i><b>${q}</b>`).join('')}</div>${(u.abil || []).map((x) => `<p style="margin-top:.6em"><b style="color:var(--ac)">${ABILITIES[x].name}.</b> ${ABILITIES[x].desc}</p>`).join('')}${v ? `<div class="vs">${v.g.length ? `<div><b>Silný proti:</b> ${v.g.map((t) => UNITS[t].name).join(', ')}</div>` : ''}${v.b.length ? `<div><b class="n">Pozor na:</b> ${v.b.map((t) => UNITS[t].name).join(', ')}</div>` : ''}</div>` : ''}${u.lab ? `<p style="margin-top:.6em">${u.lab.map((x) => `<b style="color:var(--ac)">${UPGRADES[x].name[u.f]}.</b> ${UPGRADES[x].desc}`).join('<br>')}</p>` : ''}`;
  }

  // ── nastavení ──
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
  }
  ulozene(s) {
    this.root.classList.add('full');
    const a = this.app;
    this.head(s, 'Uložené hry', () => this.open('hlavni'));
    const l = el('div', 'mlist scroll');
    l.style.maxWidth = '60em';
    s.append(l);
    const sv = a.saves();
    if (!sv.length) l.append(el('p', '', 'Zatím tu nic není.'));
    for (const q of sv) {
      const r = el(
          'div',
          `mi f-${q.f}`,
          `<div class="em">${icon(q.f)}</div><div><b>${q.title}</b><span>${q.over ? 'Záznam dohrané partie' : 'Rozehraná'}, ${mmss(q.t)}, ${q.when}</span></div><div class="btns" style="margin:0"></div>`
        ),
        b = r.lastChild;
      if (!q.over) {
        const x = el('button', 'back', 'Pokračovat');
        x.onclick = () => a.load(q);
        b.append(x);
      }
      const y = el('button', 'back', `${icon('hrat')}Záznam`);
      y.title = 'Přehraje celou partii s odkrytou mapou.';
      y.onclick = () => a.load(q, true);
      const z = el('button', 'back', 'Smazat');
      z.onclick = () => {
        a.drop(q.id);
        this.open('ulozene');
      };
      b.append(y, z);
      l.append(r);
    }
    l.append(
      el(
        'p',
        'dd',
        'Hra si pamatuje tvoje rozkazy a při načtení partii znovu rychle odehraje. U dlouhých bitev to chvíli trvá.'
      )
    );
  }
  ohre(s) {
    this.root.classList.add('full');
    this.head(s, 'O hře', () => this.open('hlavni'));
    const lay = this.app.set.get('klavesy'),
      k = (q) => (lay === 'qwertz' ? q.replace('Y', '#').replace('Z', 'Y').replace('#', 'Z') : q);
    s.append(
      el(
        'div',
        'about scroll',
        `<p>Světlolom je původní strategie v reálném čase. Svět, národy, jednotky, hudba, hlasy i mapy vznikly jen pro ni.</p><p class="dd">Verze ${this.app.version}, sestavení ${this.app.build}</p><h2>Ovládání</h2><div class="keys">${KEYS.map(([a, b]) => `<kbd>${k(a)}</kbd><span>${b}</span>`).join('')}</div>${CREDITS}`
      )
    );
  }

  // ── ve hře ──
  pauza(s) {
    const a = this.app,
      S = a.session;
    this.root.className = `menu over f-${S.p.faction}`;
    this.back = () => a.resume();
    const m = el('div', 'mid', '<h1>Pauza</h1>');
    s.append(m);
    const it = [
      ['Pokračovat', '', () => a.resume()],
      ['Nastavení', '', () => this.open('nastaveni', () => this.open('pauza'))],
    ];
    if (window.obal) it.push(['Ukončit hru', '', () => window.obal.konec()]);
    else if (document.fullscreenEnabled)
      it.push([
        document.fullscreenElement ? 'Zmenšit okno' : 'Celá obrazovka',
        '',
        () => {
          a.full();
          a.resume();
        },
      ]);
    if (!S.watch)
      it.push([
        'Uložit hru',
        '',
        () => {
          const ok = a.save();
          a.resume();
          S.hud.msg(ok ? 'Hra je uložená.' : 'Uložit se nepovedlo, prohlížeč to nedovolil.', ok ? 'ok' : 'bad');
        },
      ]);
    it.push(
      ['Začít znovu', '', () => a.restart()],
      [S.watch ? 'Zpět do nabídky' : 'Odejít do nabídky', S.watch ? '' : 'Partie se uloží', () => a.leave()]
    );
    if (!S.watch)
      it.push([
        'Vzdát se',
        '',
        () => {
          a.resume();
          S.end(false, 'Vzdal ses.');
        },
      ]);
    m.append(this.nav(it));
    m.querySelector('button').dataset.first = 1;
    if (S.mission) {
      m.append(el('div', 'dd', S.mission.def.goals.map((t) => '• ' + t).join('<br>')));
    }
  }
  konec(s, o) {
    const a = this.app,
      S = o.S,
      W = S.W;
    this.root.className = `menu over f-${S.p.faction}`;
    this.back = () => a.toMenu();
    const m = el(
      'div',
      'mid',
      `<h1>${o.watch ? 'Konec záznamu' : o.win ? 'Vítězství' : 'Porážka'}</h1><p style="margin:-.2em 0 .8em;color:var(--dim)">${o.text ? o.text + ' ' : ''}${S.title}, ${mmss(W.t)}</p>`
    );
    s.append(m);
    const r = el('div', 'res2'),
      cv = document.createElement('canvas'),
      tb = el('table', 'sc');
    r.append(cv);
    m.append(r);
    tb.innerHTML =
      `<tr><th>Hráč</th><th>Vyrobeno</th><th>Ztraceno</th><th>Zničeno</th><th>Zbořeno</th><th>Ruda</th><th>Voda</th></tr>` +
      W.players
        .map(
          (p) =>
            `<tr><td style="color:${COLORS[p.color].hex}">${p.name}</td><td>${p.stat.made}</td><td>${p.stat.lost}</td><td>${p.stat.killed}</td><td>${p.stat.razed}</td><td>${Math.round(p.stat.J)}</td><td>${Math.round(p.stat.R)}</td></tr>`
        )
        .join('');
    m.append(tb);
    requestAnimationFrame(() => graph(cv, W));
    const b = el('div', 'btns');
    const add = (t, f, c = 'go alt') => {
      const q = el('button', c, t);
      q.onclick = () => {
        a.audio?.ui('vyber');
        f();
      };
      b.append(q);
      return q;
    };
    if (S.mission && o.win) {
      const i = MISSIONS.findIndex((q) => q.id === S.mission.def.id);
      if (MISSIONS[i + 1])
        add(
          'Další mise',
          () => {
            a.toMenu('tazeni', i + 1);
          },
          'go'
        ).dataset.first = 1;
      else add('Konec tažení', () => a.toMenu('zaver'), 'go').dataset.first = 1;
    } else add('Hrát znovu', () => a.restart(), 'go').dataset.first = 1;
    if (o.id)
      add('Přehrát záznam', () =>
        a.load(
          a.saves().find((q) => q.id === o.id),
          true
        )
      );
    add('Do nabídky', () => a.toMenu());
    m.append(b);
  }
  zaver(s) {
    this.back = () => this.open('hlavni');
    s.append(
      el('h1', 'logo lit', 'Světlolom'),
      el(
        'div',
        'about',
        ENDING.map(
          (t, i) => `<p style="font-size:1.24em;max-width:27em;animation-delay:${0.5 + i * 1.6}s" class="rise">${t}</p>`
        ).join('')
      )
    );
    const b = el('div', 'btns'),
      g = el('button', 'go', 'Do nabídky');
    g.onclick = () => this.open('hlavni');
    b.append(g);
    s.append(b);
  }
}
/** Vývoj síly vojska v čase. */
function graph(cv, W) {
  const d = Math.min(2, devicePixelRatio || 1),
    w = (cv.width = cv.clientWidth * d),
    h = (cv.height = cv.clientHeight * d),
    c = cv.getContext('2d'),
    P = W.players,
    T = Math.max(1, ...P.flatMap((p) => p.stat.hist.map((q) => q.t))),
    M = Math.max(200, ...P.flatMap((p) => p.stat.hist.map((q) => q.a))) * 1.08,
    L = 46 * d,
    B = 22 * d,
    X = (t) => L + (t / T) * (w - L - 10 * d),
    Y = (v) => h - B - (v / M) * (h - B - 26 * d);
  c.font = `700 ${11 * d}px sans-serif`;
  c.fillStyle = '#a79f90';
  c.strokeStyle = '#ffffff18';
  c.lineWidth = d;
  const st = 10 ** Math.floor(Math.log10(M / 2)),
    step = M / st > 6 ? st * 2 : st;
  for (let v = 0; v < M; v += step) {
    c.beginPath();
    c.moveTo(L, Y(v));
    c.lineTo(w - 8 * d, Y(v));
    c.stroke();
    c.textAlign = 'right';
    c.fillText(v, L - 6 * d, Y(v) + 4 * d);
  }
  c.textAlign = 'center';
  const ms = Math.max(1, Math.ceil(T / 60 / 7));
  for (let q = 0; q * 60 <= T; q += ms) c.fillText(q + ' min', Math.max(L + 10 * d, X(q * 60)), h - 6 * d);
  c.textAlign = 'left';
  c.fillStyle = '#d9cfbd';
  c.fillText('Hodnota vojska', L, 15 * d);
  // pás světla nad hlavní základnou prvního hráče
  const s = W.map.starts[P[0].start];
  if (s && W.light.lock === null)
    for (let x = L; x < w - 10 * d; x += 2) {
      const t = ((x - L) / (w - L - 10 * d)) * T;
      c.fillStyle = W.light.at(s.x, s.z, t) > 0.5 ? 'rgba(255,190,90,.12)' : 'rgba(80,110,220,.10)';
      c.fillRect(x, 22 * d, 2, h - B - 22 * d);
    }
  for (const p of P) {
    c.strokeStyle = COLORS[p.color].hex;
    c.lineWidth = 2.4 * d;
    c.lineJoin = 'round';
    c.beginPath();
    p.stat.hist.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](X(q.t), Y(q.a)));
    c.stroke();
  }
}
const RULES = `<h3>Jak se tu žije</h3><p>Nad Moranou obíhá věnec zrcadel. Přes krajinu proto putuje pás světla a za ním tma. Nahoře uprostřed vidíš lištu: kde na mapě právě svítí a za jak dlouho se to u tebe změní.</p><p><b style="color:#ffd27a">Rudu</b> lámou dělníci v ložiskách. Na slunci skála praská a odkrývá další, i v těch skoro vytěžených.</p><p><b style="color:#7fe6f5">Voda</b> se sráží z páry v jímce na průduchu. Ve tmě čtyřikrát rychleji než na světle.</p><p><b style="color:#ffb27a">Zázemí</b> určuje, kolik vojska uživíš.</p><p><b>Huť</b> světlo neřeší. <b>Příliv</b> se ve tmě hojí a zrychluje. <b>Chór</b> má na světle ochranný lesk a ve tmě mu ho obnoví jen Maják.</p><p>Kdy zaútočit, je proto stejně důležité jako čím. Proti Chóru choď v noci, proti Přílivu ve dne.</p>`;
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
  ['F8', 'ukazatel výkonu'],
  ['Mezerník', 'poslední událost'],
  ['P', 'zastavit čas, rozkazy platí dál'],
  ['Esc', 'zrušit nebo nabídka'],
  ['Kolečko', 'přiblížení'],
  ['Šipky, okraj', 'posun, taky prostřední tlačítko'],
];
const CREDITS = `<h2>Z čeho je postavená</h2><p>Kreslí ji three.js (MIT). Stroje, tvorové i krajina jsou vymodelované pro tuhle hru, jejich povrchy jsou zapečené ze skenů skutečného kovu, kamene a hlíny ze sbírek Poly Haven a ambientCG (CC0). Písmo Grenze Gotisch a Alegreya Sans (SIL OFL). Hudba je složená pro tuhle hru a hrají ji nahrané nástroje z volné sbírky VSCO 2 Community Edition (CC0), ze stejné sbírky je i část úderů a tónů v boji. Ostatní zvuky jsou vypočítané. Hlasy jsou syntetické, česká řeč je z modelu Piper (nahrávky CC0).</p>`;
const ENDING = [
  'Brzda leží v kráteru na kusy a zrcadla se zase točí. Světlo přešlo Kotel, Děvín i Žebra a nikde se nezastavilo.',
  'Rez zůstal sedět u své šachty. Škvárová mu nechala kladivo. Práce je dost a on pořád umí vést tavbu líp než kdokoli jiný.',
  'Huť dál topí, protože topit umí. Příliv čeká na tmu, protože tma pokaždé přijde. A Chór dál ladí, protože svět nikdy nezní úplně čistě.',
  'Světlo nepatří nikomu z nich. Jen kolem všech chodí.',
];
