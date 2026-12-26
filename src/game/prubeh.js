// Průběh partie jako krátký text: kdy hráč co postavil a vyzkoumal, kdy na něj kdo zaútočil a jak rostla vojska.
// Na konci úrovně ho zkopíruje tlačítkem a pošle; obtížnost se pak ladí podle člověka, ne jen podle botů.
import { BUILDINGS } from '../data/buildings.js';
import { UNITS } from '../data/units.js';
import { UPGRADES } from '../data/upgrades.js';

const cas = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const OBTIZNOST = ['lehká', 'střední', 'těžká'];
const KLID = 45; // tolik vteřin beze střelby dělí jeden útok na základnu od dalšího

export class Prubeh {
  constructor(od = 0) {
    this.od = od; // partie nahraná z pozice nemá události, které se staly před uložením
    this.stavby = {};
    this.stroje = {};
    this.vyzkum = [];
    this.utoky = [];
    this.posledni = -1e9;
  }
  /** Událost světa; počítají se jen hráčovy. */
  zapis(e, W, ja) {
    if (e.owner !== ja) return;
    if (e.e === 'built') (this.stavby[e.type] ||= []).push(cas(W.t));
    else if (e.e === 'unit') this.stroje[e.type] = (this.stroje[e.type] || 0) + 1;
    else if (e.e === 'research') this.vyzkum.push(`${UPGRADES[e.id].name[W.players[ja].faction]} ${cas(W.t)}`);
    else if (e.e === 'alert' && (e.kind === 'b' || e.worker)) {
      if (W.t - this.posledni > KLID) this.utoky.push(cas(W.t));
      this.posledni = W.t;
    }
  }
  text(S, win) {
    const { W, me, mission } = S,
      p = W.players[me],
      cizi = W.players.filter((q) => !q.neutral && !W.ally(q.id, me)),
      minuty = [];
    p.stat.hist.forEach((h, i) => {
      if (minuty.length * 60 > h.t) return;
      const c = cizi.reduce((s, q) => s + (q.stat.hist[i]?.a || 0), 0);
      minuty.push(`${minuty.length}: ${h.a}/${c}, ${h.w}`);
    });
    const seznam = (o, fn) => Object.entries(o).map(fn).join('; ') || 'nic';
    return [
      `Dinferno ${S.app.version}, ${mission?.def.name || S.title}, ${OBTIZNOST[S.cfg.diff] || ''}, soupeř ${cizi.map((q) => q.name).join(' a ')}`,
      `${win ? 'Výhra' : 'Prohra'} v ${cas(W.t)}${this.od > 5 ? `, zapsáno až od ${cas(this.od)} (nahraná pozice)` : ''}`,
      `Útoky na základnu: ${this.utoky.join(', ') || 'žádné'}`,
      `Stavby: ${seznam(this.stavby, ([id, l]) => `${BUILDINGS[id].name} ${l.join(', ')}`)}`,
      `Stroje: ${seznam(this.stroje, ([id, n]) => `${UNITS[id].name} ${n}`)}`,
      `Výzkum: ${this.vyzkum.join('; ') || 'žádný'}`,
      `Ztraceno ${p.stat.lost}, zničeno ${p.stat.killed}, zbořeno ${p.stat.razed}, iridium ${Math.round(p.stat.J)}, helium ${Math.round(p.stat.R)}`,
      `Po minutách (moje vojsko/soupeř, dělníci): ${minuty.join(' | ')}`,
    ].join('\n');
  }
}
