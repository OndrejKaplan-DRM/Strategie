// Portréty jednotek a hlavních staveb pro stránku s hlasy: VEN=<složka> → <id>.webp (druhá barva má číslo na konci)
import { mkdirSync, writeFileSync } from 'node:fs';
const CO = [
  [0, 'kovar nytar topic beran houfnice magnet vzducholod dural vyhen pec brzda'],
  [5, 'topic'],
  [1, 'poustevnik hejno jezovka zelva pistolnice sirena manta nautilus leviatan utes'],
  [4, 'stripek tenor sopran fuga kanon flazolet tesseract kantor requiem klenba'],
];
export default async (p, T) => {
  const ven = process.env.VEN || 'out/hlasy/obr';
  mkdirSync(ven, { recursive: true });
  // cíl ikon má pevnou velikost z prvního použití, portréty chtějí dvojnásobek
  await T.js(
    async (ids) => {
      app.hold = true;
      app.por.rt?.dispose();
      app.por.out?.dispose();
      app.por.rt = null;
      await app.por.b.models.load(ids, () => {});
    },
    [...new Set(CO.flatMap(([, l]) => l.split(' ')))]
  );
  let mala = 0;
  for (const [barva, l] of CO)
    for (const id of l.split(' ')) {
      const u = await T.js(([id, b]) => app.por.snap(id, b, 224), [id, barva]);
      const b = Buffer.from(u.split(',')[1], 'base64');
      if (b.length < 2500) mala++;
      writeFileSync(`${ven}/${id}${barva === 5 ? '5' : ''}.webp`, b);
    }
  T.log(mala ? `CHYBA: ${mala} prázdných portrétů` : 'ok portréty hotové');
};
