// Kvalita obrazu: předvolby a automatické rozlišení podle skutečné délky snímků.
import { store } from '../core/settings.js';
const STEPS = [1, 0.92, 0.84, 0.76, 0.68, 0.6, 0.52];
const PRE = {
  usporna: { cap: 1, lo: 5, hi: 3, shadows: true, sh: 1024, flora: false, partK: 0.4, aa: 0 },
  vyvazena: { cap: 1.25, lo: 6, hi: 1, shadows: true, sh: 2048, flora: true, partK: 0.8, aa: 1 },
  plna: { cap: 2, lo: 0, hi: 0, shadows: true, sh: 3072, flora: true, partK: 1, aa: 1 },
  auto: { cap: 1.5, lo: 6, hi: 0, shadows: true, sh: 2048, flora: true, partK: 1, aa: 1 },
};
export class Quality {
  constructor(app) {
    this.app = app;
    this.t = [];
    this.cpu = [];
    this.i = 0;
    this.hold = 3;
    this.fail = 0;
    this.goodT = 0;
    this.weak = /intel|hd graphics|uhd|iris|mali|adreno|swiftshader|llvmpipe|basic render/i.test(app.E.gpu);
    this.drop = 0;
    this.slow = 0;
    this.fps = 60;
    const s = store.get('vykon', null);
    if (s && s.gpu === app.E.gpu && s.i > 0) this.i = s.i;
    this.apply();
  }
  /** Zapamatuje zjištěné rozlišení, ať příští spuštění nezačíná trháním. */
  keep() {
    store.set('vykon', { gpu: this.app.E.gpu, i: this.i });
  }
  apply() {
    const g = (k) => this.app.set.get(k),
      p = PRE[g('kvalita')] || PRE.auto,
      a = this.app,
      soft = this.drop;
    this.p = p;
    this.i = Math.max(p.hi, Math.min(p.lo, this.i || (g('kvalita') === 'auto' && this.weak ? 1 : p.hi)));
    this.cap = p === PRE.auto && this.weak ? 1.25 : p.cap;
    a.q = {
      shadows: p.shadows && g('stiny') && soft < 2,
      flora: p.flora && g('kvetena') && soft < 2,
      partK: p.partK * (soft > 0 ? 0.6 : 1),
      particles: 5000,
    };
    const E = a.E;
    E.aa = p.aa;
    E.bloom = g('zare') * 0.33;
    E.jas = g('jas');
    E.maxGround = this.weak ? 1 : 2;
    E.sh.resize(soft > 0 || (this.weak && p === PRE.auto) ? Math.min(p.sh, 1536) : p.sh);
    this.size();
  }
  size() {
    const E = this.app.E,
      d = Math.min(this.cap, window.devicePixelRatio || 1);
    E.scale = STEPS[this.i];
    E.size(innerWidth, innerHeight, d);
  }
  /** O kolik by se změnil čas grafiky při jiném rozlišení (část práce na počtu bodů nezávisí). */
  guess(g, j) {
    return g * (0.15 + 0.85 * (STEPS[j] / STEPS[this.i]) ** 2);
  }
  /** ms = rozestup snímků, cpu = práce skriptu v ms. */
  tick(ms, cpu, dt) {
    if (this.lock) return;
    if (document.hidden) {
      this.t.length = 0;
      return;
    }
    // kreslení bez grafické karty: pár snímků za vteřinu, rovnou na nejúspornější obraz
    if (ms > 260) {
      this.t.length = this.cpu.length = 0;
      if (
        ++this.slow > 6 &&
        cpu < ms * 0.7 &&
        this.app.set.get('kvalita') !== 'plna' &&
        (this.i < this.p.lo || this.drop < 2)
      ) {
        this.slow = 0;
        this.i = this.p.lo;
        this.drop = this.p === PRE.auto ? 2 : this.drop;
        this.apply();
        this.app.session?.applySet('q');
      }
      return;
    }
    this.slow = 0;
    this.t.push(ms);
    this.cpu.push(cpu);
    this.hold -= dt;
    if (this.t.length < 45) return;
    const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1],
      s = [...this.t].sort((a, b) => a - b),
      m = s[s.length >> 1],
      hi = s[Math.floor(s.length * 0.85)],
      c = mid(this.cpu),
      G = this.app.E.gpuT || [],
      g = G.length > 2 ? mid(G) : 0,
      ok = g > 0 && g < m * 1.6; // časovač, který tvrdí víc než rozestup snímků, neplatí
    this.t.length = this.cpu.length = 0;
    if (this.app.E.gpuT) this.app.E.gpuT.length = 0;
    this.fps = 1000 / m;
    this.p85 = hi;
    this.cpuMs = c;
    this.gpuMs = g;
    if (this.app.set.get('kvalita') === 'plna' || this.hold > 0) return;
    const p = this.p;
    if (m > 18.6 && c < m * 0.72) {
      this.goodT = 0;
      if (this.i < p.lo) {
        if (this.up) {
          this.fail++;
          this.up = false;
        }
        let j = Math.min(p.lo, this.i + (m > 40 ? 3 : m > 27 ? 2 : 1));
        if (ok && g > 9) {
          j = this.i + 1;
          while (j < p.lo && this.guess(g, j) > 14) j++;
        }
        this.i = j;
        this.size();
        this.keep();
        this.hold = 0.5;
      } else if (p === PRE.auto && m > 24 && this.drop < 2) {
        this.drop++;
        this.apply();
        this.app.session?.applySet('q');
        this.hold = 1.5;
      }
    } else if (m < 17.4 && hi < 18.5) {
      this.goodT += (45 * m) / 1000;
      this.up = false;
      if (this.i <= p.hi) return;
      if (ok ? this.goodT > 2 && this.guess(g, this.i - 1) < 12.5 : this.goodT > 5 * 2 ** this.fail && this.fail < 4) {
        this.i--;
        this.up = !ok;
        this.goodT = 0;
        this.size();
        this.keep();
        this.hold = 0.8;
      }
    } else this.goodT = 0;
  }
}
