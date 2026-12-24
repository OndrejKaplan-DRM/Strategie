// Soupeř: přepady na cizí dělníky a bezpečí těch vlastních.
import { clamp, hyp } from '../core/math.js';

const RYCHLE = ['manta', 'flazolet', 'fuga', 'hejno', 'vzducholod'];

/** Metody třídy AI (this = soupeř). */
export const AiObrana = {
  /** Malý přepad na dělníky: na nejhůř hlídanou vzdálenou základnu a jen jednou za čas, jinak se nájezdníci zbytečně utrácejí. */
  raid(us) {
    const { W } = this;
    if (this.harass.size || W.t < (this.prepadT || 0)) return;
    const fast = us.filter((u) => RYCHLE.includes(u.type) && u.hp > u.hpMax * 0.8).slice(0, 4);
    if (fast.length < 3 || us.length < 10) return;
    const zname = [...this.known.values()],
      kde = zname
        .filter((k) => k.hq)
        .map((h) => {
          const s = W.map.starts[W.players[h.owner].start],
            veze = zname.filter((q) => q.tower && hyp(q.x - h.x, q.z - h.z) < 13).length;
          return { h, skore: veze * 25 - Math.min(60, hyp(h.x - s.x, h.z - s.z)) + this.R() * 20 };
        })
        .sort((a, b) => a.skore - b.skore)[0]?.h,
      t = kde && W.treesNear(kde.x, kde.z, 10)[3];
    if (!t) return;
    this.prepadT = W.t + 80;
    for (const u of fast) this.harass.add(u.id);
    this.cmd(
      fast.map((u) => u.id),
      { t: 'move', x: t.x, z: t.z }
    );
  },
  /** Ozbrojení nepřátelé poblíž místa. */
  utocnici(x, z, r) {
    return this.enemiesNear(x, z, r).filter((q) => q.kind === 'u' && q.def.w && !q.def.worker);
  },
  /** Pár nájezdníků zvládnou dělníci sami: nejvýš tři, kteří chodí po zemi a nepálí plochu, a na každého aspoň tři dělníci. */
  zvladnouSami(e, kolik) {
    return (
      e.length <= 3 && kolik >= e.length * 3 && e.every((q) => !q.def.air && q.def.w.kind !== 'cone' && q.hp < 200)
    );
  },
  workersDefend(v, us) {
    const { W, D } = this;
    if (D.id === 0 || !this.ws.length || W.t < (this.wdT || 0)) return;
    this.wdT = W.t + 1;
    const a = this.defAt,
      near = this.ws.filter((u) => hyp(u.x - a.x, u.z - a.z) < 7),
      e = this.utocnici(a.x, a.z, 8);
    if (!near.length || !e.length) return;
    const my = this.power(us.filter((u) => hyp(u.x - a.x, u.z - a.z) < 14));
    if (my >= v * 0.4 || !this.zvladnouSami(e, near.length)) return;
    this.cmd(
      near.slice(0, e.length * 4).map((u) => u.id),
      { t: 'attack', id: e[0].id }
    );
    this.fled = {
      t: W.t + 5,
      ids: near.map((u) => u.id),
      tree: (W.treesNear(this.home.x, this.home.z, 11)[0] || {}).id,
    };
  },
  /** Dělníci utečou, když mezi ně přijde vojsko: k jiné základně, kde je klid, nebo za centrálu. Po boji se vrátí k práci. */
  ukryj() {
    const { W, D } = this;
    if (!D.id || !this.ws?.length) return;
    const pryc = (this.pryc ||= new Map());
    for (const [id, s] of pryc) {
      const u = W.get(id);
      if (!u) pryc.delete(id);
      if (!u || W.t < s.t) continue;
      if (this.utocnici(s.x, s.z, 13).length) {
        s.t = W.t + 3;
        continue;
      }
      pryc.delete(id);
      const t = W.treesNear(s.x, s.z, 11);
      if (t.length && (u.order.t === 'idle' || u.order.t === 'move' || u.order.t === 'gather'))
        this.cmd([id], { t: 'gather', id: t[id % t.length].id });
    }
    const hq = this.hqs();
    for (const h of hq) {
      const tady = this.ws.filter(
        (u) => !pryc.has(u.id) && ['gather', 'idle'].includes(u.order.t) && hyp(u.x - h.x, u.z - h.z) < 14
      );
      if (tady.length < 2) continue;
      const e = this.utocnici(h.x, h.z, 18);
      if (!e.length || this.zvladnouSami(e, tady.length)) continue;
      const vOhni = tady.filter((u) => e.some((q) => hyp(q.x - u.x, q.z - u.z) < q.def.w.range + 3));
      if (!vOhni.length) continue;
      const ex = e.reduce((s, q) => s + q.x, 0) / e.length,
        ez = e.reduce((s, q) => s + q.z, 0) / e.length,
        l = hyp(h.x - ex, h.z - ez) || 1,
        // jinam jen tehdy, když cesta nevede kolem útočníků
        jinam = hq
          .filter((o) => {
            const d = hyp(o.x - h.x, o.z - h.z);
            return (
              o !== h &&
              o.ready &&
              d < 75 &&
              ((o.x - h.x) * (ex - h.x) + (o.z - h.z) * (ez - h.z)) / d / l < 0.6 &&
              !this.utocnici(o.x, o.z, 15).length
            );
          })
          .sort((a, b) => hyp(a.x - h.x, a.z - h.z) - hyp(b.x - h.x, b.z - h.z))[0],
        loz = jinam ? W.treesNear(jinam.x, jinam.z, 10) : [],
        ids = vOhni.map((u) => u.id);
      if (loz.length) this.cmd(ids, { t: 'gather', id: loz[0].id });
      else
        this.cmd(ids, {
          t: 'move',
          x: clamp(h.x + ((h.x - ex) / l) * 11, 2, W.map.w - 2),
          z: clamp(h.z + ((h.z - ez) / l) * 11, 2, W.map.h - 2),
        });
      for (const id of ids) pryc.set(id, { t: W.t + (loz.length ? 14 : 5), x: h.x, z: h.z });
    }
  },
  onHurt(t, src) {
    if (!src || src.owner === this.p.id) return;
    this.hurtT = this.W.t;
    if (t.def.worker) {
      if (this.W.t - (this.raidT || -99) > 20) {
        this.raids = (this.raids || 0) + 1;
        this.raidT = this.W.t;
        this.raidAt = { x: t.x, z: t.z };
      }
    }
  },
};
