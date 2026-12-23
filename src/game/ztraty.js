// Hlášení ztrát: kdo padl a kde. Ztráty těsně po sobě se sečtou do jedné zprávy, místo zůstane pár vteřin křížkem na malé mapě.
import { UNITS } from '../data/units.js';
import { BUILDINGS } from '../data/buildings.js';

const KLID = 0.55, // po tolika vteřinách bez další ztráty se zpráva vypíše
  NEJDEL = 2.2, // a nejpozději po tolika od první
  HLAS = 9; // hlas poradce nejvýš jednou za tolik vteřin

export class Ztraty {
  constructor(S) {
    this.S = S;
    this.davka = null;
  }
  /** Padla jednotka nebo stavba hráče. */
  padl(e) {
    const { S } = this,
      stavba = e.kind === 'b',
      d = stavba ? BUILDINGS[e.type] : UNITS[e.type];
    S.hud.mm.ztrata(e.x, e.z, stavba);
    S.lastEv = e;
    if (stavba) {
      S.hud.msg(`Stavba zničena: ${d.name}`, 'bad', 5, e);
      S.say('ztrataStavby', HLAS);
      return;
    }
    const D = (this.davka ||= { kusy: new Map(), od: S.time, t: 0, delnici: 0 });
    D.kusy.set(d.name, (D.kusy.get(d.name) || 0) + 1);
    D.t = S.time;
    D.e = e;
    if (d.worker) D.delnici++;
    S.say('ztrata', HLAS);
  }
  snimek() {
    const D = this.davka,
      t = this.S.time;
    if (!D || (t - D.t < KLID && t - D.od < NEJDEL)) return;
    this.davka = null;
    const l = [...D.kusy].sort((a, b) => b[1] - a[1]),
      n = l.reduce((s, q) => s + q[1], 0);
    this.S.hud.msg(
      n === 1
        ? `${D.delnici ? 'Dělník ztracen' : 'Jednotka ztracena'}: ${l[0][0]}`
        : `Ztráty: ${l.map(([k, m]) => `${m}× ${k}`).join(', ')}`,
      'bad',
      4.5,
      D.e
    );
  }
}
