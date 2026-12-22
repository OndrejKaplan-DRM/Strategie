// Soupeř: drobné odhady (vztah národa ke světlu, medián, cena, rychlost).
/** Kdo má rád světlo (+1) a kdo tmu (-1). */
export const like = (f) => (f === 'chor' ? 1 : f === 'priliv' ? -1 : 0);
export const median = (a) => {
  const s = a.sort((x, y) => x - y);
  return s[s.length >> 1];
};
export const val = (u) => u.def.cost[0] + u.def.cost[1];
export const speedGuess = (u) => u.def.speed;
