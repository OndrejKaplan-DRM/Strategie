// Hlášení o zahalených místech a událostech: nápis, tečka na minimapě, věta poradce.
import { UNITS } from '../data/units.js';
import { store } from '../core/settings.js';
import { hyp } from '../core/math.js';

const JANTAR = '#ffb040',
  MODRA = '#7fd8ff',
  HLINA = '#d9c9a0';
const UDALOST = {
  meteor: () => ['Padá meteorit', 'Dopad za 14 s. Kolem středu zabíjí, potom zůstanou krystaly iridia.'],
  vypadek: (e) =>
    e.v
      ? ['Zrcadla se stočila k zemi', 'Příštích 26 s je všude plné světlo.']
      : ['Zrcadla zhasla', 'Příštích 26 s je všude tma.'],
  boure: () => ['Písečná bouře', 'Příštích 38 s vidí všichni jen zblízka.'],
};
const MISTO = {
  vysilac: ['Starý vysílač odpověděl. Na 25 s vidíš základny soupeřů.', 'ok'],
  zrcadlo: ['Úlomek zrcadla. Tady už bude světlo pořád.', 'ok'],
  past: ['Zaminované místo! Pryč odtud!', 'bad'],
};

/** Zapíše do Kroniky, co hráč potkal poprvé. */
function objev(S, k) {
  const O = store.get('objevy', {});
  if (O[k] || S.watch) return;
  O[k] = 1;
  store.set('objevy', O);
  S.hud.msg('Nový záznam v Kronice.', '');
}
/** Nepřítel vysadil vojsko u hráčovy stavby: hláška, značka a hlas poradce, nejvýš jednou za 25 vteřin. */
function vysadek(S, e) {
  const { W, me, p } = S;
  if (e.owner === me || W.ally(e.owner, me) || !W.ents.get(e.b)?.def.naklad || W.t < (S.vysT || 0)) return;
  if (!W.fog.seesCell(p.team, e.x, e.z)) return;
  if (!W.builds.some((b) => !b.dead && b.owner === me && hyp(b.x - e.x, b.z - e.z) < 16)) return;
  S.vysT = W.t + 25;
  S.lastEv = e;
  S.hud.msg('Nepřítel vysazuje u základny!', 'bad', 4, e);
  S.hud.mm.ping(e.x, e.z);
  S.hud.lista.nova = true;
  S.say('vysadek', 20);
}
/** Plachý houf utíká: kdo má poblíž stavbu, dozví se to, i když nevidí před kým. Vlastní vojsko poplach nedělá. */
function splaseno(S, e) {
  const { W, me } = S;
  if (e.by < 0 || W.ally(e.by, me) || W.t < (S.houfT || 0)) return;
  if (!W.builds.some((b) => !b.dead && b.owner === me && hyp(b.x - e.x, b.z - e.z) < 26)) return;
  S.houfT = W.t + 30;
  S.lastEv = e;
  S.hud.msg('Něco vyplašilo zvěř poblíž základny.', 'warn', 4, e);
  S.hud.mm.ping(e.x, e.z, HLINA);
  S.V.fx.snd('houf', e.x, e.z, 0.9); // je slyšet, i když na ni nevidíš
}
/** Krotké zvíře si zvyklo na hráče, nebo mu ho odvedl soupeř. */
function privyklo(S, e) {
  const { me, hud } = S,
    n = UNITS[e.t].name;
  if (e.owner === me) {
    if (S.W.t < (S.krotT || 0)) return;
    S.krotT = S.W.t + 20;
    hud.msg(`${n} přivykl. Bude se pást u tvých ložisek a nosit iridium.`, 'ok', 5, e);
    objev(S, 'zver');
  } else if (e.byl === me) {
    hud.msg(`${n} odešel za soupeřem.`, 'warn', 4, e);
    hud.mm.ping(e.x, e.z);
  }
}
/** Zpracuje událost světa; S = partie. */
export function zpravaSveta(S, e) {
  const { hud, me, W } = S;
  switch (e.e) {
    case 'udalost': {
      const [a, b] = UDALOST[e.k](e);
      hud.banner(a, b, 5);
      objev(S, e.k);
      S.say('anomalie', 1);
      if (e.k === 'meteor') {
        hud.mm.ping(e.x, e.z, JANTAR);
        hud.mm.ping(e.x, e.z, JANTAR);
        S.lastEv = e;
      }
      return true;
    }
    case 'dopad':
      hud.msg('Meteorit dopadl. Zbyly po něm krystaly iridia.', 'ok');
      hud.mm.ping(e.x, e.z, JANTAR);
      S.lastEv = e;
      return true;
    case 'misto':
      if (e.owner !== me) return true;
      S.lastEv = e;
      objev(S, e.k);
      hud.mm.ping(e.x, e.z, MODRA);
      if (e.k === 'hnizdo') {
        hud.banner('Hnízdo', 'Probudil se Prastarý. Když padne, zásoby z hnízda jsou tvoje.', 4.5);
        S.say('strazce', 1);
      } else if (MISTO[e.k]) {
        hud.msg(...MISTO[e.k]);
        S.say('anomalie', 1);
      }
      return true;
    case 'nalez':
      if (e.owner !== me) return true;
      hud.msg(
        e.type
          ? `Opuštěné místo skrývalo spící ${UNITS[e.type].name}. Je tvoje.`
          : `${e.k === 'hnizdo' ? 'Hnízdo je vyčištěné' : 'Opuštěný sklad'}: +${e.J} iridia, +${e.R} helia.`,
        'ok'
      );
      hud.mm.ping(e.x, e.z, MODRA);
      S.say('nalez', 1);
      return true;
    case 'splaseno':
      splaseno(S, e);
      return true;
    case 'privyklo':
      privyklo(S, e);
      return true;
    case 'dravec':
      if (e.owner !== me || W.t < (S.dravT || 0)) return true;
      S.dravT = W.t + 30;
      S.lastEv = e;
      hud.msg(`${UNITS[e.t].name} brání své území.`, 'warn', 4, e);
      hud.mm.ping(e.x, e.z);
      objev(S, 'zver');
      return true;
    case 'dar':
      if (e.owner === me && e.lov && e.J >= 40) hud.msg(`Dravec skolen: +${e.J} iridia.`, 'ok');
      return true;
    case 'vystup':
      vysadek(S, e);
      return false; // o vlastní výstup se stará partie sama
    default:
      return false;
  }
}
/** Jednou za sekundu: první pohled na mlhu a nepřátelské vojsko, které míří k základně. */
export function strazSveta(S) {
  const { W, V, me, hud } = S,
    zn = V.mlhy.m || [];
  S.mlhaZ ||= new Set();
  for (const q of zn)
    if (q.znam && !q.m.open && !S.mlhaZ.has(q.m.id)) {
      S.mlhaZ.add(q.m.id);
      if (S.mlhaZ.size > 2 || W.t < 5) continue;
      hud.msg('Zahalené místo: pošli dovnitř vojsko.', '');
      hud.mm.ping(q.m.x, q.m.z, MODRA);
      S.say('anomalie', 30);
    }
  // vojsko, které se blíží: aspoň pět bojových kusů do 26 polí od hlavní stavby
  const B = W.builds.filter((b) => b.owner === me && !b.dead && b.def.hq),
    T = W.players[me].team;
  let n = 0;
  for (const u of W.units)
    if (
      !u.dead &&
      u.def.sup &&
      !u.def.worker &&
      W.players[u.owner].team !== T &&
      !W.players[u.owner].neutral &&
      W.fog.sees(T, u) &&
      B.some((b) => hyp(b.x - u.x, b.z - u.z) < 26)
    )
      n++;
  S.hrozba = n;
  if (n >= 5) S.say('blizko', 45);
}
