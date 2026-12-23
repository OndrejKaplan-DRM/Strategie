// Místa na mapě, která chvíli působí: hořící zem, nulové pole, paprsek kolosu, mlha a oko radaru.
import { hyp } from '../core/math.js';
import { edgeDist } from './cile.js';
import { foe, hurt } from './combat.js';

/** Krok všech zón: ubere čas, zraní nebo umlčí, prošlé uklidí. */
export function stepZony(W, dt) {
  for (const z of W.zones) {
    z.time -= dt;
    if (z.time <= 0) {
      z.done = true;
      continue;
    }
    if (z.t === 'fire' && W.tick % 5 === 0)
      W.near(z.x, z.z, z.r, (e) => {
        if (foe(W, z, e) && !(e.kind === 'u' && e.def.air) && edgeDist({ x: z.x, z: z.z, r: 0, kind: 'z' }, e) < z.r)
          hurt(W, e, z.dps * 0.25 + 0.25 * (e.def.armor || 0), W.ents.get(z.src) || z, { fire: 1 });
      });
    if (z.t === 'silence')
      W.near(z.x, z.z, z.r, (e) => {
        // tvorové Benthosu mají nervové uzly v každém údu: nulové pole je vyřadí jen na polovinu doby
        if (e.kind === 'u' && e.def.tags.includes('tvor') && z.time < z.total / 2) return;
        if (foe(W, z, e) && hyp(e.x - z.x, e.z - z.z) < z.r + e.r * 0.5) {
          e.mute = 0.15;
          e.wind = 0;
        }
      });
    if (z.t === 'finale') {
      const k = 1 - z.time / z.total;
      z.x = z.x0 + (z.x1 - z.x0) * k;
      z.z = z.z0 + (z.z1 - z.z0) * k;
      const s = W.get(z.src);
      if (!s || s.mute > 0) {
        z.done = true;
        continue;
      }
      s.dvx = s.dvz = 0;
      s.vx *= 0.8;
      s.vz *= 0.8;
      s.atkT = W.t;
      if (W.tick % 3 === 0)
        W.near(z.x, z.z, z.r, (e) => {
          if (foe(W, z, e) && !(e.kind === 'u' && e.def.air) && edgeDist({ x: z.x, z: z.z, r: 0, kind: 'z' }, e) < z.r)
            hurt(W, e, z.dps * 0.15, s, { pure: 1 });
        });
    }
  }
  if (W.zones.some((z) => z.done)) W.zones = W.zones.filter((z) => !z.done);
}
