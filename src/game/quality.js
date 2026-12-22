// Kvalita obrazu: předvolby a automatické rozlišení podle skutečné délky snímků.
const STEPS = [1, 0.92, 0.84, 0.76, 0.68, 0.6, 0.52];
const PRE = {
  usporna: { cap: 1, lo: 5, hi: 3, shadows: false, flora: false, partK: 0.4, aa: 0 },
  vyvazena: { cap: 1.25, lo: 6, hi: 1, shadows: true, flora: true, partK: 0.8, aa: 1 },
  plna: { cap: 2, lo: 0, hi: 0, shadows: true, flora: true, partK: 1, aa: 1 },
  auto: { cap: 1.5, lo: 6, hi: 0, shadows: true, flora: true, partK: 1, aa: 1 },
};
export class Quality {
  constructor(app) { this.app = app; this.t = []; this.cpu = []; this.i = 0; this.hold = 3; this.fail = 0; this.goodT = 0; this.weak = /intel|hd graphics|uhd|iris|mali|adreno|swiftshader|llvmpipe|basic render/i.test(app.E.gpu); this.drop = 0; this.fps = 60; this.apply(); }
  apply() {
    const g = (k) => this.app.set.get(k), p = PRE[g('kvalita')] || PRE.auto, a = this.app, soft = this.drop; this.p = p; this.i = Math.max(p.hi, Math.min(p.lo, this.i || (g('kvalita') === 'auto' && this.weak ? 1 : p.hi))); this.cap = p === PRE.auto && this.weak ? 1.25 : p.cap;
    a.q = { shadows: p.shadows && g('stiny') && soft < 1, flora: p.flora && g('kvetena') && soft < 2, partK: p.partK * (soft > 0 ? 0.6 : 1), particles: 5000 }; const E = a.E; E.aa = p.aa; E.bloom = g('zare') * 0.95; this.size();
  }
  size() { const E = this.app.E, d = Math.min(this.cap, window.devicePixelRatio || 1); E.scale = STEPS[this.i]; E.size(innerWidth, innerHeight, d); }
  /** ms = rozestup snímků, cpu = práce skriptu v ms. */
  tick(ms, cpu, dt) {
    if (ms > 260 || document.hidden) { this.t.length = 0; return; } this.t.push(ms); this.cpu.push(cpu); this.hold -= dt; if (this.t.length < 45) return; const s = [...this.t].sort((a, b) => a - b), m = s[s.length >> 1], hi = s[Math.floor(s.length * 0.85)], c = [...this.cpu].sort((a, b) => a - b)[this.cpu.length >> 1]; this.t.length = this.cpu.length = 0; this.fps = 1000 / m; this.p85 = hi; this.cpuMs = c; if (this.app.set.get('kvalita') === 'plna' || this.hold > 0) return;
    if (m > 18.6 && c < m * 0.72) { this.goodT = 0; if (this.i < this.p.lo) { if (this.up) { this.fail++; this.up = false; } this.i++; this.size(); this.hold = 0.6; } else if (this.p === PRE.auto && m > 24 && this.drop < 2) { this.drop++; this.apply(); this.app.session?.applySet('q'); this.hold = 1.5; } }
    else if (m < 17.4 && hi < 18.5) { this.goodT += 45 * m / 1000; this.up = false; if (this.goodT > 5 * 2 ** this.fail && this.i > this.p.hi && this.fail < 4) { this.i--; this.up = true; this.goodT = 0; this.size(); this.hold = 0.8; } } else this.goodT = 0;
  }
}
