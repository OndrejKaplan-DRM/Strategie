// Volná hra s cílem (závod o iridium, jatka, náhlá smrt): úkol a stav v levém horním rohu, hlášení o vedení a věta na konec.
import { DRUHY, poradi } from '../sim/druhy.js';
import { COLORS } from '../data/factions.js';

const tis = (n) => Math.round(n).toLocaleString('cs-CZ'),
  cas = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export class Soutez {
  constructor(S) {
    this.S = S;
    this.D = DRUHY[S.W.opt.druh];
    this.rek = {}; // co už zaznělo
    this.t = 0;
  }
  static pro(S) {
    return !S.mission && DRUHY[S.W.opt.druh]?.ukol ? new Soutez(S) : null;
  }
  jmeno(t) {
    const W = this.S.W;
    if (t.team === this.S.p.team && !this.S.watch) return t.hraci.length > 1 ? 'Tvůj tým' : 'Ty';
    return t.hraci.map((i) => W.players[i].name).join(' a ');
  }
  jednou(k) {
    if (this.rek[k]) return false;
    return (this.rek[k] = true);
  }
  snimek(dt) {
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 0.5;
    const { S, D } = this,
      W = S.W,
      { druh, cil } = W.opt,
      l = [{ text: typeof D.ukol === 'function' ? D.ukol(cil) : D.ukol }],
      por = poradi(W);
    if (druh === 'jatka') {
      const z = Math.max(0, cil * 60 - W.t);
      l.push({ text: z ? `Zbývá ${cas(z)}` : 'Rozhodne další zásah', clock: true });
      for (const [s, t] of [
        [300, 'Do konce zbývá pět minut.'],
        [60, 'Poslední minuta!'],
      ])
        if (z <= s && cil * 60 > s + 30 && this.jednou(s) && z > s - 5) S.hud.msg(t, 'warn');
    }
    for (const t of por)
      l.push({ text: `${this.jmeno(t)}: ${tis(t.skore)}`, c: COLORS[W.players[t.hraci[0]].color].hex });
    if (druh === 'ruda')
      for (const k of [0.5, 0.75, 0.9])
        if (por[0].skore >= cil * k && this.jednou(k) && por[0].skore < cil * (k + 0.05))
          S.hud.msg(
            `${this.jmeno(por[0])}: ${Math.round(k * 100)} % cíle.`,
            por[0].team === S.p.team || S.watch ? 'ok' : 'bad'
          );
    const sig = l.map((q) => q.text).join('|');
    if (sig !== this.sig) {
      this.sig = sig;
      S.hud.objectives(l);
    }
  }
  /** Věta na závěrečnou obrazovku. */
  zaver(vyhra) {
    const { S } = this,
      { druh, cil } = S.W.opt,
      por = poradi(S.W);
    if (druh === 'srdce') return vyhra ? 'Srdce soupeřovy základny padlo.' : 'Tvoje poslední hlavní stavba padla.';
    if (!por.length) return '';
    if (druh === 'ruda')
      return vyhra ? `První jsi natěžil ${tis(cil)} iridia.` : `${tis(cil)} iridia má první ${this.jmeno(por[0])}.`;
    return por.map((t) => `${this.jmeno(t)} ${tis(t.skore)}`).join(', ') + '.';
  }
}
