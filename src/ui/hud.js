// Ovládací deska ve hře: suroviny, výběr, příkazy, fronty, hlášení. Stav čte ze světa, píše jen přes command().
import { UNITS, ABILITIES } from '../data/units.js';
import { BUILDINGS, UPGRADES } from '../data/buildings.js';
import { FACTIONS, COLORS } from '../data/factions.js';
import { labItems } from '../sim/commands.js';
import { weaponRange, abilityReady } from '../sim/combat.js';
import { icon } from './icons.js';
import { layout, drawConsole } from './console.js';
import { Minimap, Dial } from './minimap.js';

export const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
};
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const SLOT = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyZ', 'KeyX', 'KeyC', 'KeyV'];
export const keyLabel = (code, lay) => {
  const k = code.replace('Key', '');
  return lay === 'qwertz' && (k === 'Z' || k === 'Y') ? (k === 'Z' ? 'Y' : 'Z') : k;
};
const TAGS = {
  lehky: 'lehký',
  tezky: 'těžký',
  stroj: 'stroj',
  tvor: 'tvor',
  sklo: 'sklo',
  obr: 'kolos',
  vzduch: 'letec',
  stavba: 'stavba',
};
const BON = { lehky: 'lehkým', tezky: 'těžkým', stavba: 'stavbám', vzduch: 'letcům' };
/** Pole podle počtu: 1 pole, 2 pole, 5 polí. */
const num = (v) => (Math.round(v * 10) / 10).toString().replace('.', ',');

export class Hud {
  constructor(S) {
    this.S = S;
    this.W = S.W;
    this.V = S.V;
    this.me = S.me;
    this.p = S.W.players[S.me];
    this.f = this.p.faction;
    this.icons = S.app.icons;
    this.sub = '';
    this.menu = '';
    this.sig = '';
    this.t = 0;
    this.tips = {};
    this.lastMsg = {};
    this.J = -1;
    const r = (this.root = el('div', 'hud f-' + this.f));
    r.innerHTML = `<canvas class="deck"></canvas>
      <div class="top"><div class="obj"></div><div class="dialw"><div class="dialt"><span class="dl"></span></div><canvas class="dial" width="400" height="30"></canvas></div>
        <div class="res"><div class="r" data-tip="ruda">${icon('ruda')}<b class="rj">0</b><i class="ij"></i></div><div class="r" data-tip="voda">${icon('voda')}<b class="rr">0</b><i class="ir"></i></div><div class="r rs" data-tip="zazemi">${icon('zazemi')}<b class="rz">0/0</b></div><div class="r rt"><b class="clock">0:00</b></div><button class="ib bmenu" data-tip="menu">${icon('menu')}</button></div></div>
      <div class="side"><button class="ib idle" data-tip="necinny">${icon('necinny')}<b></b></button><button class="ib army" data-tip="vojsko">${icon('vojsko')}<b></b></button></div>
      <div class="blk bl"></div><div class="blk bc"></div><div class="blk br"></div><canvas class="mini"></canvas><div class="porh"><span class="pn"></span></div><div class="info"></div><div class="card"></div><div class="groups"></div><div class="msgs" aria-live="polite"></div><div class="subt"></div><div class="say"></div><div class="dlg" hidden></div><div class="tip" hidden></div><div class="big" hidden></div>`;
    S.app.ui.append(r);
    const q = (s) => r.querySelector(s);
    Object.assign(this, {
      deck: q('.deck'),
      mini: q('.mini'),
      info: q('.info'),
      card: q('.card'),
      groups: q('.groups'),
      msgs: q('.msgs'),
      tip: q('.tip'),
      subt: q('.subt'),
      porh: q('.porh'),
      pn: q('.pn'),
      rj: q('.rj'),
      rr: q('.rr'),
      rz: q('.rz'),
      rs: q('.rs'),
      ij: q('.ij'),
      ir: q('.ir'),
      clock: q('.clock'),
      dl: q('.dl'),
      idleB: q('.idle'),
      armyB: q('.army'),
      obj: q('.obj'),
      big: q('.big'),
      sayE: q('.say'),
      dlg: q('.dlg'),
    });
    this.dlg.onclick = () => S.mission?.skip();
    this.mm = new Minimap(this.mini, this.W);
    this.dial = new Dial(q('.dial'), this.W);
    q('.bmenu').onclick = () => S.app.pause();
    this.idleB.onclick = () => S.input.nextIdle();
    this.armyB.onclick = () => S.input.selectArmy();
    this.bt = [];
    for (let i = 0; i < 12; i++) {
      const b = el('button', 'cb');
      b.innerHTML = `<span class="im"></span><kbd></kbd><span class="cd"></span><em></em>`;
      b.tabIndex = -1;
      b.onclick = (e) => {
        e.preventDefault();
        this.press(i, e.shiftKey);
        b.blur();
      };
      b.onmouseenter = () => this.showTip(i);
      b.onmouseleave = () => this.hideTip();
      this.card.append(b);
      this.bt.push(b);
    }
    if (S.watch) this.watchBar();
    r.addEventListener('mouseover', (e) => {
      const t = e.target.closest('[data-tip]');
      if (t) this.tipText(t, HINT[t.dataset.tip]);
    });
    r.addEventListener('mouseout', (e) => {
      if (e.target.closest('[data-tip]')) this.hideTip();
    });
    this.bindInfo();
    this.resize();
  }
  resize() {
    const W = innerWidth,
      H = innerHeight,
      L = (this.L = layout(W, H)),
      dpr = Math.min(2, devicePixelRatio || 1);
    drawConsole(this.deck, this.f, L, dpr);
    const put = (e, r, more = {}) =>
      Object.assign(e.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px', ...more });
    this.root.style.setProperty('--s', L.s);
    this.deck.style.top = H - L.height + 'px';
    put(this.root.querySelector('.bl'), { x: 0, y: H - L.hL, w: L.left, h: L.hL });
    put(this.root.querySelector('.bc'), { x: L.left, y: H - L.hC, w: W - L.left - L.right, h: L.hC });
    put(this.root.querySelector('.br'), { x: W - L.right, y: H - L.hR, w: L.right, h: L.hR });
    put(this.mini, L.mapR);
    this.mini.width = this.mini.height = Math.round(L.map * dpr);
    put(this.porh, L.por);
    Object.assign(this.sayE.style, { left: L.por.x + 'px', bottom: L.hC + 8 * L.s + 'px' });
    put(this.info, L.info);
    put(this.card, L.card, {
      gridTemplateColumns: `repeat(4, ${L.btn}px)`,
      gridAutoRows: L.btn + 'px',
      gap: L.gap + 'px',
    });
    Object.assign(this.groups.style, { left: L.left + 26 * L.s + 'px', bottom: L.hC + 18 * L.s + 'px' });
    this.sig = '';
  }
  // ── výběr ──
  get sel() {
    return [...this.V.sel].map((i) => this.W.get(i)).filter(Boolean);
  }
  types() {
    const m = new Map();
    for (const e of this.sel) m.set(e.type, (m.get(e.type) || 0) + 1);
    return [...m.keys()].sort((a, b) => rank(b) - rank(a));
  }
  active() {
    const t = this.types();
    if (!t.includes(this.sub)) this.sub = t[0] || '';
    return this.sub;
  }
  /** Lišta diváka: rychlost a sledovaný hráč. */
  watchBar() {
    const S = this.S,
      b = el('div', 'wbar');
    b.innerHTML =
      `<div class="seg">${[0.5, 1, 2, 4, 8].map((v) => `<button data-s="${v}" class="${v === S.wspeed ? 'on' : ''}">${String(v).replace('.', ',')}×</button>`).join('')}</div>` +
      `<div class="seg">${this.W.players
        .filter((p) => !p.neutral)
        .map(
          (p) =>
            `<button data-p="${p.id}" class="${p.id === S.me ? 'on' : ''}"><i style="background:${COLORS[p.color].hex}"></i>${p.name}</button>`
        )
        .join('')}</div>`;
    b.onclick = (e) => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.dataset.s) {
        S.wspeed = +t.dataset.s;
        for (const q of b.querySelectorAll('[data-s]')) q.classList.toggle('on', q === t);
      } else S.follow(+t.dataset.p);
    };
    this.root.querySelector('.obj').replaceWith(b);
    this.obj = el('div');
  }
  cycle(d = 1) {
    const t = this.types();
    if (t.length < 2) return;
    this.sub = t[(t.indexOf(this.active()) + d + t.length) % t.length];
    this.menu = '';
    this.sig = '';
  }
  changed() {
    this.menu = '';
    this.sig = '';
    this.hideTip();
    this.refresh();
  }

  // ── příkazová karta ──
  /** Vrátí 12 políček: {ic, k, name, desc, cost, run, dis, why, on, cd, n} */
  slots() {
    const out = new Array(12).fill(null),
      S = this.S,
      W = this.W,
      p = this.p,
      t = this.active(),
      sel = this.sel;
    if (!t) return this.menu === 'build' ? this.buildMenu(out) : out;
    const e = sel.find((q) => q.type === t);
    if (!e || e.owner !== this.me) return out;
    const d = e.def,
      cmd = (c) => S.cmd(c),
      ids = sel.filter((q) => q.type === t).map((q) => q.id);
    if (this.menu === 'build') return this.buildMenu(out);
    if (e.kind === 'b') {
      if (!e.ready) {
        out[9] = {
          ic: 'zrusit',
          name: 'Zrušit stavbu',
          desc: 'Vrátí tři čtvrtiny ceny.',
          run: () => cmd({ t: 'cancel' }),
        };
        return out;
      }
      (d.train || []).forEach((u, i) => {
        const q = UNITS[u],
          m = W.missing(p, q);
        out[i] = {
          im: this.icons[u],
          name: q.name,
          role: q.role,
          desc: q.desc,
          cost: q.cost,
          time: q.time,
          sup: q.sup,
          need: m,
          unit: q,
          run: (sh) => {
            for (let k = 0; k < (sh ? 5 : 1); k++) if (!S.cmdIds(ids, { t: 'train', type: u })) break;
          },
        };
      });
      if (d.train) {
        out[8] = {
          ic: 'shromazdit',
          name: 'Místo srazu',
          desc: 'Nové jednotky půjdou sem. Stačí i pravé tlačítko myši.',
          run: () => S.input.mode({ t: 'rally' }),
        };
      }
      if (d.lab)
        labItems(W, p, d).forEach((id, i) => {
          const q = UPGRADES[id],
            have = p.tech.has(id),
            m = W.missing(p, q) || (q.req && !p.done[q.req] ? BUILDINGS[q.req].name : '');
          out[i] = have
            ? { ic: id, name: q.name[p.faction], desc: q.desc + ' Hotovo.', dis: true, done: true }
            : {
                ic: id,
                name: q.name[p.faction],
                desc: q.desc,
                cost: q.cost,
                time: q.time,
                need: m,
                busy: p.res?.has(id),
                run: () => S.cmdIds(ids, { t: 'research', id }),
              };
        });
      if (p.faction === 'priliv' && d.reef && !d.lab)
        out[7] = {
          ic: 'stavet',
          name: 'Nechat růst',
          desc: 'Vybere stavbu, která vyroste poblíž kolonie.',
          run: () => {
            this.menu = 'build';
            this.sig = '';
          },
        };
      if (e.queue.length)
        out[9] = {
          ic: 'zrusit',
          name: 'Zrušit poslední',
          desc: 'Vyřadí poslední položku z fronty a vrátí peníze.',
          run: () => S.cmdIds([e.id], { t: 'cancel' }),
        };
      return out;
    }
    (d.abil || []).forEach((a, i) => {
      const A = ABILITIES[a],
        us = sel.filter((q) => q.type === t),
        rdy = us.some((u) => abilityReady(W, u, a)),
        left = Math.min(...us.map((u) => Math.max(0, (u.abilCd[a] || 0) - W.t)));
      out[i] = {
        ic: a,
        name: A.name,
        desc: A.desc,
        en: A.cost,
        cdT: A.cd,
        dis: !rdy,
        why: left > 0 ? `Přebíjí se ještě ${Math.ceil(left)} s.` : A.cost ? 'Málo sil.' : '',
        cd: A.cost ? 0 : left / A.cd,
        run: () =>
          A.cast === 'self' ? cmd({ t: 'cast', a, one: true }) : S.input.mode({ t: 'cast', a, cast: A.cast }),
      };
    });
    if (d.worker) {
      out[0] = {
        ic: 'stavet',
        name: 'Stavět',
        desc:
          p.faction === 'priliv'
            ? 'Pagurus umí zasadit jen Acroporu. Ostatní stavby rostou z kolonie samy.'
            : 'Otevře nabídku staveb.',
        run: () => {
          this.menu = 'build';
          this.sig = '';
        },
      };
      if (t === 'kovar')
        out[1] = {
          ic: 'opravit',
          name: 'Opravit',
          desc: 'Opraví stavbu nebo stroj. Nečinní Kováři opravují sami.',
          run: () => S.input.mode({ t: 'repair' }),
        };
      if (sel.some((u) => u.carry))
        out[2] = {
          ic: 'vratit',
          name: 'Odnést rudu',
          desc: 'Donese náklad do nejbližší hlavní stavby.',
          run: () => cmd({ t: 'return' }),
        };
    }
    out[4] = {
      ic: 'utok',
      name: d.w ? 'Útok s postupem' : 'Postup s vojskem',
      desc: 'Jdou na místo a cestou bojují se vším, co potkají. Kliknutí na cíl znamená útok na něj.',
      run: () => S.input.mode({ t: 'amove' }),
    };
    out[5] = {
      ic: 'stop',
      name: 'Zastavit',
      desc: 'Přestanou plnit rozkazy a zůstanou stát.',
      run: () => cmd({ t: 'stop' }),
    };
    out[6] = {
      ic: 'drzet',
      name: 'Držet pozici',
      desc: 'Stojí na místě a střílejí jen na dostřel.',
      run: () => cmd({ t: 'hold' }),
    };
    out[7] = {
      ic: 'hlidka',
      name: 'Hlídka',
      desc: 'Chodí mezi dvěma místy a napadají nepřátele.',
      run: () => S.input.mode({ t: 'patrol' }),
    };
    return out;
  }
  buildMenu(out) {
    const p = this.p,
      W = this.W,
      F = p.F,
      w = this.sel.some((e) => e.def.worker),
      reefOnly = p.faction === 'priliv';
    F.build.forEach((b, i) => {
      if (p.ban?.has(b)) return;
      const d = BUILDINGS[b],
        m = W.missing(p, d);
      if (reefOnly && this.sel.length && !w && d.hq) return;
      if (
        reefOnly &&
        w &&
        !d.hq &&
        this.sel.every((e) => e.def.worker) &&
        !W.builds.some((q) => q.owner === this.me && q.def.reef && q.ready)
      )
        return;
      out[i] = {
        im: this.icons[b],
        name: d.name,
        desc: d.desc,
        cost: d.cost,
        time: d.time,
        need: m,
        bld: d,
        run: () => this.S.input.startPlace(b),
      };
    });
    out[11] = {
      ic: 'zpet',
      name: 'Zpět',
      desc: '',
      run: () => {
        this.menu = '';
        this.sig = '';
      },
    };
    return out;
  }
  press(i, shift) {
    const s = this.cur && this.cur[i];
    if (!s) return false;
    if (s.dis || s.need) {
      this.S.app.audio?.ui('ne');
      if (s.need) this.msg('Nejdřív: ' + s.need + '.', 'warn');
      else if (s.why) this.msg(s.why, 'warn');
      return true;
    }
    this.S.app.audio?.ui('klik');
    const b = this.bt[i];
    b.classList.remove('hit');
    void b.offsetWidth;
    b.classList.add('hit');
    s.run(shift);
    this.sig = '';
    this.refresh();
    return true;
  }
  key(code, shift) {
    const i = SLOT.indexOf(code);
    return i >= 0 && this.press(i, shift);
  }

  refresh() {
    const { W, p, S } = this,
      lay = S.app.set.get('klavesy');
    const cur = (this.cur = this.slots());
    cur.forEach((s, i) => {
      const b = this.bt[i],
        poor = s && s.cost && (p.J < s.cost[0] || p.R < s.cost[1]),
        sig = s ? `${s.im ? s.name : s.ic}|${!!s.dis}|${!!s.need}|${poor}|${s.busy}|${s.done}` : '';
      if (b.sig !== sig) {
        b.sig = sig;
        b.className =
          'cb' +
          (s ? '' : ' no') +
          (s?.im ? ' pic' : '') +
          (s?.dis || s?.need ? ' dis' : '') +
          (poor ? ' poor' : '') +
          (s?.busy ? ' busy' : '') +
          (s?.done ? ' done' : '');
        b.firstChild.innerHTML = s ? (s.im ? `<img src="${s.im}" alt="">` : icon(s.ic)) : '';
        b.children[1].textContent = s ? keyLabel(SLOT[i], lay) : '';
        b.setAttribute('aria-label', s ? s.name : '');
        b.disabled = !s;
      }
      b.children[2].style.height = s?.cd ? Math.round(s.cd * 100) + '%' : '0';
    });
    if (this.tipI !== undefined && cur[this.tipI]) this.showTip(this.tipI, true);
    this.info_();
    const sel = this.sel,
      one = sel.length === 1 ? sel[0] : null,
      t = this.active(),
      d = UNITS[t] || BUILDINGS[t],
      res = !t && this.V.selRes ? this.W.get(this.V.selRes) : null;
    this.porT = t || (res ? (res.kind === 't' ? 'ruda' : 'pramen') : '');
    this.porC = one ? W.players[one.owner].color : p.color;
    this.pn.textContent = d ? d.name : '';
    this.speaker();
  }
  info_() {
    const { W, info } = this,
      sel = this.sel;
    let h = '';
    if (!sel.length) {
      const r = this.V.selRes && W.get(this.V.selRes);
      if (r)
        h =
          r.kind === 't'
            ? `<div class="nm">Ložisko rudy</div><div class="ds">Zbývá <b>${Math.floor(r.amt)}</b> rudy. Na slunci skála praská a odkrývá další, i když je ložisko skoro vytěžené.</div>`
            : `<div class="nm">Parní průduch</div><div class="ds">Postav na něm ${BUILDINGS[this.p.F.well].name.toLowerCase()}. V chladu tmy sráží páru čtyřikrát rychleji než na světle.</div>`;
      else h = `<div class="hintb">${this.p.F.motto}</div>`;
    } else if (sel.length === 1) {
      const e = sel[0],
        d = e.def,
        p = W.players[e.owner],
        mine = e.owner === this.me;
      const bar = (c, v, m, l) =>
        `<div class="b ${c}"><i style="width:${Math.max(0, Math.min(100, (v / m) * 100))}%"></i><span>${Math.ceil(v)} / ${Math.round(m)}${l ? ' ' + l : ''}</span></div>`;
      h = `<div class="l"><div class="nm">${e.title || d.name}${!e.title && d.kod ? ` <small class="kod">${d.kod}</small>` : ''}${mine ? '' : ` <small style="color:${COLORS[p.color].hex}">${p.name}</small>`}</div>${bar('hp', e.hp, e.hpMax)}${e.leskMax ? bar('ls', e.lesk, e.leskMax, 'štít') : ''}${e.enMax ? bar('en', e.en, e.enMax, 'síla') : ''}`;
      if (e.kind === 'b' && !e.ready)
        h += `<div class="ds">Staví se: <b>${Math.floor(e.prog * 100)} %</b>${d.f === 'hut' && !e.builders ? ' · čeká na Kováře' : ''}</div>`;
      const st = [];
      if (d.w) {
        const w = d.w,
          up = 1 + 0.12 * p.up.dmg,
          n =
            w.kind === 'canon'
              ? `${Math.round(w.dmg * up)}–${Math.round((w.dmg + 2 * w.step) * up)}`
              : w.kind === 'ramp'
                ? `${Math.round(w.dmg * up)}–${Math.round(w.max * up)}`
                : num(w.dmg * up) + (w.targets > 1 ? ` × ${w.targets}` : '');
        st.push(`Útok <b>${n}</b>`);
        for (const k in w.bonus || {}) st.push(`<b>+${Math.round(w.bonus[k] * up)}</b> proti ${BON[k]}`);
        st.push(`Dostřel <b>${w.range < 1 ? 'zblízka' : num(weaponRange(W, e))}</b>`);
        if (!w.air) st.push('jen na zem');
      }
      st.push(`Pancíř <b>${d.armor + (e.kind === 'u' ? p.up.armor : 0)}</b>`);
      h += `<div class="st">${st.map((s) => `<span>${s}</span>`).join('')}</div>`;
      h += '</div>';
      if (e.kind === 'b' && e.ready && mine) {
        if (e.queue.length)
          h += `<div class="qu">${e.queue
            .map((q, i) => {
              const n = q.kind === 'u' ? UNITS[q.type].name : UPGRADES[q.type].name[p.faction];
              return `<button class="q" data-q="${i}" title="Zrušit: ${n}">${q.kind === 'u' ? `<img src="${this.icons[q.type]}" alt="">` : icon(q.type)}${i === 0 ? `<i style="width:${(q.t / q.total) * 100}%"></i>` : ''}</button>`;
            })
            .join(
              ''
            )}<div class="qn">${e.block ? '<b class="warn">Chybí zázemí</b>' : e.queue[0].kind === 'u' ? UNITS[e.queue[0].type].name : UPGRADES[e.queue[0].type].name[p.faction]}${e.block ? '' : ` · ${Math.max(0, Math.ceil(e.queue[0].total - e.queue[0].t))} s`}</div></div>`;
        else if (d.well)
          h += `<div class="ds r2">Voda: <b>+${num((e.flow || 0) * 60)}</b> za minutu<br>${W.light.at(e.x, e.z) > 0.5 ? 'Svítí na ni, sbírá pomalu.' : 'Je tma, sbírá naplno.'}</div>`;
        else h += `<div class="ds r2">${d.desc}</div>`;
      } else if (e.kind === 'u')
        h += `<div class="ds r2">${d.desc}<div class="tg">${d.tags.map((q) => TAGS[q]).join(' · ')}</div></div>`;
    } else {
      const act = this.active();
      h = `<div class="mul">${[...sel]
        .sort((a, b) => rank(b.type) - rank(a.type) || a.id - b.id)
        .slice(0, 40)
        .map((e) => {
          const k = e.hp / e.hpMax;
          return `<button class="m${e.type === act ? ' on' : ''}" data-e="${e.id}" title="${e.def.name}"><img src="${this.icons[e.type]}" alt=""><i style="width:${k * 100}%;background:${k > 0.6 ? '#58d65a' : k > 0.3 ? '#f2b733' : '#f0452c'}"></i></button>`;
        })
        .join('')}</div>`;
    }
    if (h !== this.ih) {
      this.ih = h;
      info.innerHTML = h;
    }
  }
  /** Kliknutí do panelu výběru. */
  bindInfo() {
    this.info.addEventListener('mousedown', (ev) => {
      ev.preventDefault();
      const q = ev.target.closest('[data-q]'),
        m = ev.target.closest('[data-e]');
      if (q) {
        this.S.cmd({ t: 'cancel', i: +q.dataset.q });
        this.sig = '';
      }
      if (m) {
        const id = +m.dataset.e,
          e = this.W.get(id);
        if (!e) return;
        if (ev.shiftKey) this.V.sel.delete(id);
        else if (ev.ctrlKey || ev.detail > 1) {
          const t = e.type;
          this.S.input.select(this.sel.filter((u) => u.type === t).map((u) => u.id));
        } else this.S.input.select([id]);
        this.changed();
      }
    });
  }

  update(dt) {
    this.t += dt;
    const { W, p } = this;
    this.mmT = (this.mmT || 0) + dt;
    if (this.mmT > 0.1) {
      this.mm.draw(this.V, this.mmT);
      this.mmT = 0;
    }
    this.dial.draw(this.V, dt);
    if (this.J < 0) {
      this.J = p.J;
      this.R = p.R;
    }
    const k = Math.min(1, dt * 9);
    this.J += (p.J - this.J) * k;
    this.R += (p.R - this.R) * k;
    if (this.t < 0.12) return;
    this.t = 0;
    const set = (e, v) => {
      if (e.tv !== v) {
        e.tv = v;
        e.textContent = v;
      }
    };
    set(this.rj, String(Math.round(this.J)));
    set(this.rr, String(Math.round(this.R)));
    set(this.rz, `${p.supUsed}/${p.supMax}`);
    this.rs.classList.toggle('bad', p.supUsed >= p.supMax && p.supMax < p.cap);
    set(this.clock, mmss(W.t));
    const inc = this.income();
    set(this.ij, inc[0] ? `+${inc[0]}` : '');
    set(this.ir, inc[1] ? `+${inc[1]}` : '');
    const c = this.V.cam,
      L = W.light,
      l = L.at(c.x, c.z) > 0.5;
    set(
      this.dl,
      L.stop
        ? l
          ? 'Věčný den · zrcadla stojí'
          : 'Věčná noc · zrcadla stojí'
        : L.lock !== null
          ? L.lock > 0.5
            ? 'Trvalé světlo'
            : 'Trvalá tma'
          : l
            ? `Světlo · setmí se za ${mmss(L.untilDark(c.x, c.z))}`
            : `Tma · rozední se za ${mmss(L.untilLight(c.x, c.z))}`
    );
    this.dl.classList.toggle('day', l);
    let idle = 0,
      army = 0;
    for (const u of W.units)
      if (u.owner === this.me && !u.dead) {
        if (u.def.worker) {
          if (u.order.t === 'idle') idle++;
        } else army++;
      }
    set(this.idleB.lastChild, idle || '');
    this.idleB.classList.toggle('on', idle > 0);
    set(this.armyB.lastChild, army || '');
    this.refresh();
    this.groups_();
    if (this.big.dl && W.t > this.big.dl) {
      this.big.hidden = true;
      this.big.dl = 0;
    }
  }
  /** Příjem za minutu z posledních 20 s. */
  income() {
    const p = this.p,
      t = this.W.t,
      h = (this.inc ||= []);
    h.push([t, p.stat.J, p.stat.R]);
    while (h.length > 2 && t - h[0][0] > 20) h.shift();
    const d = t - h[0][0];
    return d < 3 ? [0, 0] : [Math.round(((p.stat.J - h[0][1]) / d) * 60), Math.round(((p.stat.R - h[0][2]) / d) * 60)];
  }
  groups_() {
    const g = this.S.input.groups;
    let h = '';
    for (let i = 1; i <= 10; i++) {
      const k = i % 10,
        l = (g[k] || []).filter((id) => this.W.get(id));
      if (!l.length) continue;
      const t = {};
      for (const id of l) {
        const q = this.W.get(id).type;
        t[q] = (t[q] || 0) + 1;
      }
      const top = Object.keys(t).sort((a, b) => t[b] - t[a])[0];
      h += `<button class="g" data-g="${k}"><b>${k}</b><img src="${this.icons[top]}" alt=""><span>${l.length}</span></button>`;
    }
    if (h !== this.gh) {
      this.gh = h;
      this.groups.innerHTML = h;
      for (const b of this.groups.children) b.onclick = () => this.S.input.recall(+b.dataset.g);
    }
  }

  // ── nápověda u kurzoru ──
  tipText(t, html) {
    if (!html) return;
    const r = t.getBoundingClientRect();
    this.tip.innerHTML = html;
    this.tip.hidden = false;
    const w = this.tip.offsetWidth,
      h = this.tip.offsetHeight;
    this.tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    this.tip.style.top = (r.top > innerHeight / 2 ? r.top - h - 10 : r.bottom + 10) + 'px';
  }
  showTip(i, keep) {
    const s = this.cur[i];
    this.tipI = i;
    if (!s) return this.hideTip();
    const p = this.p,
      lay = this.S.app.set.get('klavesy');
    let h = `<div class="tn">${s.name}<kbd>${keyLabel(SLOT[i], lay)}</kbd></div>`;
    if (s.role) h += `<div class="tr">${s.role}</div>`;
    if (s.cost)
      h += `<div class="tc"><span class="${p.J < s.cost[0] ? 'bad' : ''}">${icon('ruda')}${s.cost[0]}</span>${s.cost[1] ? `<span class="${p.R < s.cost[1] ? 'bad' : ''}">${icon('voda')}${s.cost[1]}</span>` : ''}${s.sup ? `<span class="${p.supUsed + s.sup > p.supMax ? 'bad' : ''}">${icon('zazemi')}${s.sup}</span>` : ''}<span class="tm">${s.time} s</span></div>`;
    if (s.en) h += `<div class="tc"><span class="ens">Síla ${s.en}</span></div>`;
    if (s.cdT > 5) h += `<div class="tc"><span class="tm">Přebíjí se ${s.cdT} s</span></div>`;
    h += `<div class="td">${s.desc}</div>`;
    const u = s.unit;
    if (u)
      h += `<div class="ts">${[`Zdraví ${u.hp}${u.lesk ? ` + štít ${u.lesk}` : ''}`, u.w ? `Útok ${u.w.dmg}${u.w.targets ? ' × ' + u.w.targets : ''}` : '', u.w && !u.w.air ? 'Nestřílí na letce' : u.w ? 'Střílí i na letce' : ''].filter(Boolean).join(' · ')}</div>`;
    if (s.need) h += `<div class="tw">Nejdřív: ${s.need}</div>`;
    else if (s.dis && s.why) h += `<div class="tw">${s.why}</div>`;
    if (keep && h === this.th) return;
    this.th = h;
    this.tipText(this.bt[i], h);
  }
  hideTip() {
    this.tip.hidden = true;
    this.tipI = undefined;
    this.th = '';
  }
  // ── hlášení ──
  msg(text, kind = '', sec = 3.6) {
    const n = performance.now();
    if (this.lastMsg[text] && n - this.lastMsg[text] < 2500) return;
    this.lastMsg[text] = n;
    const m = el('div', 'msg ' + kind);
    m.textContent = text;
    this.msgs.append(m);
    while (this.msgs.children.length > 4) this.msgs.firstChild.remove();
    setTimeout(() => m.classList.add('out'), sec * 1000);
    setTimeout(() => m.remove(), sec * 1000 + 600);
  }
  subtitle(who, text, col) {
    if (!this.S.app.set.get('titulky')) return;
    this.subt.innerHTML = '';
    const b = el('b');
    b.textContent = who;
    if (col) b.style.color = col;
    const s = el('span');
    s.textContent = text;
    this.subt.append(b, s);
    this.subt.classList.add('on');
    clearTimeout(this.stT);
    this.stT = setTimeout(() => this.subt.classList.remove('on'), 1400 + text.length * 55);
  }
  banner(title, text, sec = 4) {
    this.big.innerHTML = '';
    const a = el('b'),
      b = el('span');
    a.textContent = title;
    b.textContent = text || '';
    this.big.append(a, b);
    this.big.hidden = false;
    this.big.dl = this.W.t + sec;
  }
  unbanner() {
    this.big.hidden = true;
    this.big.dl = 0;
  }
  /** Krátká hláška jednotky nad portrétem. */
  bubble(line) {
    if (!this.S.app.set.get('titulky')) return;
    const [text, cz] = line.split('|');
    this.sayE.textContent = text;
    if (cz) this.sayE.append(el('small', '', cz));
    this.sayE.classList.add('on');
    clearTimeout(this.syT);
    this.syT = setTimeout(() => this.sayE.classList.remove('on'), 1100 + line.length * 45);
  }
  objectives(l) {
    let tip = false;
    this.obj.innerHTML = l
      .map((o) => {
        const t = o.tip && !o.done && !tip ? ((tip = true), `<small>${o.tip}</small>`) : '';
        return `<div class="o${o.done ? ' ok' : ''}${o.clock ? ' ck' : ''}"><i></i><span>${o.text}${t}</span></div>`;
      })
      .join('');
  }
  /** Dialog z tažení: { name, icon, color, f, text }. */
  /** Kdo mluví v tažení, ten se objeví i v portrétu dole. */
  speaker() {
    const d = this.spk;
    if (!d) return;
    this.porT = d.icon;
    this.porC = d.color;
    this.pn.textContent = d.name;
  }
  dialog(d) {
    this.dlg.hidden = !d;
    if (!!this.spk !== !!d || d) {
      this.spk = d;
      this.changed();
    }
    if (!d) return;
    this.dlg.className = `dlg f-${d.f}`;
    this.dlg.innerHTML = `<div class="dp"><img src="${this.S.app.iconsFor(d.color)[d.icon]}" alt=""></div><div style="flex:1"><b></b><p></p></div><div class="dn">Enter</div>`;
    this.dlg.querySelector('b').textContent = d.name;
    this.dlg.querySelector('p').textContent = d.text;
    this.dlg.style.animation = 'none';
    void this.dlg.offsetWidth;
    this.dlg.style.animation = '';
  }
  dispose() {
    this.root.remove();
  }
}
const rank = (t) => {
  const d = UNITS[t] || BUILDINGS[t];
  return d.kind === 'b'
    ? (d.hq ? 3 : d.train ? 2 : 1) - 10
    : (d.support ? 60 : 0) + d.cost[0] + d.cost[1] * 1.2 - (d.worker ? 200 : 0);
};
const HINT = {
  ruda: '<div class="tn">Ruda</div><div class="td">Těží ji dělníci z ložisek. Na slunci skála praská a odkrývá další.</div>',
  voda: '<div class="tn">Voda</div><div class="td">Sráží se z páry v jímce na průduchu. Ve tmě čtyřikrát rychleji než na světle.</div>',
  zazemi:
    '<div class="tn">Zázemí</div><div class="td">Kolik vojska uživíš. Zvyšuje ho hlavní stavba a stavby zázemí.</div>',
  menu: '<div class="tn">Nabídka<kbd>Esc</kbd></div>',
  necinny:
    '<div class="tn">Nečinní dělníci<kbd>F1</kbd></div><div class="td">Vybere dalšího dělníka, který nic nedělá.</div>',
  vojsko: '<div class="tn">Celé vojsko<kbd>F2</kbd></div>',
};
export { FACTIONS };
