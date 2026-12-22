// Setrvačnost těla: rozjezd zvedne příď, brzdění ji skloní, zatáčka nahne, zásah a výstřel cuknou. Tlumená pružina na jednotku.
import { TAU, clamp } from '../core/math.js';

const K = 95, // tuhost
  C = 8.5; // tlumení, asi dva dokmity
/** Zpětný ráz těžkých zbraní (úhlová rychlost). */
const RAZ = { houfnice: 1.1, kanon: 1, vyhen: 0.7, zelva: 0.55, pistolnice: 0.5, nytar: 0.16 };

/** s = stav kreslení jednotky, u = jednotka, sp = rychlost, tr = rychlost otáčení. Výsledek v s.pr (předklon p, náklon r). */
export function pruzeni(s, u, sp, tr, shot, t, dt) {
  const q = (s.pr ||= { p: 0, r: 0, vp: 0, vr: 0, sp, hurt: u.hurtT });
  if (dt <= 0) return q;
  const m = clamp(0.35 + u.r * 0.75, 0.5, 1.7), // čím větší, tím línější
    dv = clamp(sp - q.sp, -3, 3);
  q.sp = sp;
  q.vp -= (dv * 0.2) / m;
  if (shot) q.vp -= (RAZ[u.type] || 0) / m;
  if (u.hurtT > q.hurt + 0.12) {
    const a = (u.hurtT * 977.3 + u.seed * 31) % TAU;
    q.hurt = u.hurtT;
    q.vp += (Math.cos(a) * 0.55) / m;
    q.vr += (Math.sin(a) * 0.75) / m;
  }
  const h = Math.min(dt, 0.05) / 2;
  for (let i = 0; i < 2; i++) {
    q.vp += (-K * q.p - C * q.vp) * h;
    q.vr += (-K * q.r - C * q.vr + (clamp(tr, -4, 4) * sp * 1.1) / m) * h;
    q.p = clamp(q.p + q.vp * h, -0.22, 0.22);
    q.r = clamp(q.r + q.vr * h, -0.22, 0.22);
  }
  return q;
}
