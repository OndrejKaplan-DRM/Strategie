// Příkazová karta vpravo dole (12 políček) a bubliny s vysvětlením. Metody třídy Hud (this = deska).
import { UNITS } from '../data/units.js';
import { ABILITIES } from '../data/schopnosti.js';
import { BUILDINGS } from '../data/buildings.js';
import { UPGRADES, popisVyzkumu } from '../data/upgrades.js';
import { labItems } from '../sim/commands.js';
import { abilityReady } from '../sim/schopnosti.js';
import { volno } from '../sim/posadka.js';
import { SUROVINY, popisSuroviny } from '../data/suroviny.js';
import { icon } from './icons.js';
import { SLOT, keyLabel } from './ovladani.js';
import { proPrst } from './zarizeni.js';

export const HINT = {
  ruda: `<div class="tn" style="color:${SUROVINY.iridium.barva}">Iridium</div><div class="td">${popisSuroviny('iridium')}</div>`,
  voda: `<div class="tn" style="color:${SUROVINY.helium.barva}">Helium-3</div><div class="td">${popisSuroviny('helium')}</div>`,
  zazemi:
    '<div class="tn">Zázemí</div><div class="td">Kolik vojska uživíš. Zvyšuje ho hlavní stavba a stavby zázemí.</div>',
  menu: '<div class="tn">Nabídka<kbd>Esc</kbd></div>',
  necinny:
    '<div class="tn">Nečinní dělníci<kbd>F1</kbd></div><div class="td">Vybere dalšího dělníka, který nic nedělá.</div>',
  vojsko: '<div class="tn">Celé vojsko<kbd>F2</kbd></div>',
  technika:
    '<div class="tn">Technický pohled<kbd>levý Alt</kbd></div><div class="td">Síť polí, siluety a dosahy. Krátce: zazáří na tři vteřiny. Podržet: svítí, dokud nepustíš. Plocha je tím sytější, čím víc zbraní na místo dostřelí.</div>',
};

export const HudKarta = {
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
        if (p.ban?.has(u)) return;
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
      if (d.posadka) {
        const n = sel.reduce((s, q) => s + (q.uv?.length || 0), 0);
        out[0] = {
          ic: 'nastup',
          name: 'Obsadit',
          desc: 'Dovnitř nastoupí nejbližší volné Kordity a Thermity. Vejdou se čtyři, střílejí ven o pole dál a nic je netrefí, dokud bunkr stojí.',
          dis: n >= sel.length * d.posadka,
          why: 'Je plná.',
          run: () => S.input.obsad(sel.filter((q) => q.type === t)),
        };
        out[1] = {
          ic: 'vystup',
          name: 'Vystoupit',
          desc: 'Celá posádka vyjde ven. Jednoho pustíš kliknutím na něj uprostřed desky.',
          dis: !n,
          why: 'Nikdo uvnitř není.',
          run: () => cmd({ t: 'vystup' }),
        };
      }
      if (d.sken) {
        const left = Math.max(0, Math.min(...sel.filter((q) => q.def.sken).map((q) => (q.skenT || 0) - W.t)));
        out[10] = {
          ic: 'radar',
          name: 'Radar',
          desc: `Na ${d.sken.time} vteřin ukáže kus mapy kdekoli, i s tím, co v něm číhá. Kliknout můžeš i do malé mapy.`,
          cdT: d.sken.cd,
          dis: left > 0,
          why: `Přebíjí se ještě ${Math.ceil(left)} s.`,
          cd: left / d.sken.cd,
          run: () => S.input.mode({ t: 'sken' }),
        };
      }
      if (d.lab)
        labItems(W, p, d).forEach((id, i) => {
          if (!id) return;
          const q = UPGRADES[id],
            have = p.tech.has(id),
            m = W.missing(p, q) || (q.req && !p.done[q.req] ? BUILDINGS[q.req].name : '');
          out[i] = have
            ? { ic: id, name: q.name[p.faction], desc: popisVyzkumu(id, p.faction) + ' Hotovo.', dis: true, done: true }
            : {
                ic: id,
                name: q.name[p.faction],
                desc: popisVyzkumu(id, p.faction),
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
    if (d.naklad) this.paluba(out, sel);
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
          desc: 'Opraví stavbu nebo stroj. Nečinné Karbidy opravují samy.',
          run: () => S.input.mode({ t: 'repair' }),
        };
      if (sel.some((u) => u.carry))
        out[2] = {
          ic: 'vratit',
          name: 'Odnést iridium',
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
  },
  /** Políčka transportéru: naložit, vysadit na vybraném místě a vysadit hned tady. */
  paluba(out, sel) {
    const N = sel.filter((q) => q.def.naklad),
      n = N.reduce((s, q) => s + q.uv.length, 0),
      { input } = this.S;
    out[0] = {
      ic: 'naloz',
      name: 'Naložit',
      desc: 'Vyber jednotku nebo místo, transportér si pro vojsko doletí. Když máš vojsko ve výběru s ním, nastoupí hned.',
      dis: N.every((q) => volno(q) < 1),
      why: 'Na palubě už není místo.',
      run: () => input.nalozit(),
    };
    out[1] = {
      ic: 'vyloz',
      name: 'Vysadit',
      desc: 'Doletí na vybrané místo a vysadí tam všechny. Kliknout můžeš i do malé mapy.',
      run: () => input.mode({ t: 'vyloz' }),
    };
    out[2] = {
      ic: 'tady',
      name: 'Vysadit tady',
      desc: 'Všichni vystoupí hned pod strojem. Jednoho pustíš kliknutím na něj uprostřed desky.',
      dis: !n,
      why: 'Na palubě nikdo není.',
      run: () => this.S.cmd({ t: 'vystup' }),
    };
  },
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
  },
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
  },
  key(code, shift) {
    const i = SLOT.indexOf(code);
    return i >= 0 && this.press(i, shift);
  },
  // ── nápověda u kurzoru ──
  /** Naplní bublinu a vrátí její šířku a výšku. */
  bublina(html) {
    this.tip.innerHTML = proPrst(html);
    this.tip.hidden = false;
    return [this.tip.offsetWidth, this.tip.offsetHeight];
  },
  tipText(t, html) {
    if (!html) return;
    const r = t.getBoundingClientRect(),
      [w, h] = this.bublina(html);
    this.tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    this.tip.style.top = (r.top > innerHeight / 2 ? r.top - h - 10 : r.bottom + 10) + 'px';
  },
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
  },
  /** Popisek zdroje u kurzoru: co to je a co s tím. */
  najeti(t, x, y) {
    const id = t ? t.id : 0;
    if (id === this.najId) return;
    this.najId = id;
    if (!t) {
      if (this.najT) this.hideTip();
      this.najT = false;
      return;
    }
    const s = t.kind === 't' ? SUROVINY.iridium : SUROVINY.helium;
    this.najT = true;
    const [w, h] = this.bublina(
      `<div class="tn" style="color:${s.barva}">${s.name}</div><div class="td">${t.kind === 't' ? `Zbývá ${Math.floor(t.amt)}. Dělníka sem pošleš pravým tlačítkem.` : this.p.ban?.has(this.p.F.well) ? 'V téhle úrovni ho nemáš čím jímat.' : `Postav na průduch ${BUILDINGS[this.p.F.well].name}.`}</div><div class="ts">${s.kcemu}</div>`
    );
    this.tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, x + 18)) + 'px';
    this.tip.style.top = Math.max(8, y - h - 14) + 'px';
  },
  hideTip() {
    this.tip.hidden = true;
    this.najId = 0;
    this.tipI = undefined;
    this.th = '';
  },
};
