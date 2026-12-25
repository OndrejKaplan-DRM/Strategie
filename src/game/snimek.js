// Snímek partie: celý stav simulace jako prostá data. Uložená hra se díky němu otevře hned a nemusí se od začátku přehrávat.
// Co je v datech hry (jednotky, stavby, národy) nebo co vznikne vždy stejně (mapa), se neukládá, jen se na to odkáže.
import { World } from '../sim/world.js';
import { AI } from '../sim/ai.js';
import { Nav } from '../sim/nav.js';
import { Fog } from '../sim/fog.js';
import { Light } from '../sim/light.js';
import { UNITS } from '../data/units.js';
import { ABILITIES } from '../data/schopnosti.js';
import { BUILDINGS } from '../data/buildings.js';
import { UPGRADES } from '../data/upgrades.js';
import { FACTIONS } from '../data/factions.js';
import { rng } from '../core/math.js';
import { VSECHNY_MISE, Mission } from './missions.js';

const TRIDY = { World, AI, Nav, Fog, Light, Mission },
  JMENA = new Map(Object.entries(TRIDY).map(([k, t]) => [t, k])),
  TABULKY = {
    u: UNITS,
    s: BUILDINGS,
    v: UPGRADES,
    n: FACTIONS,
    a: ABILITIES,
    m: Object.fromEntries(VSECHNY_MISE.map((m) => [m.id, m])),
  },
  ODKAZ = new Map();
for (const t in TABULKY) for (const k in TABULKY[t]) ODKAZ.set(TABULKY[t][k], `${t}:${k}`);

/** Udělá z libovolného stavu kopii bez tříd a funkcí. Společné a kruhové odkazy zůstanou společné. */
function sbal(koren, mapa, sezeni) {
  const memo = new Map(),
    z = (v) => {
      if (typeof v === 'function') {
        if (v.state) return { $r: v.state() };
        throw new Error('ve stavu partie je funkce');
      }
      if (v === null || typeof v !== 'object') return v;
      if (v === mapa) return { $m: 1 };
      if (v === sezeni) return { $s: 1 };
      const s = ODKAZ.get(v);
      if (s) return { $o: s };
      if (memo.has(v)) return memo.get(v);
      let o;
      if (ArrayBuffer.isView(v)) {
        memo.set(v, (o = v.slice()));
      } else if (Array.isArray(v)) {
        memo.set(v, (o = new Array(v.length)));
        for (let i = 0; i < v.length; i++) o[i] = z(v[i]);
      } else if (v instanceof Map) {
        memo.set(v, (o = new Map()));
        for (const [k, x] of v) o.set(z(k), z(x));
      } else if (v instanceof Set) {
        memo.set(v, (o = new Set()));
        for (const x of v) o.add(z(x));
      } else {
        memo.set(v, (o = {}));
        const t = v.constructor;
        if (t && t !== Object) {
          if (!JMENA.has(t)) throw new Error('neznámý druh objektu ' + t.name);
          o.$c = JMENA.get(t);
        }
        for (const k of Object.keys(v)) o[k] = z(v[k]);
      }
      return o;
    };
  return z(koren);
}
/** Opak: vrátí třídy, náhodu a odkazy do dat hry. */
function rozbal(koren, mapa, sezeni) {
  const memo = new Map(),
    z = (v) => {
      if (v === null || typeof v !== 'object') return v;
      if (memo.has(v)) return memo.get(v);
      let o;
      if (ArrayBuffer.isView(v)) {
        memo.set(v, (o = v.slice()));
      } else if (Array.isArray(v)) {
        memo.set(v, (o = new Array(v.length)));
        for (let i = 0; i < v.length; i++) o[i] = z(v[i]);
      } else if (v instanceof Map) {
        memo.set(v, (o = new Map()));
        for (const [k, x] of v) o.set(z(k), z(x));
      } else if (v instanceof Set) {
        memo.set(v, (o = new Set()));
        for (const x of v) o.add(z(x));
      } else if (v.$m) return mapa;
      else if (v.$s) return sezeni;
      else if (v.$o) {
        const [t, k] = v.$o.split(':');
        if (!TABULKY[t]?.[k]) throw new Error('chybí ' + v.$o);
        return TABULKY[t][k];
      } else if ('$r' in v) {
        memo.set(v, (o = rng(0)));
        o.set(v.$r);
      } else {
        memo.set(v, (o = v.$c ? Object.create(TRIDY[v.$c].prototype) : {}));
        for (const k of Object.keys(v)) if (k !== '$c') o[k] = z(v[k]);
      }
      return o;
    };
  return z(koren);
}
/**
 * Číslo tvaru snímku. Zvýšit, jen když starý snímek nejde oživit (svět má nové povinné pole, něco se přejmenovalo). Změna čísel
 * jednotek ho nemění, takže pozice hráčů přežijí i ladění rovnováhy.
 */
export const TVAR = 1;
/** Stav světa k uložení, i s rozepsaným dějem mise. */
export const sejmi = (W) => sbal(W, W.map, W.mission?.S || null);
/** Svět ze snímku; mapa a sezení jsou ty, které si nová partie právě postavila. */
export function ozivni(stav, mapa, sezeni = null) {
  const W = rozbal(stav, mapa, sezeni);
  W.uvnitr ||= []; // pozice z dob, kdy nebyly bunkry
  W.stada ||= []; // a kdy na mapách nežila zvěř
  return W;
}
