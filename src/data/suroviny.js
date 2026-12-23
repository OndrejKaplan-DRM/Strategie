// Suroviny na jednom místě: jména, barvy, co to je, kde se bere a k čemu je. V simulaci je iridium J a helium-3 R.
export const SUROVINY = {
  iridium: {
    name: 'Iridium',
    ceho: 'iridia',
    ikona: 'ruda',
    barva: '#ff7d5c',
    mapa: '#d2694a', // na malé mapě tlumenější, aby se nepletlo s červeným hráčem
    kde: 'Granátově červené krystaly',
    co: 'Nejodolnější kov, jaký se dá na Dinfernu vytěžit: taje až při 2 446 °C. Jeho sloučeniny červeně žhnou, stejné dělají červenou v displejích.',
    odkud:
      'Lámou ho dělníci z červených krystalů a nosí do hlavní stavby. Na slunci skála praská a odkrývá další, i když je ložisko skoro vytěžené.',
    kcemu: 'Platí se jím každá stavba, každý stroj i tvor.',
  },
  helium: {
    name: 'Helium-3',
    ceho: 'helia',
    ikona: 'voda',
    barva: '#d98bff',
    kde: 'Fialově svítící průduchy',
    co: 'Palivo pro fúzní reaktory. Stoupá z pláště planety spolu s párou a ionizované svítí růžovofialově.',
    odkud:
      'Stačí na fialový průduch postavit jímací stavbu, dělníky už nepotřebuje. V chladu tmy srazí páru a oddělí helium čtyřikrát rychleji než na světle.',
    kcemu: 'Bez něj není výzkum, letci ani těžké stroje.',
  },
};
/** Vysvětlení do bubliny a Kroniky. */
export const popisSuroviny = (k) => {
  const s = SUROVINY[k];
  return `${s.co}<br><b>Odkud:</b> ${s.odkud}<br><b>K čemu:</b> ${s.kcemu}`;
};
