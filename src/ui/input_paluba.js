// Vojsko dovnitř a ven: bunkry a transportéry. Pravé tlačítko, režimy s výběrem místa a místo srazu. Metody třídy Input (this = vstup).
import { hyp } from '../core/math.js';
import { smiDovnitr } from '../sim/posadka.js';
import { pristani } from '../sim/preprava.js';

const ids = (l) => l.map((u) => u.id);

export const InputPaluba = {
  /** Místo srazu na ložisku pošle dělníky těžit, na vlastním bunkru nebo transportéru nové vojsko dovnitř. */
  sraz(t) {
    return t && (t.kind === 't' || (t.owner === this.S.me && (t.def?.posadka || t.def?.naklad))) ? t.id : 0;
  },
  /** Do bunkrů pošle nejbližší volné pěší stroje, které zrovna nebojují. */
  obsad(bunkry) {
    const { S, W } = this,
      pouzit = new Set();
    for (const b of bunkry) {
      const l = W.units
        .filter(
          (u) =>
            u.owner === S.me && u.def.pesi && !u.def.worker && !pouzit.has(u.id) && u.order.t !== 'nastup' && !u.dead
        )
        .sort((p, q) => hyp(p.x - b.x, p.z - b.z) - hyp(q.x - b.x, q.z - b.z))
        .slice(0, b.def.posadka - b.uv.length);
      for (const u of l) pouzit.add(u.id);
      if (l.length) S.cmdIds(ids(l), { t: 'nastup', id: b.id });
      else S.hud.msg('Nemáš volné Kordity ani Thermity.', 'warn');
    }
  },
  /** Koho by pravé tlačítko poslalo dovnitř: vybrané do bunkru nebo transportéru, nebo transportérem pro stojící vojsko. */
  nastoupi(t, us) {
    if (!t || t.owner !== this.S.me || !us.length) return null;
    if (t.def.posadka)
      return t.ready ? { t: 'nastup', l: us.filter((u) => u.def.pesi && !u.def.worker), id: t.id } : null;
    if (t.def.naklad) return { t: 'nastup', l: us.filter((u) => u !== t && smiDovnitr(t, u)), id: t.id };
    return us.every((u) => u.def.naklad) && smiDovnitr(us[0], t) ? { t: 'naloz', l: us, id: t.id } : null;
  },
  /** Pravé tlačítko nebo ťuknutí na vlastní bunkr, transportér či vojsko. Vrací true, když z toho byl rozkaz k nástupu. */
  paluba(t, us, queue) {
    const r = this.nastoupi(t, us);
    if (!r?.l.length) return false;
    if (this.S.cmdIds(ids(r.l), { t: r.t, id: r.id, queue })) {
      this.V.mark(t.x, t.z, 'move');
      this.S.voice('rozkaz');
    }
    return true;
  },
  /** Naložit: s vojskem ve výběru hned, jinak se vybere jednotka nebo místo. */
  nalozit() {
    const us = this.S.hud.sel;
    if (
      us.some((u) =>
        smiDovnitr(
          us.find((c) => c.def.naklad),
          u
        )
      )
    ) {
      if (this.S.cmd({ t: 'naloz' })) this.S.voice('rozkaz');
    } else this.mode({ t: 'naloz' });
  },
  /** Kliknutí v režimu Naložit nebo Vysadit. Vrací false, když tam vysadit nejde a režim má zůstat zapnutý. */
  naPalubu(m, g, t, queue) {
    const c =
      m.t === 'naloz' && t?.kind === 'u' && t.owner === this.S.me && !t.def.naklad
        ? { t: 'naloz', id: t.id, queue }
        : { t: m.t, x: g.x, z: g.z, queue };
    if (!this.S.cmd(c)) return m.t === 'naloz';
    this.V.mark(t && c.id ? t.x : g.x, t && c.id ? t.z : g.z, 'move');
    this.S.voice(m.t === 'vyloz' ? 'utok' : 'rozkaz'); // u transportérů je „útok“ povel k výsadku
    return true;
  },
  /** Kurzor v režimu Vysadit: zákaz tam, kde pod strojem není kam. */
  kurzorVysadku() {
    if (this.m?.t !== 'vyloz' || this.touch) return;
    const g = this.ground({ clientX: this.mx, clientY: this.my });
    document.body.dataset.cur = pristani(this.W, g.x, g.z) < 0 ? 'ne' : 'target';
  },
};
