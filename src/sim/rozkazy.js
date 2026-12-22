// Rozkazy jedné jednotky: čekání, zahození, další v řadě a hlídání, že se k cíli opravdu blíží.
export function setIdle(u) {
  u.order = { t: 'idle' };
  u.gx = u.x;
  u.gz = u.z;
  u.dvx = u.dvz = 0;
  u.tgt = 0;
  u.wind = 0;
}
/** Zahodí rozkazy a vrátí zaplacené, ale nezaložené stavby. */
export function dropOrders(W, u) {
  for (const o of [u.order, ...u.queue])
    if (o && o.paid) {
      W.refund(W.players[u.owner], o.paid);
      o.paid = null;
    }
  u.queue.length = 0;
}
/** Přejde na další rozkaz v řadě, nebo zůstane stát. Zaplacená, ale nezaložená stavba se vrátí. */
export function next(W, u) {
  const o = u.order;
  if (o.paid) {
    W.refund(W.players[u.owner], o.paid);
    o.paid = null;
  }
  if (u.queue.length) {
    u.order = u.queue.shift();
    u.navT = 0;
    u.prog = 1e9;
    u.progT = W.t;
    u.tgt = 0;
    u.gs = 0;
  } else setIdle(u);
}
/** Hlídá, jestli se jednotka k cíli blíží. Vrací dobu bez pokroku v s. */
export function stuck(W, u, d) {
  if (d < u.prog - 0.12) {
    u.prog = d;
    u.progT = W.t;
  }
  return W.t - u.progT;
}
export const canFight = (u) => !!u.def.w && !u.charm && u.mute <= 0;
