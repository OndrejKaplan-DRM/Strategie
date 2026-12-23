// Rady začátečníkům: co chybí v rozjezdu a jednou za život i triky, na které se nedá přijít samo.
import { BUILDINGS } from '../data/buildings.js';
import { UNITS } from '../data/units.js';
import { store } from '../core/settings.js';

/** Čtvrtý pád názvů staveb do rad. */
const ACC = {
  pec: 'Konvertor',
  kotelna: 'Energoblok',
  jimka: 'Kondenzátor',
  kovarna: 'Arzenál',
  valcovna: 'Kombinát',
  dok: 'Aerodok',
  rysovna: 'Blok VX',
  baterie: 'Bastion',
  kasemata: 'Kasematu',
  utes: 'Acroporu',
  polyp: 'Tubularii',
  vak: 'Physalii',
  lihen: 'Nidus',
  hlubina: 'Charybdis',
  vir: 'Turritellu',
  perlorodka: 'Tridacnu',
  sasanka: 'Actinii',
  klenba: 'Deepcore',
  majak: 'Daystar',
  kalich: 'Cryowell',
  zkusebna: 'Threshold',
  kur: 'Resonance Core',
  rozeta: 'Aperture',
  ladirna: 'Diamond Anvil',
  cocka: 'Focal Array',
};
/** Jednou za chvíli vybere nejvýš jednu radu; S = partie. */
export function rady(S, dt) {
  if (!S.app.set.get('napoveda') || S.mission || S.ended) return;
  S.tipT -= dt;
  if (S.tipT > 0) return;
  S.tipT = 1;
  const { W, p } = S,
    F = p.F,
    done = (S.tipsD ||= {}),
    w = p.count[F.worker] || 0,
    tip = (k, t) => {
      if (done[k]) return false;
      done[k] = true;
      S.hud.msg(t, 'tip', 7);
      S.tipT = 10;
      return true;
    };
  if (W.t < 40 && w < 8) tip('w', `Vyber stavbu ${BUILDINGS[F.hq].name} (H) a vyráběj dělníky (Q).`);
  else if (p.supMax - p.supUsed < 3 && p.supMax < p.cap)
    tip('s', `Dochází zázemí. Postav ${ACC[F.supply]}: B a pak W.`);
  else if (w >= 9 && !p.done[F.basic] && p.J > 150) tip('b', `Čas na vojsko. Postav ${ACC[F.basic]}.`);
  else if (w >= 13 && !p.done[F.well])
    tip('r', `Helium-3 jímá ${BUILDINGS[F.well].name}. Postav ${ACC[F.well]} na fialově svítící průduch.`);
  else if (p.J > 600 && W.t > 200) tip('j', 'Leží ti iridium. Přidej výrobnu nebo druhou základnu.');
  else
    // tyhle stačí jednou za život
    for (const [k, od, t, kdy] of [
      ['alt', 90, 'Levý Alt nebo tlačítko s okem na chvíli ukáže síť polí, dostřel a dohled všech jednotek.'],
      ['ulozit', 200, 'Klávesa F5 hru rychle uloží, F9 se k ní vrátí. Pojmenované pozice jsou v nabídce pod Esc.'],
      [
        'bunkr',
        150,
        'Útok na základnu zdrží Kasemata. Vejdou se do ní čtyři pěší a nic je netrefí, dokud stojí.',
        'kovarna',
      ],
      ['radar', 60, 'Blok VX má radar: jednou za minutu ukáže kus mapy kdekoli, i to, co v něm číhá.', 'rysovna'],
      [
        'zver',
        4,
        'Poblíž se pase krotké zvíře. Pošli k němu dělníka pravým tlačítkem: přivykne a začne ti nosit iridium.',
        () => S.V.vidimKrotke(),
      ],
      [
        'transport',
        60,
        `${BUILDINGS[F.air].name} vyrábí i transportér ${UNITS[F.nosic].name}. Pošli do něj vojsko pravým tlačítkem a vysaď ho nepříteli za zády.`,
        F.air,
      ],
    ]) {
      const videl = store.get('rady', {});
      if (W.t > od && !videl[k] && (!kdy || (kdy.call ? kdy() : p.done[kdy])) && tip(k, t)) {
        store.set('rady', { ...videl, [k]: 1 });
        break;
      }
    }
}
