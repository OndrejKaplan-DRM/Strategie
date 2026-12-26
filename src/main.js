// Dinferno: vstup aplikace. Stavy: start → menu ⇄ hra ⇄ pauza → konec.
import fonts from './ui/fonts.css';
import css from './ui/styl/index.js';
import { Engine } from './gfx/engine.js';
import { Portrait } from './gfx/portrait.js';
import { models, prepare } from './gfx/view.js';
import { Settings, store } from './core/settings.js';
import { Quality } from './game/quality.js';
import { Vykon } from './ui/vykon.js';
import { Session } from './game/session.js';
import { mise } from './game/missions.js';
import { pridejZisk } from './game/mise/urovne.js';
import { Ukladani } from './game/ukladani.js';
import { Stage } from './ui/stage.js';
import { loadEnv } from './gfx/pbr.js';
import { PUVODNI } from './gfx/models/index.js';
import { loadFx } from './gfx/particles.js';
import { Menu } from './ui/menu.js';
import { LIGHT_OPT, VYCHOZI, ZASOBY } from './ui/menu_bitva.js';
import { buildMap } from './sim/mapgen.js';
import { Audio_ } from './audio/audio.js';
import { el } from './ui/hud.js';
import { ICON_DEFS } from './ui/icons.js';
import { MAPS } from './data/maps.js';
import { UNITS } from './data/units.js';
import { BUILDINGS } from './data/buildings.js';
import { COLORS, FACTIONS, FACTION_IDS } from './data/factions.js';

const idle = (ms = 0) => new Promise((r) => setTimeout(r, ms)),
  frame = () => new Promise((r) => requestAnimationFrame(r));
/** „A, B a C“ */
const vyjmenuj = (l) => l.join(', ').replace(/, ([^,]*)$/, ' a $1');
const NAMES = {
  hut: ['Divize Kobalt', 'Závod Omega', 'Sbor Titan', 'Kolona Vanad'],
  priliv: ['Regina Profunda', 'Mare Nigrum', 'Vox Abyssi', 'Umbra Magna'],
  chor: ['Meridian', 'Null Horizon', 'Prime Lattice', 'Silent Theorem'],
};

class App {
  constructor() {
    this.version = __VERSION__;
    this.build = __BUILD__;
    this.bootMs = 0;
    this.state = 'start';
    this.dev = __DEV__;
    this.last = 0;
    this.iconC = {};
    const st = document.createElement('style');
    st.textContent = fonts + css;
    document.head.append(st);
    document.body.insertAdjacentHTML('afterbegin', ICON_DEFS);
    this.canvas =
      document.getElementById('gl') ||
      document.body.appendChild(Object.assign(document.createElement('canvas'), { id: 'gl' }));
    this.ui = document.getElementById('ui') || document.body.appendChild(el('div'));
    this.ui.id = 'ui';
    this.fade_ = el('div', 'fadeb');
    document.body.append(this.fade_);
    this.set = new Settings();
    this.audio = new Audio_(this);
    this.poz = new Ukladani(this);
    for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => this.audio.unlock(), { capture: true });
  }
  progress(k, t) {
    const b = document.querySelector('.load .bar i'),
      p = document.querySelector('.load p');
    if (b) b.style.width = Math.round(k * 100) + '%';
    if (p && t) p.textContent = t;
  }
  async boot() {
    try {
      this.E = new Engine(this.canvas, { keep: this.dev });
    } catch (e) {
      return this.fatal(
        'Tenhle prohlížeč neumí WebGL 2, bez kterého se hra nevykreslí. Zkus aktuální Chrome, Edge nebo Firefox a zapnuté grafické zrychlení.',
        e
      );
    }
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.fatal('Grafická karta přerušila kreslení. Obnov stránku, uložená partie zůstala.');
    });
    this.quality = new Quality(this);
    this.vykon = new Vykon(this);
    this.progress(0.12, 'Zážeh reaktorů');
    await idle(20);
    const M = models();
    M.small = this.quality.weak;
    this.molot = this.set.get('molot');
    if (this.molot === 'puvodni' && !window.__DATA) M.vymen(PUVODNI, true);
    await Promise.all([
      loadEnv(),
      loadFx(),
      this.E.ground('plane'),
      M.load(Stage.need(), (k) =>
        this.progress(0.12 + 0.5 * k, k > 0.62 ? 'Kalibrace optiky' : k > 0.3 ? 'Vzorky z hlubin' : undefined)
      ),
    ]);
    this.por = new Portrait(this.E);
    this.progress(0.66, 'Natáčení zrcadel');
    await Promise.all([
      document.fonts.load("600 40px 'Grenze Gotisch'", 'Dinferno'),
      document.fonts.load("500 16px 'Alegreya Sans'", 'ěščřž'),
      document.fonts.load("800 16px 'Alegreya Sans'", 'ěščřž'),
    ]).catch(() => 0);
    await idle();
    this.stage = new Stage(this);
    this.progress(0.8, 'Zaostření');
    await idle();
    this.menu = new Menu(this);
    await this.poz.start();
    await this.E.warm([...this.E.passes, ...this.stage.V.scenes, ...this.por.scenes], (k) =>
      this.progress(0.8 + 0.14 * k)
    );
    this.progress(0.94);
    await idle();
    this.stage.frame(0.016);
    this.progress(0.97);
    await idle();
    this.stage.frame(0.016);
    this.set.on((id) => this.setting(id));
    addEventListener('resize', () => this.resize());
    document.addEventListener('fullscreenchange', () => {
      if (this.state === 'menu' && this.menu.logo?.isConnected && this.menu.name === 'hlavni') this.menu.open('hlavni');
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.audio?.hidden(true);
        this.poz.nouze();
        if (this.state === 'game' && !this.session.ended && !this.session.watch) this.pause();
        else this.poz.auto();
      } else this.audio?.hidden(false);
    });
    addEventListener('pagehide', () => this.poz.nouze());
    this.state = 'menu';
    this.menu.open('hlavni');
    this.audio?.music('menu');
    requestAnimationFrame((n) => {
      this.last = n;
      this.loop(n);
    });
    await frame();
    await frame();
    this.progress(1);
    document.querySelector('.load')?.classList.add('gone');
    setTimeout(() => document.querySelector('.load')?.remove(), 900);
    this.bootMs = performance.now();
    window.READY = true;
  }
  fatal(text, e) {
    console.error(e || text);
    const p =
      document.querySelector('.load p') ||
      document.body.appendChild(el('div', 'load', '<h1>Dinferno</h1><p></p>')).lastChild;
    p.textContent = text;
    document.querySelector('.load .bar')?.remove();
    this.state = 'chyba';
  }

  // ── smyčka ──
  loop(now) {
    if (this.state === 'chyba') return;
    requestAnimationFrame((n) => this.loop(n));
    if (this.hold) return;
    const ms = now - this.last;
    this.last = now;
    const dt = Math.min(0.1, Math.max(0, ms / 1000)),
      t0 = performance.now();
    if (this.state === 'menu') {
      this.E.tic();
      this.stage?.frame(dt);
    } else if (this.session?.opened) {
      if (this.state === 'pause') {
        this.pz = (this.pz || 0) + dt;
        if (this.pz < 0.25) return;
        this.pz = 0;
      }
      this.E.tic();
      this.session.frame(this.state === 'pause' ? 0 : dt);
      if (this.state === 'game') this.poz.tik(dt);
    }
    this.E.toc();
    this.audio?.frame(dt, this);
    const cpu = performance.now() - t0;
    this.vykon.tick(ms, cpu, dt);
    this.quality.tick(ms, cpu, dt);
  }
  resize() {
    clearTimeout(this.rsT);
    this.rsT = setTimeout(() => {
      this.quality.size();
      this.session?.resize();
      if (this.stage) this.stage.r = null;
    }, 60);
  }
  /** Druhý vzhled Molotu: modely se vymění, až když žádná bitva neběží. */
  async vzhled() {
    const v = this.set.get('molot');
    if (v === this.molot || window.__DATA) return;
    this.molot = v;
    models().vymen(PUVODNI, v === 'puvodni');
    await models().load(Stage.need());
    this.por = new Portrait(this.E);
    this.iconC = {};
  }
  setting(id) {
    if (!this.quality) return;
    if (id === 'molot' && this.state === 'menu')
      this.fade(async () => {
        this.stage?.dispose();
        await this.vzhled();
        this.stage = new Stage(this);
        this.stage.frame(0.016);
      });
    if (['*', 'kvalita', 'stiny', 'kvetena', 'zare', 'jas'].includes(id)) {
      if (id === 'kvalita') {
        this.quality.drop = 0;
        this.quality.i = 0;
      }
      this.quality.apply();
      if (this.stage) {
        this.stage.V.q.shadows = this.q.shadows;
        this.stage.V.q.flora = this.q.flora;
      }
    }
    this.session?.applySet(id);
    this.audio?.volumes(this.set);
  }
  async fade(fn, text) {
    this.fade_.classList.add('on');
    this.fade_.innerHTML = text
      ? `<div class="load" style="background:none"><h1>${text[0]}</h1><p>${text[1] || ''}</p><div class="bar"><i></i></div></div>`
      : '';
    await idle(330);
    this.hold = true;
    try {
      await fn();
    } finally {
      this.hold = false;
      this.last = performance.now();
    }
    await frame();
    await frame();
    this.fade_.classList.remove('on');
    setTimeout(() => {
      if (!this.fade_.classList.contains('on')) this.fade_.innerHTML = '';
    }, 400);
  }
  /** Ikony v barvě hráče, vykreslí se až při prvním použití. */
  iconsFor(color) {
    const c = (this.iconC[color] ||= {}),
      P = this.por;
    return new Proxy(c, {
      get(o, k) {
        if (typeof k !== 'string' || !(UNITS[k] || BUILDINGS[k])) return '';
        return (o[k] ||= P.snap(k, color, 112));
      },
    });
  }

  // ── spouštění partií ──
  /** Vlastní hra; c je nastavení z nabídky (viz VYCHOZI v ui/menu_bitva.js), co v něm chybí, je výchozí. */
  startSkirmish(cfg, watch) {
    const R = Math.random,
      c = { ...VYCHOZI, ...cfg },
      M = MAPS[c.map],
      n = M.players,
      pf = (f) => (FACTIONS[f] ? f : FACTION_IDS[Math.floor(R() * 3)]),
      free = COLORS.map((_, i) => i).filter((i) => i !== c.color),
      [J, voda] = ZASOBY[c.zasoby],
      used = new Set(),
      nm = (f) => {
        const l = NAMES[f].filter((q) => !used.has(q)),
          q = l[Math.floor(R() * l.length)];
        used.add(q);
        return q;
      };
    const f0 = pf(c.f),
      players = [{ faction: f0, color: c.color, team: c.tym, human: !watch, name: watch ? nm(f0) : 'Ty', diff: 2 }];
    c.ai.slice(0, n - 1).forEach((q, i) => {
      if (!q.on && n > 2) return;
      const f = pf(q.f);
      players.push({
        faction: f,
        color: free[i],
        team: n > 2 ? (q.tym ?? i + 2) : c.tym + 1,
        name: nm(f),
        diff: q.d,
      });
    });
    // místa po obvodu mapy: spojenci vedle sebe, kde kdo začne, rozhodne los
    const map = (this.maps ||= {})[c.map] || (this.maps[c.map] = buildMap(structuredClone(M))),
      obvod = [...Array(n).keys()].sort((i, j) => {
        const u = (k) => Math.atan2(map.starts[k].z - map.h / 2, map.starts[k].x - map.w / 2);
        return u(i) - u(j);
      }),
      od = Math.floor(R() * n),
      // dva na mapě pro čtyři začínají proti sobě; v sousedních rozích by jeden měl druhou základnu blíž k soupeři
      krok = players.length * 2 === n ? 2 : R() < 0.5 ? 1 : n - 1,
      rada = players.map((_, i) => i).sort((i, j) => players[i].team - players[j].team || i - j);
    rada.forEach((i, k) => {
      players[i].start = c.starty === 'pevne' ? i : obvod[(od + k * krok) % n];
      Object.assign(players[i], { J, R: voda });
    });
    const lo = LIGHT_OPT[c.light],
      light = lo?.k ? { period: M.light.period * lo.k } : lo;
    this.begin({
      map: c.map,
      players,
      light,
      seed: 1 + Math.floor(R() * 1e6),
      watch: !!watch,
      mista: c.neznamo > 0,
      udalosti: c.neznamo > 1,
      zver: !!c.zver,
      druh: c.druh,
      cil: c.cile[c.druh],
      cap: c.strop,
      loziska: c.loziska,
      mlha: c.mlha,
      title: `${M.name}, ${vyjmenuj(players.filter((p) => p.team !== players[0].team).map((p) => p.name))}`,
    });
  }
  startMission(id, diff, volby) {
    const m = mise(id);
    this.begin({
      mid: id,
      diff,
      ...volby,
      ...(m.prenos && { prenos: m.prenos(store.get('urovneZisk', {})) }), // co si hráč nese z předchozí úrovně; patří k partii, tedy i do záznamu
      seed: 1 + Math.floor(Math.random() * 1e6),
      title: m.tise ? m.sub : m.name, // jméno tiché mise se hráč dozví až na jejím konci
    });
  }
  async begin(cfg, o = {}) {
    if (this.busy) return;
    this.busy = true;
    this.hold = false;
    await this.fade(async () => {
      this.menu.close();
      this.audio?.music('ticho');
      this.session?.dispose();
      this.session = null;
      if (this.stage) {
        this.stage.dispose();
        this.stage = null;
      }
      await this.vzhled();
      await idle();
      const S = (this.session = new Session(this, cfg, o));
      this.state = 'game';
      if (o.to && !o.replay && !o.stav)
        await S.forward(o.to, (k) => {
          const b = this.fade_.querySelector('.bar i');
          if (b) b.style.width = Math.round(k * 100) + '%';
        });
      await prepare(this.E, S.W);
      S.open();
      S.frame(0.016);
      await idle();
      S.frame(0.016);
      S.begin();
    }, [
      cfg.title.split(',')[0],
      o.replay
        ? 'Přehrávám záznam'
        : o.to
          ? 'Vracím se do bitvy'
          : cfg.mid
            ? ''
            : cfg.players.map((p) => `${p.name === 'Ty' ? FACTIONS[p.faction].name : p.name}`).join(' proti '),
    ]);
    this.busy = false;
  }
  restart() {
    const s = this.session,
      c = s.cfg;
    this.begin({ ...c, seed: c.mid ? c.seed : c.seed + 1 });
  }
  pause() {
    if (this.state !== 'game' || this.session.ended) return;
    this.state = 'pause';
    this.pz = 1;
    this.session.input.cancel(true);
    this.session.V.tech.zrus();
    this.session.hud.hideTip();
    this.menu.open('pauza');
    this.audio?.pause(true);
    this.poz.auto();
  }
  resume() {
    if (this.state !== 'pause') return;
    this.menu.close();
    this.state = 'game';
    this.last = performance.now();
    this.audio?.pause(false);
  }
  leave() {
    this.poz.auto();
    store.del('nouzova');
    this.toMenu();
  }
  /** Celá obrazovka; Esc v ní dál otevírá pauzu, prohlížeč ji zavře až podržením. */
  full() {
    const d = document;
    if (d.fullscreenElement) {
      d.exitFullscreen?.();
      return;
    }
    d.documentElement
      .requestFullscreen?.({ navigationUI: 'hide' })
      .then(() => navigator.keyboard?.lock?.(['Escape']).catch(() => 0))
      .catch(() => {
        this.session?.hud?.msg('Prohlížeč celou obrazovku nedovolil. Zkus klávesu F11.', 'warn');
      });
  }
  finish(S, win, text) {
    if (S !== this.session) return;
    this.state = 'end';
    const zaznam = S.watch ? null : this.poz.dohrano();
    if (S.mission && win && !S.watch) {
      const d = store.get('tazeni', {});
      d[S.mission.def.id] = 1;
      store.set('tazeni', d);
      const { zisk, def } = S.mission;
      if (zisk) store.set('urovneZisk', pridejZisk(store.get('urovneZisk', {}), def.id, zisk));
    }
    S.hud.root.classList.add('off');
    this.menu.open('konec', { S, win, text, zaznam: S.odRozkazu && zaznam, watch: S.replaying });
  }
  async toMenu(name = 'hlavni', arg) {
    await this.fade(async () => {
      this.audio?.pause(false);
      this.audio?.music('menu');
      this.session?.dispose();
      this.session = null;
      this.menu.close();
      await this.vzhled();
      await this.E.ground('plane');
      this.stage = new Stage(this);
      this.state = 'menu';
      this.menu.open(name, arg);
      this.stage.frame(0.016);
    });
  }

  /** Samočinná zkouška hotového programu (desktop --smoke): přeskočí do rozjeté bitvy počítačů a vrátí naměřená čísla. */
  async selftest(sec = 8) {
    const err = [],
      on = (e) => err.push(e.message || String(e.reason));
    addEventListener('error', on);
    addEventListener('unhandledrejection', on);
    const players = ['hut', 'priliv'].map((faction, i) => ({
      faction,
      color: i,
      team: i,
      start: i,
      name: `P${i + 1}`,
      diff: 3,
    }));
    await this.begin({ map: 'hraz', players, seed: 5, watch: true, title: 'Zkouška' }, { to: 20 * 60 * 5 });
    let n = 0;
    const t0 = performance.now();
    while (performance.now() - t0 < sec * 1000) {
      await frame();
      n++;
    }
    removeEventListener('error', on);
    removeEventListener('unhandledrejection', on);
    const W = this.session.W,
      V = this.session.V;
    return {
      snimku: n,
      fps: +((n * 1000) / (performance.now() - t0)).toFixed(1),
      gpu: this.E.gpu,
      kresleni: V.stats.calls,
      trojuhelniku: V.stats.tris,
      jednotek: W.units.length,
      staveb: W.builds.length,
      cas: Math.round(W.t),
      ukladani: await this.poz.zkouska().catch((e) => 'chyba: ' + e.message),
      chyby: err,
    };
  }
}
const app = new App();
if (__DEV__) {
  window.app = app;
  window.__B = BUILDINGS;
  app.UNITS = UNITS;
} else window.__dinferno = app;
app.boot().catch((e) => app.fatal('Hru se nepovedlo spustit. Obnov stránku, a když to nepomůže, dej mi vědět.', e));
