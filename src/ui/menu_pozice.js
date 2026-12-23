// Nabídka: uložení a nahrání hry. Vlevo seznam, vpravo vybraná pozice s obrázkem bojiště a údaji.
import { COLORS, FACTIONS } from '../data/factions.js';
import { DIFFS } from '../sim/ai.js';
import { DRUH, Ukladani } from '../game/ukladani.js';
import { icon } from './icons.js';
import { el } from './hud.js';
import { seg, mmss } from './spolecne.js';
import { proPrst } from './zarizeni.js';

const OBT = ['Lehká', 'Střední', 'Těžká'];
/** „dnes 21:05“, „včera 9:30“, „3. 12. 8:15“ */
function kdy(at) {
  const d = new Date(at),
    den = (q) => new Date(q.getFullYear(), q.getMonth(), q.getDate()).getTime(),
    r = Math.round((den(new Date()) - den(d)) / 864e5),
    h = d.toLocaleTimeString('cs-CZ', { hour: 'numeric', minute: '2-digit' });
  return `${r === 0 ? 'dnes' : r === 1 ? 'včera' : d.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric' })} ${h}`;
}
const cisty = (t) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const obraz = (q) => (q.obr ? `<img src="${q.obr}" alt="">` : `<span class="nic">${icon(q.f)}</span>`);
const obtiznost = (q) =>
  q.cfg.mid
    ? OBT[q.cfg.diff ?? 1]
    : [
        ...new Set(
          q.cfg.players.filter((p) => !p.human && p.team !== q.cfg.players[0].team).map((p) => DIFFS[p.diff ?? 1].name)
        ),
      ].join(', ');

/** Metody třídy Menu (this = nabídka). */
export const MenuPozice = {
  /** ulozit: stránka pro uložení, jinak nahrání; zpet = stránka, kam se vrátit. */
  pozice(s, { ulozit = false, zpet = 'hlavni', zaznamy = false } = {}) {
    const a = this.app,
      P = a.poz;
    this.root.className = `menu full poz f-${a.session?.p.faction || 'none'}`;
    this.head(s, ulozit ? 'Uložit hru' : 'Nahrát hru', () => this.open(zpet));
    const g = el('div', 'pzg'),
      L = el('div', 'pzl'),
      R = el('div', 'pzr pan');
    g.append(L, R);
    s.append(g);
    let cur = null,
      zal = zaznamy;
    const list = el('div', 'mlist scroll');
    const hlaska = (t) => {
      const p = R.querySelector('.hl') || R.appendChild(el('p', 'dd hl'));
      p.textContent = t;
    };
    /** Tlačítko, které se napoprvé jen zeptá. */
    const dvakrat = (b, dotaz, fn) => {
      const puvodni = b.textContent;
      b.onclick = () => {
        a.audio?.ui('klik');
        if (b.dataset.jo) return fn();
        b.dataset.jo = 1;
        b.textContent = dotaz;
        setTimeout(() => {
          delete b.dataset.jo;
          b.textContent = puvodni;
        }, 3500);
      };
    };
    const nahraj = async (q, zaznam) => {
      hlaska('Nahrávám…');
      if (!(await P.nahraj(q, zaznam))) hlaska('Pozice se nedá přečíst. Prohlížeč ji nejspíš smazal.');
    };
    const smaz = async (q) => {
      await P.smaz(q.id);
      cur = null;
      kresli();
    };
    const uloz = async (nazev) => {
      const n = nazev.trim().slice(0, 48);
      if (!n) return hlaska('Napiš jméno pozice.');
      const stara = P.seznam().find((q) => q.typ === 'pozice' && q.nazev === n);
      hlaska('Ukládám…');
      const id = await P.uloz('pozice', n, stara?.id);
      if (!id) return hlaska('Uložit se nepovedlo. Prohlížeč nemá místo nebo ukládání nedovolil.');
      a.resume();
      a.session.hud.msg(`Uloženo: ${n}`, 'ok');
    };
    const radky = () => {
      list.innerHTML = '';
      const l = P.seznam(zal).filter((q) => !ulozit || q.typ === 'pozice');
      if (!l.length)
        list.append(
          el(
            'p',
            'dd',
            ulozit
              ? 'Zatím nemáš žádnou uloženou pozici.'
              : zal
                ? 'Po každé dohrané bitvě tu zůstane záznam, který jde celý přehrát.'
                : 'Zatím tu nic není. Hru uložíš v nabídce pauzy nebo klávesou F5.'
          )
        );
      for (const q of l) {
        const b = el(
          'button',
          `mi pz f-${q.f}${q === cur ? ' on' : ''}`,
          `<div class="ob">${obraz(q)}</div><div><b>${cisty(q.nazev)}</b><span>${DRUH[q.typ] ? DRUH[q.typ] + ', ' : ''}${Ukladani.popis(q)}, ${mmss(q.t)}</span></div><i>${kdy(q.at)}</i>`
        );
        b.onclick = () => {
          a.audio?.ui('klik');
          cur = q;
          for (const x of list.children) x.classList.toggle('on', x === b);
          detail();
        };
        b.ondblclick = () => {
          if (!ulozit) nahraj(q, zal);
        };
        list.append(b);
      }
      return l;
    };
    const udaje = (q) =>
      `<table class="ud"><tr><td>${q.cfg.mid ? 'Mise' : 'Mapa'}</td><td>${Ukladani.popis(q)}</td></tr>
      <tr><td>Hráči</td><td>${(q.hraci || []).map((p) => `<span style="color:${COLORS[p.color].hex}">${p.name}</span> <small>${FACTIONS[p.f].name}${p.zije ? '' : ', poražen'}</small>`).join('<br>')}</td></tr>
      <tr><td>Obtížnost</td><td>${obtiznost(q) || 'bez soupeře'}</td></tr>
      <tr><td>Čas partie</td><td>${mmss(q.t)}</td></tr>
      <tr><td>Uloženo</td><td>${kdy(q.at)}</td></tr></table>`;
    const detail = () => {
      R.innerHTML = '';
      const b = el('div', 'btns');
      const tl = (t, c = 'go alt') => b.appendChild(el('button', c, t));
      if (ulozit) {
        const w = el('div', 'jm', `<label>Jméno pozice<input type="text" maxlength="48" spellcheck="false"></label>`),
          i = w.querySelector('input');
        i.value = cur ? cur.nazev : P.navrh();
        const go = tl('', 'go');
        const stav = () => {
          delete go.dataset.jo;
          go.textContent = P.seznam().some((q) => q.typ === 'pozice' && q.nazev === i.value.trim())
            ? 'Přepsat'
            : 'Uložit';
        };
        i.oninput = stav;
        stav();
        const potvrd = () => {
          a.audio?.ui('klik');
          if (go.textContent === 'Přepsat') {
            go.textContent = 'Opravdu přepsat?';
            return;
          }
          uloz(i.value);
        };
        go.onclick = potvrd;
        i.onkeydown = (e) => {
          e.stopPropagation();
          if (e.key === 'Enter') potvrd();
          else if (e.key === 'Escape') this.back();
        };
        R.append(w);
        if (cur) {
          const z = tl('Smazat');
          dvakrat(z, 'Opravdu smazat?', () => smaz(cur));
          R.append(el('div', 'ob velky', obraz(cur)), el('div', '', udaje(cur)));
        } else
          R.append(
            el(
              'p',
              'dd',
              proPrst('Uloží se celé bojiště, rozkazy i skupiny. Kliknutím na starší pozici v seznamu ji přepíšeš.')
            )
          );
        R.append(b);
        setTimeout(() => i.isConnected && (i.focus(), i.select()), 30);
        return;
      }
      if (!cur) {
        R.append(el('p', 'dd', 'Vyber vlevo, kam se chceš vrátit.'));
        return;
      }
      const q = cur;
      R.append(el('div', 'ob velky', obraz(q)), el('h2', '', cisty(q.nazev)), el('div', '', udaje(q)), b);
      if (!zal) {
        const n = tl('Nahrát', 'go');
        n.dataset.first = 1;
        n.onclick = () => nahraj(q, false);
      }
      if (P.prehratelna(q)) {
        const r = tl(zal ? 'Přehrát' : 'Přehrát průběh', zal ? 'go' : 'go alt');
        r.title = 'Celá partie od začátku s odkrytou mapou.';
        r.onclick = () => nahraj(q, true);
      } else
        b.before(el('p', 'dd', 'Pozice je ze starší verze. Hrát dál jde, jen jednotky mohou mít trochu jiná čísla.'));
      const z = tl('Smazat');
      dvakrat(z, 'Opravdu smazat?', () => smaz(q));
    };
    const kresli = () => {
      const l = radky();
      if (!ulozit && !cur) {
        cur = l[0] || null;
        list.querySelector('.mi')?.classList.add('on');
      }
      detail();
    };
    if (!ulozit) {
      const z = el('div', 'zal'),
        cisla = () => {
          z.innerHTML = seg(
            [
              [0, `Pozice (${P.seznam().length})`],
              [1, `Záznamy (${P.seznam(true).length})`],
            ],
            zal ? 1 : 0
          );
        };
      cisla();
      z.onclick = (e) => {
        if (e.target.dataset.v === undefined) return;
        zal = e.target.dataset.v === '1';
        cur = null;
        a.audio?.ui('klik');
        cisla();
        kresli();
      };
      L.append(z);
    }
    L.append(list);
    kresli();
    // jiné okno mohlo mezitím něco uložit nebo smazat
    P.obnov().then(() => {
      if (this.name !== 'pozice' || !list.isConnected || R.querySelector('input:focus')) return;
      cur = cur && P.get(cur.id);
      kresli();
    });
  },
};
