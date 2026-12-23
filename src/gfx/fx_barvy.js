// Barvy efektů (lineárně) a drobné pomůcky pro náhodu.
export const R = Math.random,
  rr = (a, b) => a + (b - a) * R(),
  TAU = Math.PI * 2;
// Svítící barvy (jas nad 1 září) …
export const FIRE = [3.6, 1.35, 0.26],
  HOT = [9, 4.4, 1.5],
  WHITE = [3.4, 3.2, 3.1],
  TEAL = [0.16, 1.05, 0.92],
  AQUA = [0.34, 1.15, 1.6],
  ARC = [2.3, 1.9, 3.2],
  VIOLET = [1.2, 0.85, 2.7],
  AMBER = [3, 1.5, 0.3],
  IRID = [0.7, 2.6, 4.2];
// … a barvy hmoty, na kterou teprve dopadá světlo.
export const SMOKE = [0.09, 0.082, 0.078],
  STEAM = [0.74, 0.75, 0.77],
  HEMO = [0.018, 0.1, 0.135],
  VODA = [0.12, 0.19, 0.23],
  SKLO = [0.3, 0.3, 0.36],
  PLECH = [0.12, 0.115, 0.11],
  RUDA = [0.16, 0.62, 0.95]; // úlomky krystalů iridia
export const DUST = [0.34, 0.27, 0.19];
export const PAL = {
  FIRE,
  HOT,
  SMOKE,
  DUST,
  TEAL,
  AQUA,
  ARC,
  WHITE,
  VIOLET,
  AMBER,
  STEAM,
  HEMO,
  VODA,
  SKLO,
  PLECH,
  RUDA,
  IRID,
};
export const dim = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
