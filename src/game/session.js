// Jedna partie: svět, pohled, ovládání, hlášení, smyčka s pevným krokem a záznam rozkazů.
import { World, DT } from '../sim/world.js';
import { AI } from '../sim/ai.js';
import { buildMap } from '../sim/mapgen.js';
import { MAPS } from '../data/maps.js';
import { UNITS } from '../data/units.js';
import { BUILDINGS } from '../data/buildings.js';
import { UPGRADES } from '../data/upgrades.js';
import { command } from '../sim/commands.js';
import { View } from '../gfx/view.js';
import { Hud } from '../ui/hud.js';
import { Input } from '../ui/input.js';
import { MISSIONS, Mission } from './missions.js';
import { zpravaSveta, strazSveta } from './zpravy_sveta.js';
import { ozivni } from './snimek.js';
import { Soutez } from './soutez.js';
import { Ztraty } from './ztraty.js';
import { proPrst } from '../ui/zarizeni.js';
import { store } from '../core/settings.js';
import { hyp } from '../core/math.js';

export class Session {
  /** cfg popisuje partii, o = { log, stav, kam, to, replay, sid } obnovuje uloženou: ze snímku hned, bez něj odehráním rozkazů. */
  constructor(app, cfg, o = {}) {
    this.app = app;
    this.cfg = cfg;
    this.title = cfg.title;
    this.sid = o.sid || 'p' + Date.now().toString(36);
    this.log = o.log ? [...o.log] : [];
    this.li = 0;
    this.to = o.to || 0;
    this.nahrano = !!o.to && !o.replay;
    // Pozice z verze s jinými čísly pokračuje dál, ale od začátku už ji z rozkazů přehrát nejde.
    this.odRozkazu = o.odRozkazu !== false;
    this.kde = o.replay ? null : o.kam;
    this.zem = o.stav ? o.zem : null; // vyšlapané cesty z uložené pozice
    this.replaying = !!o.replay;
    this.watch = !!cfg.watch || this.replaying;
    this.me = 0;
    this.evq = [];
    this.vT = {};
    this.time = 0;
    this.acc = 0;
    this.paused = false;
    this.speed = 1;
    this.wspeed = 1;
    this.ended = false;
    this.lastEv = null;
    this.lightWas = null;
    this.tipT = 7;
    const def = cfg.mid ? MISSIONS.find((m) => m.id === cfg.mid) : null,
      ms = def ? new Mission(def, this, cfg.diff ?? 1) : null,
      map = buildMap(structuredClone(def ? def.map : MAPS[cfg.map]));
    this.players = ms ? ms.players() : cfg.players;
    if (o.stav) {
      this.W = ozivni(o.stav, map, this);
      this.mission = this.W.mission || null;
      this.p = this.W.players[this.me];
      this.li = this.log.length;
      return;
    }
    const W = (this.W = new World(map, this.players, {
      seed: cfg.seed,
      light: def ? def.light : cfg.light,
      noEnd: !!def,
      empty: !!def,
      mista: def ? !!def.map.mista : cfg.mista,
      udalosti: !def && cfg.udalosti,
      druh: cfg.druh,
      cil: cfg.cil,
      cap: def?.cap || cfg.cap,
      loziska: cfg.loziska,
      mlha: cfg.mlha,
      reveal: cfg.mlha === 'odkryta',
    }));
    this.p = W.players[this.me];
    W.ai = W.players
      .filter((p) => !p.neutral && !p.human && !this.players[p.id].noAI)
      .map((p) => new AI(W, p, this.players[p.id].diff ?? 1));
    if (ms) {
      this.mission = ms;
      W.mission = ms;
      ms.start(W);
    }
    W.events.length = 0;
  }
  /** Obraz a ovládání vzniknou až po případném přehrání záznamu. */
  open() {
    const { app, W } = this;
    app.icons = app.iconsFor(this.p.color);
    this.V = new View(app.E, W, {
      team: this.p.team,
      me: this.me,
      audio: app.audio,
      particles: app.q.particles,
      q: app.q,
      all: this.watch,
    });
    this.V.hook = () => this.drawPortrait();
    this.por = app.por;
    this.hud = new Hud(this);
    this.input = new Input(this);
    this.home();
    this.V.cam.d = 60;
    this.V.cam.td = 36;
    this.applySet('*');
    if (this.mission) {
      this.mission.open();
      this.V.extra = (d) => this.mission.marks(d);
    }
    this.soutez = Soutez.pro(this);
    this.ztraty = new Ztraty(this);
    if (def0(this)) this.hud.root.classList.add('nores');
    if (this.zem) this.V.stopy.obnov(this.zem);
    if (this.kde) {
      Object.assign(this.V.cam, this.kde.cam, { td: this.kde.cam.d, gy: undefined });
      this.input.groups = structuredClone(this.kde.skupiny);
      this.input.mista = structuredClone(this.kde.mista || []);
      for (const id of this.kde.duchy || []) if (this.W.get(id)) this.V.ghosts.set(id, { type: this.W.get(id).type });
    }
    this.opened = true;
  }
  /** Kde se hráč dívá, jaké má skupiny a které cizí stavby už zná: patří k uložené pozici, ale ne do simulace. */
  kam() {
    const { x, z, d } = this.V.cam;
    return {
      cam: { x, z, d },
      skupiny: this.input.groups,
      mista: this.input.mista || [],
      duchy: [...this.V.ghosts.keys()],
    };
  }
  /** Obrázek bojiště do seznamu uložených her. */
  obrazek(w = 320) {
    try {
      const g = this.app.canvas,
        c = document.createElement('canvas');
      c.width = w;
      c.height = Math.round((w * g.height) / g.width);
      this.V.render();
      c.getContext('2d').drawImage(g, 0, 0, c.width, c.height);
      return c.toDataURL('image/webp', 0.72);
    } catch {
      return '';
    }
  }
  home() {
    const l = this.W.builds.find((b) => b.owner === this.me && b.def.hq) ||
        this.W.units.find((u) => u.owner === this.me) || { x: this.W.map.w / 2, z: this.W.map.h / 2 },
      c = this.mission?.def.cam;
    this.V.cam.x = c ? c[0] : l.x;
    this.V.cam.z = c ? c[1] : l.z + 2;
    this.V.cam.gy = undefined;
  }
  begin() {
    const a = this.app;
    a.audio?.music('klid', this.p.faction, this.cfg.map);
    if (this.mission) a.audio?.load('hlas_m' + (MISSIONS.indexOf(this.mission.def) + 1));
    if (this.mission) this.mission.intro();
    else if (this.nahrano) this.hud.banner(this.W.map.name, 'Pozice nahraná', 2);
    else if (this.watch) this.hud.banner(this.replaying ? 'Záznam' : 'Divák', this.title, 3);
    else {
      this.hud.banner(this.W.map.name, this.p.F.motto, 3.4);
      this.say('start', 1);
    }
  }
  active() {
    return this.app.state === 'game' && !this.ended;
  }

  // ── rozkazy ──
  cmd(c) {
    return this.cmdIds([...this.V.sel], c);
  }
  cmdIds(ids, c) {
    if (this.watch || this.ended) return false;
    this.log.push([this.W.tick, ids, c]);
    const r = command(this.W, this.me, ids, c);
    this.drain();
    return r;
  }
  applyLog() {
    const L = this.log;
    while (this.li < L.length && L[this.li][0] <= this.W.tick) {
      const [, ids, c] = L[this.li++];
      command(this.W, 0, ids, c);
    }
  }
  /** Rychle odehraje uložené rozkazy bez obrazu. */
  async forward(to, prog) {
    const W = this.W;
    this.ff = true;
    while (W.tick < to) {
      const t0 = performance.now();
      while (W.tick < to && performance.now() - t0 < 80) {
        this.applyLog();
        W.step();
        W.events.length = 0;
      }
      prog?.(W.tick / to);
      await new Promise((r) => setTimeout(r));
    }
    this.applyLog();
    W.events.length = 0;
    this.ff = false;
  }

  /** Technický pohled: true stisk, false puštění. */
  technika(on) {
    if (!on) this.V.tech.pust();
    else if (this.V.tech.stisk()) this.app.audio?.ui('sken');
  }

  // ── hlasy a rady ──
  hint(t, druh = '') {
    let h = this.hintE;
    if (!h) {
      h = this.hintE = document.createElement('div');
      h.className = 'hintl';
      this.hud.root.append(h);
    }
    h.textContent = proPrst(t) || '';
    h.className = `hintl ${druh}${t ? ' on' : ''}`;
  }
  poor(J) {
    this.hud.msg(J ? 'Málo iridia.' : 'Málo helia.', 'warn');
    this.app.audio?.ui('ne');
    this.say(J ? 'malorudy' : 'malovody', 14);
    const e = this.hud.root.querySelector(J ? '.rj' : '.rr').parentNode;
    e.classList.remove('blink');
    void e.offsetWidth;
    e.classList.add('blink');
  }
  /** Hlas poradce; every = nejmenší odstup v s. */
  say(id, every = 10) {
    if (this.watch) return;
    const n = this.time;
    if (n - (this.vT[id] ?? -99) < every) return;
    this.vT[id] = n;
    this.app.audio?.adviser(this.p.faction, id, this);
  }
  voice(kind, ids) {
    const l = (ids || [...this.V.sel]).map((i) => this.W.get(i)).filter((e) => e && e.owner === this.me);
    if (!l.length) return;
    const t = this.hud.active() || l[0].type,
      e = l.find((q) => q.type === t) || l[0];
    this.app.audio?.unit(e, kind, this);
  }
  lastEvent() {
    if (this.lastEv) this.input.jump({ x: this.lastEv.x, z: this.lastEv.z + 2 });
  }
  togglePause() {
    this.paused = !this.paused;
    this.app.audio?.ui('klik');
    if (this.paused)
      this.hud.banner('Čas stojí', this.watch ? 'Mezerník pokračuje.' : 'Rozkazy můžeš dávat dál. P pokračuje.', 1e6);
    else this.hud.unbanner();
  }
  follow(i) {
    this.me = i;
    this.p = this.W.players[i];
    this.V.me = i;
    this.V.team = this.p.team;
    this.V.sel.clear();
    this.app.icons = this.app.iconsFor(this.p.color);
    this.input.dispose();
    this.hud.dispose();
    this.hintE = null;
    this.hud = new Hud(this);
    this.input = new Input(this);
    if (this.soutez) this.soutez.sig = '';
    this.applySet('*');
    const h = this.W.builds.find((b) => b.owner === i && !b.dead && b.def.hq);
    if (h) this.input.jump({ x: h.x, z: h.z + 3 });
  }

  // ── smyčka ──
  frame(dt) {
    const W = this.W,
      st = this.app.state,
      run = !this.paused && (st === 'game' || st === 'end');
    this.time += dt;
    if (run) {
      this.acc += Math.min(dt, 0.25) * (this.watch ? this.wspeed : this.speed);
      const t0 = performance.now();
      let n = 0;
      while (this.acc >= DT && n < 12) {
        if (this.replaying) {
          if (W.tick >= this.to) {
            this.acc = 0;
            if (!this.ended) this.stopReplay();
            break;
          }
          this.applyLog();
        }
        W.step();
        this.acc -= DT;
        n++;
        this.drain();
        if (performance.now() - t0 > 30) break;
      }
      if (this.acc > DT) this.acc = DT;
    }
    this.input.update(dt);
    if (this.mission && st !== 'pause') this.mission.frame(dt);
    else if (this.soutez && !this.ended) this.soutez.snimek(dt);
    this.V.frame(run ? dt * (this.watch ? Math.min(3, this.wspeed) : 1) : 0, Math.min(1, this.acc / DT), dt);
    this.drain();
    W.events.length = 0;
    const q = this.evq;
    this.evq = [];
    for (const e of q) this.on(e);
    this.ztraty.snimek();
    this.hud.update(dt);
    if (run) this.ambient(dt);
    this.por.talk += ((this.app.audio?.talking || 0) - this.por.talk) * Math.min(1, dt * 14);
    this.preparePortrait();
    this.V.render();
  }
  drain() {
    for (const e of this.W.events)
      if (!e.seen) {
        e.seen = true;
        this.evq.push(e);
      }
  }
  stopReplay() {
    this.ended = true;
    this.app.finish(this, true, '');
  }
  on(e) {
    const me = this.me,
      hud = this.hud,
      A = this.app.audio;
    A?.game(e, this);
    if (this.watch) {
      if (e.e === 'udalost' || e.e === 'dopad') zpravaSveta(this, e);
      if (e.e === 'over') this.end(true, this.soutez?.zaver(false));
      if (e.e === 'defeat') hud.msg(`${this.W.players[e.owner].name}: poražen.`, 'ok');
      return;
    }
    if (zpravaSveta(this, e)) return;
    switch (e.e) {
      case 'msg':
        if (e.owner === me) {
          hud.msg(e.text, 'warn');
          A?.ui('ne');
        }
        break;
      case 'poor':
        if (e.owner === me) this.poor(e.J !== false);
        break;
      case 'nosup':
        if (e.owner === me) {
          hud.msg(`Chybí zázemí. Postav: ${BUILDINGS[this.p.F.supply].name}.`, 'warn');
          this.say('zazemi', 12);
        }
        break;
      case 'built':
        if (e.owner === me) {
          const d = BUILDINGS[e.type];
          hud.msg(`${d.name}: hotovo.`, 'ok');
          this.lastEv = e;
          this.say('stavba', 5);
          if (d.hq) this.V.shakeAt(e.x, e.z, 0.05);
        }
        break;
      case 'research':
        if (e.owner === me) {
          hud.msg(`Výzkum dokončen: ${UPGRADES[e.id].name[this.p.faction]}.`, 'ok');
          this.lastEv = e;
          this.say('vyzkum', 3);
        }
        break;
      case 'unit':
        if (e.owner === me) {
          const u = this.W.get(e.id);
          if (u && !u.def.worker) {
            A?.unit(u, 'zrozeni', this);
            if (UNITS[e.type].sup >= 6) hud.banner(UNITS[e.type].name, 'Kolos je připravený.', 3);
          }
        }
        break;
      case 'death':
        if (e.owner === me && !this.ended) this.ztraty.padl(e);
        break;
      case 'sken':
        if (e.owner === me) {
          A?.ui('radar');
          hud.mm.ping(e.x, e.z, '#ffc060');
        } else if (!this.W.ally(e.owner, me) && this.W.fog.seesCell(this.p.team, e.x, e.z))
          hud.msg('Nepřítel si tohle místo prohlíží radarem.', 'warn', 3.6, e);
        break;
      case 'nastup':
        if (e.owner === me && this.V.sel.delete(e.id)) hud.changed();
        break;
      case 'vystup':
        if (e.owner === me) hud.changed();
        break;
      case 'alert':
        if (e.owner === me) {
          const near = hyp(e.x - this.V.cam.x, e.z - this.V.cam.z) < 17;
          hud.mm.ping(e.x, e.z);
          this.lastEv = e;
          hud.lista.nova = true;
          if (!near) {
            hud.msg(
              e.kind === 'b' ? 'Útočí na základnu!' : e.worker ? 'Útočí na dělníky!' : 'Vojsko je v boji.',
              'bad',
              3.6,
              e
            );
            this.say(e.kind === 'b' ? 'zakladna' : e.worker ? 'delnici' : 'boj', 22);
          }
        }
        break;
      case 'shown':
        if (e.owner !== me && this.W.players[e.owner].team !== this.p.team) {
          hud.msg(`${this.W.players[e.owner].name}: poslední hlavní stavba padla, zbytek vidíš na mapě.`, 'ok');
          hud.mm.ping(e.x, e.z, '#ffd060');
          this.lastEv = e;
        } else if (e.owner === me) hud.msg('Nemáš hlavní stavbu. Nepřítel tě vidí, rychle postav novou.', 'bad');
        break;
      case 'defeat':
        if (e.owner !== me) hud.msg(`${this.W.players[e.owner].name}: poražen.`, 'ok');
        break;
      case 'over':
        if (!this.mission) this.end(e.team === this.p.team, this.soutez?.zaver(e.team === this.p.team));
        break;
      default:
    }
  }
  end(win, text) {
    if (this.ended) return;
    this.ended = true;
    this.win = win;
    this.paused = false;
    this.input.cancel(true);
    if (!this.watch) this.app.audio?.finish(win);
    this.V.sel.clear();
    this.hud.changed();
    this.V.cam.td = 46;
    if (this.watch)
      this.hud.banner(
        'Konec bitvy',
        `Vyhrává ${this.W.players.find((p) => p.team === this.W.over?.team)?.name || 'nikdo'}.`,
        1e6
      );
    else this.hud.banner(win ? 'Vítězství' : 'Porážka', text || (win ? 'Pole je naše.' : 'Spojení ztraceno.'), 1e6);
    setTimeout(() => this.app.finish(this, win, text), 3200);
  }
  /** Přechody světla a tmy, rady začátečníkům. */
  ambient(dt) {
    if (this.watch) return;
    this.strT = (this.strT || 0) + dt;
    if (this.strT > 1) {
      this.strT = 0;
      strazSveta(this);
    }
    const W = this.W,
      b = W.builds.find((q) => q.owner === this.me && q.def.hq && !q.dead);
    if (b && W.light.lock === null) {
      const l = W.light.at(b.x, b.z) > 0.5;
      if (this.lightWas !== null && l !== this.lightWas) {
        this.say(l ? 'svetlo' : 'tma', 30);
        this.hud.msg(l ? 'Nad základnou se rozednívá.' : 'Nad základnou se stmívá.', l ? 'day' : 'night');
      }
      this.lightWas = l;
    }
    if (!this.app.set.get('napoveda') || this.mission || this.ended) return;
    this.tipT -= dt;
    if (this.tipT > 0) return;
    this.tipT = 1;
    const p = this.p,
      F = p.F,
      done = (this.tipsD ||= {}),
      w = p.count[F.worker] || 0,
      tip = (k, t) => {
        if (done[k]) return false;
        done[k] = true;
        this.hud.msg(t, 'tip', 7);
        this.tipT = 10;
        return true;
      };
    if (W.t < 40 && w < 8) tip('w', `Vyber stavbu ${BUILDINGS[F.hq].name} (H) a vyráběj dělníky (Q).`);
    else if (p.supMax - p.supUsed < 3 && p.supMax < p.cap)
      tip('s', `Dochází zázemí. Postav ${ACC[F.supply]}: B a pak W.`);
    else if (w >= 9 && !p.done[F.basic] && p.J > 150) tip('b', `Čas na vojsko. Postav ${ACC[F.basic]}.`);
    else if (w >= 13 && !p.done[F.well])
      tip('r', `Helium-3 jímá ${BUILDINGS[F.well].name}. Postav ${ACC[F.well]} na fialově svítící průduch.`);
    else if (p.J > 600 && W.t > 200) tip('j', 'Leží ti iridium. Přidej výrobnu nebo druhou základnu.');
    else
      // tyhle stačí jednou za život
      for (const [k, od, t, kdy] of [
        ['alt', 90, 'Levý Alt nebo tlačítko s okem na chvíli ukáže síť polí, dostřel a dohled všech jednotek.'],
        ['ulozit', 200, 'Klávesa F5 hru rychle uloží, F9 se k ní vrátí. Pojmenované pozice jsou v nabídce pod Esc.'],
        [
          'bunkr',
          150,
          'Útok na základnu zdrží Kasemata. Vejdou se do ní čtyři pěší a nic je netrefí, dokud stojí.',
          'kovarna',
        ],
        ['radar', 60, 'Blok VX má radar: jednou za minutu ukáže kus mapy kdekoli, i to, co v něm číhá.', 'rysovna'],
        [
          'transport',
          60,
          `${BUILDINGS[F.air].name} vyrábí i transportér ${UNITS[F.nosic].name}. Pošli do něj vojsko pravým tlačítkem a vysaď ho nepříteli za zády.`,
          F.air,
        ],
      ]) {
        const videl = store.get('rady', {});
        if (W.t > od && !videl[k] && (!kdy || p.done[kdy]) && tip(k, t)) {
          store.set('rady', { ...videl, [k]: 1 });
          break;
        }
      }
  }
  // ── portrét ──
  preparePortrait() {
    const L = this.hud.L,
      t = this.hud.porT;
    this.porOn = !!t;
    if (!t) {
      this.por.empty(this.p.faction, this.time);
      return;
    }
    this.por.setup(t, this.hud.porC, this.time, 'face', L.por.w / L.por.h, { anim: { hp: 1 } });
  }
  drawPortrait() {
    if (this.app.state === 'end') return;
    const p = this.hud.L.por;
    this.por.inset(p.x, p.y, p.w, p.h);
  }
  applySet(id) {
    if (!this.V) return;
    const g = (k) => this.app.set.get(k);
    this.V.shakeK = g('otresy');
    this.speed = g('rychlost');
    this.V.barsAll = g('zdravi') === 'vsechny' ? 'all' : g('zdravi') === 'sel' ? 'sel' : '';
    this.V.q.shadows = this.app.q.shadows;
    this.V.q.flora = this.app.q.flora;
    this.V.P.k = this.app.q.partK;
    this.V.obrys = g('obrys');
    if (id === 'rozlozeni') this.resize();
    if (id === 'klavesy' || id === '*')
      this.hud.bt.forEach((b) => {
        b.sig = '';
      });
  }
  resize() {
    this.hud?.resize();
  }
  dispose() {
    this.mission?.dispose?.();
    if (this.opened) {
      this.input.dispose();
      this.hud.dispose();
      this.V.dispose();
    }
    document.body.dataset.cur = '';
  }
}
/** Mise bez základny suroviny neukazuje. */

const def0 = (S) => S.mission?.def.noBase;
/** Čtvrtý pád názvů staveb do rad. */
export const ACC = {
  pec: 'Konvertor',
  kotelna: 'Energoblok',
  jimka: 'Kondenzátor',
  kovarna: 'Arzenál',
  valcovna: 'Kombinát',
  dok: 'Aerodok',
  rysovna: 'Blok VX',
  baterie: 'Bastion',
  kasemata: 'Kasematu',
  utes: 'Acroporu',
  polyp: 'Tubularii',
  vak: 'Physalii',
  lihen: 'Nidus',
  hlubina: 'Charybdis',
  vir: 'Turritellu',
  perlorodka: 'Tridacnu',
  sasanka: 'Actinii',
  klenba: 'Deepcore',
  majak: 'Daystar',
  kalich: 'Cryowell',
  zkusebna: 'Threshold',
  kur: 'Resonance Core',
  rozeta: 'Aperture',
  ladirna: 'Diamond Anvil',
  cocka: 'Focal Array',
};
