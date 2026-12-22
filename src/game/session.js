// Jedna partie: svět, pohled, ovládání, hlášení a smyčka s pevným krokem.
import { World, DT } from '../sim/world.js';
import { AI, DIFFS } from '../sim/ai.js';
import { buildMap } from '../sim/mapgen.js';
import { MAPS } from '../data/maps.js';
import { UNITS } from '../data/units.js';
import { BUILDINGS, UPGRADES } from '../data/buildings.js';
import { command } from '../sim/commands.js';
import { View } from '../gfx/view.js';
import { Portrait } from '../gfx/portrait.js';
import { Hud } from '../ui/hud.js';
import { Input } from '../ui/input.js';
import { hyp } from '../core/math.js';

export class Session {
  constructor(app, cfg) {
    this.app = app; this.cfg = cfg; this.me = 0; const def = structuredClone(MAPS[cfg.map]), map = buildMap(def); const W = (this.W = new World(map, cfg.players, { seed: cfg.seed ?? 1 + Math.floor(Math.random() * 1e6), light: cfg.light, noEnd: cfg.noEnd, empty: cfg.empty })); this.p = W.players[this.me];
    W.ai = W.players.filter((p) => !p.human && !cfg.players[p.id].noAI).map((p) => new AI(W, p, cfg.players[p.id].diff ?? 1)); this.V = new View(app.E, W, { team: this.p.team, me: this.me, audio: app.audio, particles: app.q.particles, q: app.q }); this.V.shakeK = app.set.get('otresy'); this.hud = new Hud(this); this.input = new Input(this); this.hud.bindInfo(); this.por = new Portrait(app.E); this.V.hook = () => this.drawPortrait(); const hq = W.builds.find((b) => b.owner === this.me && b.def.hq) || W.units.find((u) => u.owner === this.me); if (hq) { this.V.cam.x = hq.x; this.V.cam.z = hq.z + 2; } this.V.cam.d = 58; this.V.cam.td = 36; this.acc = 0; this.paused = false; this.speed = 1; this.lastEv = null; this.lightWas = null; this.vT = {}; this.tipT = 6; this.ended = false; this.time = 0;
    if (cfg.mission) { this.mission = cfg.mission; W.mission = { step: (w) => this.mission.step?.(this, w) }; this.mission.start(this); } this.applySet('*'); W.events.length = 0;
  }
  active() { return this.app.state === 'game' && !this.ended; }
  cmd(c) { return this.cmdIds([...this.V.sel], c); }
  cmdIds(ids, c) { if (this.watch) return false; const r = command(this.W, this.me, ids, c); this.drain(); return r; }
  hint(t) { let h = this.hintE; if (!h) { h = this.hintE = document.createElement('div'); h.className = 'hintl'; this.hud.root.append(h); } h.textContent = t || ''; h.classList.toggle('on', !!t); }
  poor(J) { this.hud.msg(J ? 'Málo jantaru.' : 'Málo rosy.', 'warn'); this.app.audio?.ui('ne'); this.say(J ? 'malojantaru' : 'malorosy', 14); const e = this.hud.root.querySelector(J ? '.rj' : '.rr').parentNode; e.classList.remove('blink'); void e.offsetWidth; e.classList.add('blink'); }
  /** Hlas poradce; every = nejmenší odstup v s. */
  say(id, every = 10) { const n = this.time; if (n - (this.vT[id] ?? -99) < every) return; this.vT[id] = n; this.app.audio?.adviser(this.p.faction, id, this); }
  voice(kind, ids) { const l = (ids || [...this.V.sel]).map((i) => this.W.get(i)).filter((e) => e && e.owner === this.me); if (!l.length) return; const t = this.hud.active() || l[0].type, e = l.find((q) => q.type === t) || l[0]; this.app.audio?.unit(e, kind, this); }
  lastEvent() { if (this.lastEv) this.input.jump({ x: this.lastEv.x, z: this.lastEv.z + 2 }); }
  togglePause() { this.paused = !this.paused; this.app.audio?.ui('klik'); this.hud.banner(this.paused ? 'Pozastaveno' : '', this.paused ? 'Rozkazy můžeš dávat i teď. P pokračuje.' : '', this.paused ? 1e6 : 0); if (!this.paused) { this.hud.big.hidden = true; this.hud.big.dl = 0; } }

  frame(dt) {
    const W = this.W; this.time += dt; if (!this.paused && this.app.state === 'game') { this.acc += Math.min(dt, 0.25) * this.speed; let n = 0; while (this.acc >= DT && n < 6) { W.step(); this.acc -= DT; n++; this.drain(true); } if (n === 6) this.acc = Math.min(this.acc, DT); }
    this.input.update(dt); this.V.frame(this.app.state === 'game' ? dt : dt * 0.35, this.paused ? 1 : this.acc / DT); this.pending = W.events.splice(0); this.drainQ(); this.hud.update(dt); this.ambient(dt); this.por.talk += ((this.app.audio?.talking || 0) - this.por.talk) * Math.min(1, dt * 14); this.preparePortrait(); this.V.render();
  }
  /** Události čte nejdřív pohled (ve V.frame), pak hlášení. */
  drain() { this.evq = this.evq || []; for (const e of this.W.events) if (!e.seen) { e.seen = true; this.evq.push(e); } }
  drainQ() { this.drain(); for (const e of this.pending || []) if (!e.seen) this.evq.push(e); const q = this.evq; this.evq = []; for (const e of q) this.on(e); }
  on(e) {
    const me = this.me, hud = this.hud; if (this.mission) this.mission.on?.(this, e); if (this.app.audio) this.app.audio.game(e, this);
    switch (e.e) {
      case 'msg': if (e.owner === me) { hud.msg(e.text, 'warn'); this.app.audio?.ui('ne'); } break; case 'poor': if (e.owner === me) this.poor(e.J !== false); break; case 'nosup': if (e.owner === me) { hud.msg(`Chybí zázemí. Postav: ${BUILDINGS[this.p.F.supply].name}.`, 'warn'); this.say('zazemi', 12); } break;
      case 'built': if (e.owner === me) { const d = BUILDINGS[e.type]; hud.msg(`${d.name}: hotovo.`, 'ok'); this.lastEv = e; this.say('stavba', 5); if (d.hq) this.V.shakeAt(e.x, e.z, 0.05); } break; case 'research': if (e.owner === me) { hud.msg(`Výzkum dokončen: ${UPGRADES[e.id].name[this.p.faction]}.`, 'ok'); this.lastEv = e; this.say('vyzkum', 3); } break;
      case 'unit': if (e.owner === me) { const u = this.W.get(e.id); if (u && !u.def.worker) { this.app.audio?.unit(u, 'zrozeni', this); if (UNITS[e.type].sup >= 6) hud.banner(UNITS[e.type].name, UNITS[e.type].role, 3); } } break;
      case 'alert': if (e.owner === me) { const near = hyp(e.x - this.V.cam.x, e.z - this.V.cam.z) < 17; this.hud.mm.ping(e.x, e.z); this.lastEv = e; if (!near) { hud.msg(e.kind === 'b' ? 'Útočí na základnu!' : e.worker ? 'Útočí na dělníky!' : 'Vojsko je v boji.', 'bad'); this.say(e.kind === 'b' ? 'zakladna' : e.worker ? 'delnici' : 'boj', 22); } } break;
      case 'defeat': if (e.owner !== me) { hud.msg(`${this.W.players[e.owner].name}: poražen.`, 'ok'); } break; case 'over': if (!this.mission) this.end(e.team === this.p.team); break; default:
    }
  }
  end(win, text) { if (this.ended) return; this.ended = true; this.win = win; this.input.cancel(true); this.app.audio?.finish(win); this.V.sel.clear(); setTimeout(() => this.app.finish(this, win, text), win ? 2600 : 2200); this.hud.banner(win ? 'Vítězství' : 'Porážka', text || (win ? 'Světlo je naše.' : 'Tma se zavřela.'), 1e6); this.V.cam.td = 46; }
  /** Přechody světla a tmy, rady. */
  ambient(dt) {
    const W = this.W, b = W.builds.find((q) => q.owner === this.me && q.def.hq && !q.dead); if (b && W.light.lock === null) { const l = W.light.at(b.x, b.z) > 0.5; if (this.lightWas !== null && l !== this.lightWas) { this.say(l ? 'svetlo' : 'tma', 30); this.hud.msg(l ? 'Nad základnou se rozednívá.' : 'Nad základnou se stmívá.', l ? 'day' : 'night'); } this.lightWas = l; }
    if (!this.app.set.get('napoveda') || this.mission || this.ended) return; this.tipT -= dt; if (this.tipT > 0) return; this.tipT = 1; const p = this.p, F = p.F, done = (this.tipsD ||= {}), tip = (k, t) => { if (done[k]) return false; done[k] = true; this.hud.msg(t, 'tip'); this.tipT = 9; return true; }; const w = p.count[F.worker] || 0;
    if (W.t < 40) tip('w', `Vyber ${BUILDINGS[F.hq].name} a vyráběj dělníky (Q).`); else if (p.supMax - p.supUsed < 3 && p.J > 100) tip('s', `Dochází zázemí. Postav: ${BUILDINGS[F.supply].name} (B, W).`); else if (w >= 9 && !p.done[F.basic] && p.J > 150) tip('b', `Čas na vojsko. Postav: ${BUILDINGS[F.basic].name}.`); else if (w >= 13 && !p.done[F.well]) tip('r', `Rosu sbírá ${BUILDINGS[F.well].name}. Postav ji na pramen.`); else if (p.J > 550 && W.t > 200) tip('j', 'Leží ti jantar. Přidej výrobnu nebo druhou základnu.');
  }
  preparePortrait() { const L = this.hud.L, t = this.hud.porT; this.porOn = !!t; if (!t) { this.por.b.begin(); this.por.b.end(); return; } this.por.setup(t, this.hud.porC, this.time, 'face', L.por.w / L.por.h, { anim: { hp: 1 } }); }
  drawPortrait() { const p = this.hud.L.por; this.por.inset(p.x, p.y, p.w, p.h); }
  applySet(id) { const g = (k) => this.app.set.get(k); this.V.shakeK = g('otresy'); this.speed = g('rychlost') * (this.cfg.speed || 1); this.V.barsAll = g('zdravi') === 'vsechny' ? 'all' : g('zdravi') === 'sel' ? 'sel' : ''; this.V.q.shadows = this.app.q.shadows; this.V.q.flora = this.app.q.flora; this.V.P.k = this.app.q.partK; if (id === 'klavesy' || id === '*') { this.hud.bt.forEach((b) => { b.sig = ''; }); } }
  resize() { this.hud.resize(); }
  dispose() { this.input.dispose(); this.hud.dispose(); this.V.dispose(); document.body.dataset.cur = ''; }
}
export { DIFFS };
