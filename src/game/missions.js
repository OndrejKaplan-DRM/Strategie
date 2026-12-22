// Tažení. Skripty misí běží uvnitř simulace (záznam se tak zopakuje přesně), na obraz posílají jen vzkazy.
import { M1 } from './mise/pec.js';
import { M2 } from './mise/svetla.js';
import { M3 } from './mise/ladicky.js';
import { M4 } from './mise/svetlolom.js';

export { Mission } from './mise/skript.js';
export const MISSIONS = [M1, M2, M3, M4];
