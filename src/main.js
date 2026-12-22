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
import { MISSIONS } from './game/missions.js';
import { Stage } from './ui/stage.js';
import { loadEnv } from './gfx/pbr.js';
import { loadFx } from './gfx/particles.js';
import { Menu, LIGHT_OPT } from './ui/menu.js';
import { Audio_ } from './audio/audio.js';
import { el } from './ui/hud.js';
import { ICON_DEFS } from './ui/icons.js';
import { MAPS } from './data/maps.js';
import { UNITS } from './data/units.js';
import { BUILDINGS } from './data/buildings.js';
import { COLORS, FACTIONS, FACTION_IDS } from './data/factions.js';

/** Pravidla hry: záznamy a uložené partie jiných pravidel se nenabízejí, protože by se odehrály jinak. */
const RULES = '2.1.0',
  idle = (ms = 0) => new Promise((r) => setTimeout(r, ms)),
  frame = () => new Promise((r) => requestAnimationFrame(r));
const NAMES = {
  hut: ['Divize Kobalt', 'Závod Omega', 'Sbor Titan', 'Kolona Vanad'],
  priliv: ['Regina Profunda', 'Mare Nigrum', 'Vox Abyssi', 'Umbra Magna'],
  chor: ['Meridian', 'Null Horizon', 'Prime Lattice', 'Silent Theorem'],
};
const when = (d = new Date()) =>
  d.toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });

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
        if (this.state === 'game' && !this.session.ended && !this.session.watch) this.pause();
        if (this.session) this.autosave();
      } else this.audio?.hidden(false);
    });
    addEventListener('pagehide', () => this.autosave());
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
  setting(id) {
    if (!this.quality) return;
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
  startSkirmish(c, watch) {
    const R = Math.random,
      M = MAPS[c.map],
      n = M.players,
      pf = (f) => (FACTIONS[f] ? f : FACTION_IDS[Math.floor(R() * 3)]),
      st = [...Array(n).keys()].sort(() => R() - 0.5),
      free = COLORS.map((_, i) => i).filter((i) => i !== c.color);
    const used = new Set(),
      nm = (f) => {
        const l = NAMES[f].filter((q) => !used.has(q)),
          q = l[Math.floor(R() * l.length)];
        used.add(q);
        return q;
      };
    const f0 = pf(c.f),
      players = [
        { faction: f0, color: c.color, team: 0, start: st[0], human: !watch, name: watch ? nm(f0) : 'Ty', diff: 2 },
      ];
    c.ai.slice(0, n - 1).forEach((q, i) => {
      if (!q.on) return;
      const f = pf(q.f);
      players.push({
        faction: f,
        color: free[i],
        team: q.on === 2 ? 0 : i + 1,
        start: st[i + 1],
        name: nm(f),
        diff: q.d,
      });
    });
    const lo = LIGHT_OPT[c.light],
      light = lo?.k ? { period: M.light.period * lo.k } : lo;
    this.begin({
      map: c.map,
      players,
      light,
      seed: 1 + Math.floor(R() * 1e6),
      watch: !!watch,
      mista: (c.neznamo ?? 2) > 0,
      udalosti: (c.neznamo ?? 2) > 1,
      title: `${M.name}, ${players
        .slice(1)
        .map((p) => p.name)
        .join(' a ')}`,
    });
  }
  startMission(id, diff) {
    this.begin({
      mid: id,
      diff,
      seed: 1 + Math.floor(Math.random() * 1e6),
      title: MISSIONS.find((m) => m.id === id).name,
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
      await idle();
      const S = (this.session = new Session(this, cfg, o));
      this.state = 'game';
      if (o.to && !o.replay)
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
  }
  resume() {
    if (this.state !== 'pause') return;
    this.menu.close();
    this.state = 'game';
    this.last = performance.now();
    this.audio?.pause(false);
  }
  leave() {
    this.autosave();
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
    const id = S.watch ? null : this.save(true);
    this.state = 'end';
    if (S.mission && win && !S.watch) {
      const d = store.get('tazeni', {});
      d[S.mission.def.id] = 1;
      store.set('tazeni', d);
    }
    S.hud.root.classList.add('off');
    this.menu.open('konec', { S, win, text, id, watch: S.replaying });
  }
  async toMenu(name = 'hlavni', arg) {
    await this.fade(async () => {
      this.audio?.pause(false);
      this.audio?.music('menu');
      this.session?.dispose();
      this.session = null;
      this.menu.close();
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
      chyby: err,
    };
  }

  // ── ukládání: záznam rozkazů, partie se z něj přesně zopakuje ──
  saves() {
    const l = store.get('ulozene', []);
    return l.filter((s) => s.v === RULES).sort((a, b) => b.at - a.at);
  }
  save(over = false) {
    const S = this.session;
    if (!S || S.watch || S.W.t < 5) return null;
    const s = {
      id: S.sid,
      v: RULES,
      at: Date.now(),
      when: when(),
      title: S.title,
      f: S.p.faction,
      t: Math.round(S.W.t),
      tick: S.W.tick,
      over,
      cfg: { ...S.cfg },
      log: S.log,
    };
    let l = store.get('ulozene', []).filter((q) => q.id !== s.id && q.v === RULES);
    l.unshift(s);
    l = [...l.filter((q) => !q.over).slice(0, 5), ...l.filter((q) => q.over).slice(0, 5)];
    while (l.length && !store.set('ulozene', l)) l.pop();
    return l.some((q) => q.id === s.id) ? s.id : null;
  }
  autosave() {
    const S = this.session;
    if (S && !S.ended && !S.watch && this.state !== 'end') this.save();
  }
  drop(id) {
    store.set(
      'ulozene',
      store.get('ulozene', []).filter((q) => q.id !== id)
    );
  }
  load(s, replay) {
    this.audio?.ui('vyber');
    this.begin({ ...s.cfg }, { log: s.log, to: s.tick, replay: !!replay, sid: s.id });
  }
}
const app = new App();
if (__DEV__) {
  window.app = app;
  window.__B = BUILDINGS;
  app.UNITS = UNITS;
} else window.__dinferno = app;
app.boot().catch((e) => app.fatal('Hru se nepovedlo spustit. Obnov stránku, a když to nepomůže, dej mi vědět.', e));
