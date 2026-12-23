// Uložené hry: pojmenované pozice, rychlé a samočinné uložení, záznamy dohraných partií a záchrana po pádu.
import { store } from '../core/settings.js';
import { MAPS } from '../data/maps.js';
import { MISSIONS } from './missions.js';
import { sejmi, TVAR } from './snimek.js';
import { otevri } from './uloziste.js';

/** Verze pravidel. Záznam (jen rozkazy) by se za jiných pravidel odehrál jinak, proto se nenabízí; pozice se snímkem platí dál. */
export const RULES = '2.4.0-n1'; // náhled: čísla se ještě ladí, záznamy z něj ostrá 2.4.0 přehrávat nemá
const jde = (q) => q.v === RULES || (q.typ !== 'zaznam' && q.tvar === TVAR);
/** Kolik her jednoho druhu zůstane; ručně uložené se samy nikdy nemažou. */
const STROP = { rychla: 4, auto: 4, zaznam: 12 },
  NOUZE = 45; // po kolika vteřinách se zapíše záchranný záznam
export const DRUH = { pozice: '', rychla: 'Rychlé uložení', auto: 'Samočinné uložení', zaznam: 'Záznam' };
const cas = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export class Ukladani {
  constructor(app) {
    this.app = app;
    this.l = [];
    this.dalsi = 0;
  }
  async start() {
    this.u = await otevri();
    await this.obnov();
    // partie, kterou přerušil pád prohlížeče nebo zavření okna: zbyly z ní rozkazy a z nich se znovu odehraje
    const n = store.get('nouzova', null);
    if (n?.meta?.v === RULES && !this.l.some((q) => q.sid === n.meta.sid && q.tick >= n.meta.tick))
      await this.zapis(n.meta, { log: n.log, kam: n.kam });
    store.del('nouzova');
  }
  /** Zapíše, přečte a smaže malý záznam; vrátí, kam se hry ukládají. */
  async zkouska() {
    const id = 'zkouska';
    await this.u.uloz({ id, v: '' }, { log: [1] });
    const d = await this.u.nacti(id);
    await this.u.smaz([id]);
    return d?.log[0] === 1 ? this.u.jmeno : 'nefunguje';
  }
  async obnov() {
    try {
      this.l = (await this.u.vse()).filter(jde);
    } catch {
      this.l = [];
    }
    this.l.sort((a, b) => b.at - a.at);
  }
  /** Uložené pozice, nebo záznamy dohraných her; nejnovější napřed. */
  seznam(zaznamy = false) {
    return this.l.filter((q) => (q.typ === 'zaznam') === zaznamy);
  }
  get(id) {
    return this.l.find((q) => q.id === id);
  }
  /** Jde partie přehrát od začátku? Jen za stejných pravidel. */
  prehratelna(q) {
    return q.v === RULES;
  }
  /** Návrh jména pro novou pozici. */
  navrh() {
    const S = this.app.session,
      zaklad = `${S.mission ? S.mission.def.name : S.W.map.name} ${cas(S.W.t)}`;
    let n = zaklad;
    for (let i = 2; this.l.some((q) => q.typ === 'pozice' && q.nazev === n); i++) n = `${zaklad} (${i})`;
    return n;
  }
  meta(typ, nazev, id) {
    const S = this.app.session,
      W = S.W;
    return {
      id,
      sid: S.sid,
      typ,
      nazev: nazev || S.title,
      v: S.odRozkazu ? RULES : 'jen snímek',
      at: Date.now(),
      title: S.title,
      f: S.p.faction,
      misto: S.mission ? S.mission.def.name : W.map.name,
      hraci: W.players
        .filter((p) => !p.neutral)
        .map((p) => ({ name: p.name, f: p.faction, color: p.color, team: p.team, zije: p.alive })),
      t: Math.round(W.t),
      tick: W.tick,
      cfg: { ...S.cfg },
      obr: '',
    };
  }
  async zapis(meta, data) {
    try {
      await this.u.uloz(meta, data);
    } catch {
      return null;
    }
    this.l = [meta, ...this.l.filter((q) => q.id !== meta.id)];
    const navic = STROP[meta.typ] ? this.l.filter((q) => q.typ === meta.typ).slice(STROP[meta.typ]) : [];
    if (navic.length) await this.smaz(...navic.map((q) => q.id));
    return meta.id;
  }
  /** Uloží rozehranou partii. Vrátí id, nebo null, když to nejde. */
  async uloz(typ = 'pozice', nazev = '', id = '') {
    const S = this.app.session;
    if (!S?.opened || S.watch || S.W.t < 2 || (typ === 'zaznam' && !S.odRozkazu)) return null;
    const m = this.meta(typ, nazev, id || (typ === 'pozice' ? 'p' + Date.now().toString(36) : `${typ}-${S.sid}`)),
      data = { log: S.log, kam: S.kam() };
    if (typ !== 'zaznam') {
      if (!document.hidden) m.obr = S.obrazek();
      data.stav = sejmi(S.W);
      data.zem = S.V.stopy.stav();
      m.tvar = TVAR;
    }
    return this.zapis(m, data);
  }
  /** Samočinné uložení při pauze, odchodu a skrytí okna. */
  auto() {
    const a = this.app,
      S = a.session;
    if (!S?.opened || S.ended || S.watch || a.state === 'end') return null;
    return this.uloz('auto');
  }
  async rychle() {
    const S = this.app.session,
      ok = await this.uloz('rychla');
    if (S === this.app.session)
      S.hud.msg(ok ? 'Rychle uloženo. F9 se sem vrátí.' : 'Uložit se nepovedlo.', ok ? 'ok' : 'bad');
  }
  rychleZpet() {
    const S = this.app.session,
      m =
        this.l.find((q) => q.typ === 'rychla' && q.sid === S.sid) ||
        this.l.find((q) => q.typ === 'rychla' && q.title === S.title);
    if (m) this.nahraj(m);
    else S.hud.msg('Zatím tu není rychlé uložení. Udělá ho klávesa F5.', 'warn');
  }
  /** Záchranný záznam: jen rozkazy, zapíše se hned a skoro nic nestojí. */
  nouze() {
    const a = this.app,
      S = a.session;
    if (!S?.opened || S.ended || S.watch || S.W.t < 5 || a.state === 'end' || !S.odRozkazu) return;
    store.set('nouzova', { meta: this.meta('auto', '', `auto-${S.sid}`), log: S.log, kam: S.kam() });
  }
  tik(dt) {
    const S = this.app.session,
      snimkem = S && !S.odRozkazu; // z rozkazů by se partie znovu neodehrála, musí se uložit celá; to je dražší, proto řidčeji
    this.dalsi += dt;
    if (this.dalsi < NOUZE * (snimkem ? 4 : 1)) return;
    this.dalsi = 0;
    if (snimkem) this.auto();
    else this.nouze();
  }
  /** Partie skončila: zůstane po ní záznam, rozehrané samočinné uložení už není k čemu. */
  async dohrano() {
    const S = this.app.session,
      sid = S.sid,
      id = await this.uloz('zaznam');
    store.del('nouzova');
    await this.smaz(`auto-${sid}`);
    return id;
  }
  async smaz(...ids) {
    this.l = this.l.filter((q) => !ids.includes(q.id));
    try {
      await this.u.smaz(ids);
    } catch {
      /* zůstane do příštího mazání */
    }
  }
  /** Nahraje pozici, nebo přehraje záznam. Rozehraná partie se předtím sama uloží, takže omylem nejde o nic přijít. */
  async nahraj(m, zaznam = false) {
    const a = this.app,
      odRozkazu = this.prehratelna(m);
    if (a.busy || (zaznam && !odRozkazu)) return false;
    if (a.session && a.session.sid !== m.sid) await this.auto();
    const d = await this.u.nacti(m.id).catch(() => null);
    if (!d) return false;
    a.audio?.ui('vyber');
    if (!odRozkazu) store.del('nouzova'); // patřil předchozí partii a ta je už uložená
    a.begin(
      { ...m.cfg },
      {
        log: d.log,
        to: m.tick,
        stav: zaznam ? null : d.stav,
        kam: d.kam,
        zem: d.zem,
        odRozkazu,
        replay: zaznam,
        // pokračování samočinné pozice je tatáž partie; z ručně uložené se odvíjí nová, aby si navzájem nepřepisovaly uložení
        sid: m.typ === 'auto' ? m.sid : '',
      }
    );
    return true;
  }
  /** Údaje o partii pro nabídku: mise nebo mapa podle nastavení, i když se ve hře mezitím přejmenovala. */
  static popis(m) {
    return m.cfg.mid ? MISSIONS.find((q) => q.id === m.cfg.mid)?.name || m.misto : MAPS[m.cfg.map]?.name || m.misto;
  }
}
