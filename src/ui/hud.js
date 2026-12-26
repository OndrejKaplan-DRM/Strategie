// Ovládací deska ve hře: suroviny, výběr, příkazy, fronty, hlášení. Stav čte ze světa, píše jen přes command().
import { UNITS } from '../data/units.js';
import { BUILDINGS } from '../data/buildings.js';
import { FACTIONS, COLORS } from '../data/factions.js';
import { icon } from './icons.js';
import { layout, drawConsole } from './console.js';
import { HudKarta, HINT } from './hud_karta.js';
import { SLOT, keyLabel } from './ovladani.js';
import { popisVyberu, ovladejVyber, rank } from './hud_vyber.js';
import { Minimap, Dial } from './minimap.js';
import { Lista } from './lista.js';
import { proPrst, zarizeni } from './zarizeni.js';

export const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
};
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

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
        <div class="res"><div class="r" data-tip="ruda">${icon('ruda')}<b class="rj">0</b><i class="ij"></i></div><div class="r" data-tip="voda">${icon('voda')}<b class="rr">0</b><i class="ir"></i></div><div class="r rs" data-tip="zazemi">${icon('zazemi')}<b class="rz">0/0</b></div><div class="r rt"><b class="clock">0:00</b></div><button class="ib bcas" aria-label="Zastavit čas">${icon('pauza')}</button><button class="ib bmenu" data-tip="menu" aria-label="Menu">${icon('menu')}<span>Menu</span></button></div></div>
      <div class="side"><button class="ib idle" data-tip="necinny">${icon('necinny')}<b></b></button><button class="ib army" data-tip="vojsko">${icon('vojsko')}<b></b></button><button class="ib tech" data-tip="technika">${icon('technika')}</button></div>
      <div class="blk bl"></div><div class="blk bc"></div><div class="blk br"></div><canvas class="mini"></canvas><div class="porh"><span class="pn"></span></div><div class="info"></div><div class="card"></div><div class="groups"></div><div class="msgs" aria-live="polite"></div><div class="subt"></div><div class="say"></div><div class="dlg" hidden></div><div class="legenda"><span class="lm">tvoje</span><span class="ln">nepřítel</span><i class="plna"></i>dostřel<i class="car"></i>dohled</div><div class="tip" hidden></div><div class="big" hidden></div>`;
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
      techB: q('.tech'),
      leg: q('.legenda'),
      obj: q('.obj'),
      big: q('.big'),
      sayE: q('.say'),
      dlg: q('.dlg'),
    });
    this.dlg.onclick = () => S.mission?.skip();
    this.mm = new Minimap(this.mini, this.W);
    this.dial = new Dial(q('.dial'), this.W);
    q('.bmenu').onclick = () => S.app.pause();
    q('.bcas').onclick = () => S.togglePause();
    this.lista = new Lista(this);
    this.idleB.onclick = () => S.input.nextIdle();
    this.armyB.onclick = () => S.input.selectArmy();
    // technický pohled: ťuknutí i podržení myší a prstem jako klávesou
    this.techB.onpointerdown = (e) => {
      e.preventDefault();
      this.techB.setPointerCapture(e.pointerId);
      S.technika(true);
    };
    this.techB.onpointerup = this.techB.onpointercancel = () => S.technika(false);
    this.bt = [];
    for (let i = 0; i < 12; i++) {
      const b = el('button', 'cb');
      b.innerHTML = `<span class="im"></span><kbd></kbd><span class="cd"></span><em></em>`;
      b.tabIndex = -1;
      b.onclick = (e) => {
        e.preventDefault();
        if (b.dlouhe) return (b.dlouhe = false);
        this.press(i, e.shiftKey);
        b.blur();
      };
      b.onmouseenter = () => {
        if (!S.input?.touch) this.showTip(i);
      };
      b.onmouseleave = () => this.hideTip();
      this.podrz(b, i);
      this.card.append(b);
      this.bt.push(b);
    }
    if (S.watch) this.watchBar();
    r.addEventListener('mouseover', (e) => {
      const t = e.target.closest('[data-tip]');
      if (t && !(S.input?.touch && t.dataset.tip === 'menu')) this.tipText(t, HINT[t.dataset.tip]);
    });
    r.addEventListener('mouseout', (e) => {
      if (e.target.closest('[data-tip]')) this.hideTip();
    });
    ovladejVyber(this);
    this.resize();
  }
  /** Na dotyku nahradí najetí myší podržení prstu: ukáže popis příkazu a nespustí ho. */
  podrz(b, i) {
    let tm = 0;
    b.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      b.dlouhe = false;
      tm = setTimeout(() => {
        b.dlouhe = true;
        this.showTip(i);
      }, 420);
    });
    for (const n of ['pointerup', 'pointerleave', 'pointercancel'])
      b.addEventListener(n, () => {
        clearTimeout(tm);
        if (b.dlouhe) setTimeout(() => this.hideTip(), 1600);
      });
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  resize() {
    const Z = zarizeni(this.S.app.set, this.S.input?.touch);
    const W = innerWidth,
      H = innerHeight,
      L = (this.L = layout(W, H, Z.mob)),
      dpr = Math.min(2, devicePixelRatio || 1);
    drawConsole(this.deck, this.f, L, dpr);
    const put = (e, r, more = {}) =>
      Object.assign(e.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px', ...more });
    for (const [k, v] of [
      ['--deska', L.hC],
      ['--levy', L.hL],
      ['--pravy', L.hR],
      ['--stred', L.hC],
      ['--levys', L.left],
    ])
      this.root.style.setProperty(k, v + 'px');
    this.root.style.setProperty('--s', L.s);
    this.deck.style.top = H - L.height + 'px';
    put(this.root.querySelector('.bl'), { x: 0, y: H - L.hL, w: L.left, h: L.hL });
    put(this.root.querySelector('.bc'), { x: L.left, y: H - L.hC, w: W - L.left - L.right, h: L.hC });
    put(this.root.querySelector('.br'), { x: W - L.right, y: H - L.hR, w: L.right, h: L.hR });
    put(this.mini, L.mapR);
    this.mini.width = this.mini.height = Math.round(L.map * dpr);
    put(this.porh, L.por);
    // na dotyku jsou nad deskou skupiny, bublina jde nad ně
    Object.assign(this.sayE.style, {
      left: L.por.x + (L.mob === 'stojato' ? 56 : 0) + 'px',
      bottom: L.hC + (Z.dotyk ? 54 : 8) * L.s + 'px',
    });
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
    // kdo nastoupil do bunkru, z výběru vypadne
    for (const i of this.V.sel) if (this.W.get(i)?.v) this.V.sel.delete(i);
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
    this.root.classList.add('divak');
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
    const h = popisVyberu(this);
    if (h !== this.ih) {
      this.ih = h;
      this.info.innerHTML = h;
    }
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
    const tk = this.V.tech.k > 0.5;
    if (tk !== this.tk) {
      this.tk = tk;
      this.leg.classList.toggle('on', tk);
      this.techB.classList.toggle('on', tk);
    }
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
    this.lista.obnov(idle, army);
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

  // ── hlášení ──
  /** kde = místo na mapě: kliknutím na zprávu tam skočí pohled. */
  msg(rada, kind = '', sec = 3.6, kde = null) {
    const n = performance.now(),
      text = proPrst(rada);
    if (this.lastMsg[text] && n - this.lastMsg[text] < 2500) return;
    this.lastMsg[text] = n;
    const m = el('div', 'msg ' + kind);
    m.textContent = text;
    if (kde) {
      const { x, z } = kde;
      m.classList.add('kde');
      m.onclick = () => this.S.input.jump({ x, z: z + 2 });
    }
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
    b.textContent = proPrst(text) || '';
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
        const t = o.tip && !o.done && !tip ? ((tip = true), `<small>${proPrst(o.tip)}</small>`) : '';
        return `<div class="o${o.done ? ' ok' : ''}${o.clock ? ' ck' : ''}${o.c ? ' sk' : ''}"${o.c ? ` style="--c:${o.c}"` : ''}><i></i><span>${o.text}${t}</span></div>`;
      })
      .join('');
    // na telefonu na výšku jsou hlášky pod úkoly, ne přes ně
    // (v záznamu je místo úkolů lišta diváka a panel úkolů ve stránce není, proto přes kořen)
    this.root.style.setProperty('--ukoly', this.obj.offsetHeight + 'px');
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
Object.assign(Hud.prototype, HudKarta);
export { FACTIONS };
