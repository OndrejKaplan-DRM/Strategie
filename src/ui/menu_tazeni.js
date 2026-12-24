// Nabídka: výběr mise tažení se zadáním, úkoly a náhledem mapy.
import { VSECHNY_MISE, epizoda, hlasyMise, rada } from '../game/missions.js';
import { buildMap } from '../sim/mapgen.js';
import { store } from '../core/settings.js';
import { mapPreview } from './minimap.js';
import { Light } from '../sim/light.js';
import { icon } from './icons.js';
import { el } from './hud.js';
import { seg } from './spolecne.js';

/** Metody třídy Menu (this = nabídka). */
export const MenuTazeni = {
  tazeni(s, sel) {
    this.root.classList.add('full');
    const done = store.get('tazeni', {}),
      a = this.app;
    this.head(s, 'Tažení', () => this.open('hlavni'));
    const g = el('div', 'miss');
    s.append(g);
    const l = el('div', 'mlist scroll'),
      B = el('div', 'brief pan');
    g.append(l, B);
    const L = VSECHNY_MISE,
      open = (i) => {
        const r = rada(L[i]),
          k = r.indexOf(L[i]);
        return k === 0 || done[r[k - 1].id] || done[L[i].id] || a.dev;
      },
      // jméno tiché mise se hráč dozví až na jejím konci
      jmeno = (m) => (m.tise && !done[m.id] ? m.sub : m.name);
    let cur =
      sel ??
      Math.max(
        0,
        L.findIndex((m) => !done[m.id])
      );
    let diff = store.get('tazeniObt', 1),
      cteno = -1;
    // zadání čte vypravěč: samo jen napoprvé po výběru mise, pak na tlačítko
    const cti = () =>
      a.audio?.cti(
        hlasyMise(L[cur]),
        L[cur].brief.map((_, i) => `m${cur + 1}z${i}`)
      );
    const draw = () => {
      l.innerHTML = '';
      L.forEach((m, i) => {
        const e = epizoda(m),
          k = rada(m).indexOf(m);
        if (e && !k) l.append(el('h3', 'epi', `Epizoda ${e.id}: ${e.name}`));
        const b = el(
          'button',
          `mi f-${m.f}${i === cur ? ' on' : ''}${open(i) ? '' : ' lock'}`,
          `<div class="em">${icon(m.f)}</div><div><b>${k + 1}. ${jmeno(m)}</b><span>${m.tise && !done[m.id] ? 'Zadání nepřišlo' : m.sub}</span></div><div class="st">${done[m.id] ? icon('fajfka') : open(i) ? '' : icon('zamek')}</div>`
        );
        b.onclick = () => {
          cur = i;
          a.audio?.ui('klik');
          draw();
        };
        l.append(b);
      });
      const m = L[cur],
        ukoly = m.tise && !done[m.id] ? ['Zjistíš na místě'] : m.goals;
      B.className = `brief pan f-${m.f}`;
      B.innerHTML = `<h2>${jmeno(m)}<button class="cist"${m.brief.length ? '' : ' hidden'} aria-label="Přečíst zadání znovu" title="Přečíst zadání znovu">${icon('zvuk')}</button></h2><div class="scroll" style="flex:1;min-height:0">${m.brief.map((t) => `<p>${t}</p>`).join('')}<div class="mrow"><canvas class="mprev"></canvas><div><h2 style="font-size:1.2em">Úkoly</h2><ul>${ukoly.map((t) => `<li>${t}</li>`).join('')}</ul></div></div></div><div class="opt"><span>Obtížnost</span>${seg(
        [
          [0, 'Lehká'],
          [1, 'Střední'],
          [2, 'Těžká'],
        ],
        diff
      )}</div>`;
      {
        const mp = (this.mm ||= {}),
          q = (mp[m.id] ||= buildMap(structuredClone(m.map)));
        mapPreview(
          q,
          B.querySelector('.mprev'),
          520,
          new Light(q, { ...m.light, lock: m.light.lock ?? null }),
          m.marks
        );
      }
      B.querySelector('.cist').onclick = cti;
      if (cteno !== cur && open(cur)) {
        cteno = cur;
        cti();
      }
      B.querySelector('.seg').onclick = (e) => {
        if (e.target.dataset.v) {
          diff = +e.target.dataset.v;
          store.set('tazeniObt', diff);
          a.audio?.ui('klik');
          draw();
        }
      };
      const bt = el('div', 'btns'),
        go = el('button', 'go', open(cur) ? 'Začít misi' : 'Zamčeno');
      go.disabled = !open(cur);
      go.onclick = () => {
        a.audio?.ui('vyber');
        a.startMission(m.id, diff);
      };
      go.dataset.first = 1;
      bt.append(go);
      if (!open(cur)) bt.append(el('p', 'dd', 'Nejdřív dokonči předchozí misi.'));
      B.append(bt);
    };
    draw();
  },
};
