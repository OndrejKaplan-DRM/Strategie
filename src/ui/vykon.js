// Ukazatel výkonu (F8, #dev nebo Nastavení): co hra na tomhle počítači opravdu stihne, a souhrn ke zkopírování.
import { el } from './hud.js';
import { akceKlavesy } from './ovladani.js';

const mid = (a, q = 0.5) => (a.length ? [...a].sort((x, y) => x - y)[Math.min(a.length - 1, (a.length * q) | 0)] : 0);
const cs = (n, d = 0) => n.toLocaleString('cs-CZ', { minimumFractionDigits: d, maximumFractionDigits: d });

export class Vykon {
  constructor(app) {
    this.app = app;
    this.t = [];
    this.cpu = [];
    this.gpu = [];
    this.n = 0;
    this.wait = 0;
    /** Souhrn poslední bitvy, přežije návrat do nabídky. */
    this.last = null;
    addEventListener('keydown', (e) => {
      if (akceKlavesy(e.code) !== 'ukazatel') return;
      e.preventDefault();
      app.set.set('ukazatel', !app.set.get('ukazatel'));
    });
  }
  /** Jeden snímek: rozestup, práce skriptu (ms) a délka kroku smyčky (s). */
  tick(ms, cpu, dt) {
    const a = this.app,
      play = a.state === 'game' && a.session?.opened;
    if (play && ms < 1000) {
      const i = this.n++ % 1200;
      this.t[i] = ms;
      this.cpu[i] = cpu;
      const g = a.E.gpuT;
      if (g?.length) this.gpu[(this.n >> 3) % 150] = g[g.length - 1];
      if (this.n > 240 && this.n % 120 === 0) this.last = this.sum();
    } else if (!play && a.state === 'menu') this.t.length = this.cpu.length = this.gpu.length = this.n = 0;
    const on = a.set.get('ukazatel') || location.hash.includes('dev');
    if (!on) {
      this.box?.remove();
      this.box = null;
      return;
    }
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = 0.5;
    if (!this.box) document.body.append((this.box = el('div', 'vykon')));
    const s = this.sum(120),
      V = a.session?.V || a.stage?.V,
      W = a.session?.W;
    this.box.textContent = [
      play ? `${cs(s.fps)} snímků/s` : `${cs(a.quality.fps)} snímků/s`,
      `snímek ${cs(s.ms, 1)} ms, nejhorší dvacetina ${cs(s.p95, 1)} ms`,
      `skript ${cs(s.cpu, 1)} ms${s.gpu ? `, grafika ${cs(s.gpu, 1)} ms` : ''}`,
      `${a.E.W} × ${a.E.H} bodů, úspora ${a.quality.i}/${a.quality.drop}`,
      V?.stats?.calls ? `${V.stats.calls} volání, ${cs(V.stats.tris / 1000)} tis. trojúhelníků` : '',
      W ? `${W.units.length} jednotek, ${W.builds.length} staveb` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }
  sum(n = 1200) {
    const k = Math.min(n, this.t.length),
      cut = (a) => (this.n <= 1200 ? a.slice(-k) : a.slice(0, k)),
      ms = mid(cut(this.t)),
      a = this.app;
    return {
      fps: ms ? 1000 / ms : 0,
      ms,
      p95: mid(cut(this.t), 0.95),
      cpu: mid(cut(this.cpu)),
      gpu: mid(this.gpu.filter((x) => x > 0)),
      W: a.E.W,
      H: a.E.H,
      i: a.quality.i,
      drop: a.quality.drop,
      u: a.session?.W.units.length || 0,
    };
  }
  /** Údaje ke zkopírování do zprávy: počítač, nastavení a poslední bitva. */
  text() {
    const a = this.app,
      s = this.last,
      lines = [
        `Dinferno ${a.version} (${a.build})`,
        `Grafika: ${a.E.gpu.replace(/^ANGLE \(|\)$/g, '')}`,
        `Okno ${innerWidth} × ${innerHeight}, měřítko ${window.devicePixelRatio || 1}, kvalita ${a.set.get('kvalita')}, načtení ${cs(a.bootMs / 1000, 1)} s`,
        s
          ? `Poslední bitva: ${cs(s.fps)} snímků/s, nejhorší dvacetina ${cs(s.p95, 1)} ms, skript ${cs(s.cpu, 1)} ms${s.gpu ? `, grafika ${cs(s.gpu, 1)} ms` : ''}, ${s.W} × ${s.H} bodů, úspora ${s.i}/${s.drop}, ${s.u} jednotek`
          : 'Bitva zatím neměřená: odehraj aspoň deset vteřin.',
      ];
    return lines.join('\n');
  }
}
