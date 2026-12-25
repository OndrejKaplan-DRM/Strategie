// Tažení. Skripty misí běží uvnitř simulace (záznam se tak zopakuje přesně), na obraz posílají jen vzkazy.
import { M1 } from './mise/pec.js';
import { M2 } from './mise/svetla.js';
import { M3 } from './mise/ladicky.js';
import { M4 } from './mise/zlom.js';
import { E1A } from './mise/ticho.js';
import { U1 } from './mise/uroven_zakladni.js';
import { U2 } from './mise/uroven_stredni.js';
import { U3 } from './mise/uroven_plna.js';

export { Mission } from './mise/skript.js';
/** Dosavadní tažení. */
export const MISSIONS = [M1, M2, M3, M4];
/** Příběh, který se skládá z nálezů: epizody po misích. Skrytá v nabídce není, dokud Ondřej neschválí scénář. */
export const EPIZODY = [{ id: 1, name: 'Závod Delta', f: 'hut', mise: [E1A], skryta: true }];
/** Úrovně, ve kterých postupně přibývají stavby, stroje a výzkum (docs/UROVNE.md). */
export const UROVNE = [U1, U2, U3];
/** Všechny mise, ať patří kamkoli; hledá se v nich podle jména. */
export const VSECHNY_MISE = [...MISSIONS, ...EPIZODY.flatMap((e) => e.mise), ...UROVNE];
export const mise = (id) => VSECHNY_MISE.find((m) => m.id === id);
export const epizoda = (m) => EPIZODY.find((e) => e.mise.includes(m));
export const jeUroven = (m) => UROVNE.includes(m);
/** Řada, do které mise patří: tažení, její epizoda, nebo úrovně. Odemyká se po jedné. */
export const rada = (m) => epizoda(m)?.mise || (jeUroven(m) ? UROVNE : MISSIONS);
/** Soubor s hlasy mise; epizoda má pro všechny své mise jeden, úrovně jsou bez hlasů. */
export const hlasyMise = (m) =>
  jeUroven(m) ? '' : m.epizoda ? `hlas_e${m.epizoda}` : `hlas_m${MISSIONS.indexOf(m) + 1}`;
