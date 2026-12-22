// Kam se ukládají hry: databáze prohlížeče (celé snímky partií po megabajtech). Když ji prohlížeč nedá, drží se hry v paměti
// a do malého úložiště se zapisují jen rozkazy, ze kterých se partie při nahrání znovu odehraje.
import { store } from '../core/settings.js';

const slib = (r) =>
  new Promise((ok, ne) => {
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ne(r.error);
  });
/** Seznam (malé údaje s obrázkem) a data (snímek světa a rozkazy) jsou zvlášť, aby se výpis nenačítal po megabajtech. */
class Databaze {
  constructor(db) {
    this.jmeno = 'databáze';
    this.db = db;
    db.onversionchange = () => db.close();
  }
  async vse() {
    return slib(this.db.transaction('seznam').objectStore('seznam').getAll());
  }
  async nacti(id) {
    return slib(this.db.transaction('data').objectStore('data').get(id));
  }
  /** Kopie dat vznikne hned při volání, svět se pak smí měnit dál. */
  uloz(meta, data) {
    return this.zapis((seznam, d) => {
      seznam.put(meta);
      d.put({ ...data, id: meta.id });
    });
  }
  smaz(ids) {
    return this.zapis((seznam, d) => {
      for (const id of ids) {
        seznam.delete(id);
        d.delete(id);
      }
    });
  }
  zapis(fn) {
    const t = this.db.transaction(['seznam', 'data'], 'readwrite');
    fn(t.objectStore('seznam'), t.objectStore('data'));
    return new Promise((ok, ne) => {
      t.oncomplete = () => ok();
      t.onerror = t.onabort = () => ne(t.error || new Error('zápis se nepovedl'));
    });
  }
}
class Nahradni {
  constructor() {
    this.jmeno = 'paměť';
    this.m = new Map(store.get('pozice', []).map((q) => [q.meta.id, q]));
  }
  async vse() {
    return [...this.m.values()].map((q) => q.meta);
  }
  async nacti(id) {
    return this.m.get(id)?.data;
  }
  async uloz(meta, data) {
    this.m.set(meta.id, structuredClone({ meta, data }));
    this.zapis();
  }
  async smaz(ids) {
    for (const id of ids) this.m.delete(id);
    this.zapis();
  }
  zapis() {
    const l = [...this.m.values()]
      .sort((a, b) => b.meta.at - a.meta.at)
      .map(({ meta, data }) => ({ meta: { ...meta, obr: '' }, data: { log: data.log, kam: data.kam } }));
    while (l.length && !store.set('pozice', l)) l.pop();
  }
}
/** Otevře databázi; do pěti vteřin, jinak náhradní úložiště. */
export async function otevri() {
  try {
    const r = indexedDB.open('dinferno', 1);
    r.onupgradeneeded = () => {
      for (const s of ['seznam', 'data']) r.result.createObjectStore(s, { keyPath: 'id' });
    };
    return new Databaze(
      await Promise.race([
        slib(r),
        new Promise((_, ne) => setTimeout(() => ne(new Error('databáze neodpovídá')), 5000)),
      ])
    );
  } catch {
    return new Nahradni();
  }
}
