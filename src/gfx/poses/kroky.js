// Chůze: chodidla drží na zemi, klouby se dopočítají (dvoučlánková inverzní kinematika).
export const { sin, cos, abs, max, min, exp, PI, atan2, acos, sqrt, hypot } = Math;
export const lerp = (a, b, k) => a + (b - a) * k,
  sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x),
  smooth = (a, b, x) => {
    const t = sat((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
/** Zákluz: rychle dozadu, pomalu zpět. */
export const zakluz = (k, r = 6) => (k < 0 ? 0 : k < 0.06 ? k / 0.06 : exp(-(k - 0.06) * r));
/** Úder: nápřah do z, dopad v u, návrat. Vrací −1 (napřaženo) … 1 (dopad). */
export const uder = (k, z = 0.3, u = 0.45) =>
  k < 0 ? 0 : k < z ? -smooth(0, z, k) : k < u ? -1 + 2 * smooth(z, u, k) : 1 - smooth(u, 1, k);
const F = { z: 0, y: 0 };
/** Dráha chodidla: opora jede rovně dozadu, švih obloukem dopředu. */
export function draha(w, S, lift, op = 0.58) {
  let t = w / (2 * PI);
  t -= Math.floor(t);
  if (t < op) {
    F.z = S * (1 - (2 * t) / op);
    F.y = 0;
  } else {
    const u = (t - op) / (1 - op),
      q = u * u * (3 - 2 * u);
    F.z = -S + 2 * S * q;
    F.y = lift * sin(PI * u);
  }
  return F;
}
/** Dvě nohy strojní zbroje: st stehno, ho holeň, H výška kyčle nad kotníkem, kn 1 koleno dopředu, −1 dozadu. */
export function noha2(P, st, ho, L1, L2, H, z, y, kn = 1, rz = 0, out = 0) {
  const ty = -H + y,
    d = min(max(hypot(z, ty), abs(L1 - L2) + 0.01), L1 + L2 - 0.003),
    al = atan2(z, -ty),
    be = acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)),
    ga = PI - acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2));
  P.j(st, -(al + be * kn), out, rz);
  P.j(ho, ga * kn);
}
/** Chůze po dvou včetně pohupování trupu. o: { p: [stehno, holeň] vpravo, l: vlevo, L1, L2, H, S, lift } */
export function chuze2(P, a, o) {
  const v = a.v,
    S = o.S * v,
    d = draha(a.w, S, o.lift * v),
    z0 = d.z,
    y0 = d.y;
  noha2(P, o.p[0], o.p[1], o.L1, o.L2, o.H - o.drop * v, z0, y0, o.kn ?? 1, 0, -(o.out || 0));
  const e = draha(a.w + PI, S, o.lift * v);
  noha2(P, o.l[0], o.l[1], o.L1, o.L2, o.H - o.drop * v, e.z, e.y, o.kn ?? 1, 0, o.out || 0);
}
/**
 * Noha do boku (krab, kreveta, kráčející pec). i = [stehno, holeň, (chodidlo)], ps směr nohy, r1,y1 klidové koleno, r2,y2 klidové chodidlo od kyčle,
 * dz posun chodidla ve směru chůze, dy zdvih.
 */
export function nohaB(P, i, ps, r1, y1, r2, y2, dz, dy, body = 0) {
  const s = sin(ps),
    c = cos(ps),
    dr = dz * c,
    ry = (-dz * s) / max(0.2, r2),
    L1 = hypot(r1, y1),
    L2 = hypot(r2 - r1, y2 - y1),
    tr = r2 + dr,
    ty = y2 + dy - body,
    d = min(max(hypot(tr, ty), abs(L1 - L2) + 0.01), L1 + L2 - 0.003),
    a1 = atan2(ty, tr) + acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)),
    D1 = a1 - atan2(y1, r1),
    q = d / hypot(tr, ty),
    s1 = atan2(ty * q - L1 * sin(a1), tr * q - L1 * cos(a1)),
    D2 = s1 - atan2(y2 - y1, r2 - r1) - D1;
  P.osa(i[0], -c, 0, s, D1, ry);
  P.osa(i[1], -c, 0, s, D2);
  if (i.length > 2) P.osa(i[2], -c, 0, s, -(D1 + D2));
}
/** Kontrolky obsazených míst v bunkru a na palubě: co je volné, to nesvítí. */
export const svetla = (P, B, a, n = 8) => {
  for (let i = 0; i < n; i++) P.j(B['sv' + i], 0, 0, 0, i < (a.uv || 0) ? 1 + 0.04 * sin(a.T * 5 + i) : 0.001);
};
