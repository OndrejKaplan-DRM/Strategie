// Čitelnost: jak moc se jednotky, stavby a zdroje liší od země kolem sebe. Měří se ve všech krajinách, ve dne i v noci.
// KRAJ=hraz,zebra jen vybrané mapy, CO=zdroje jen některé kusy, SVETLO=0,1 světlo, OBR=1 uloží snímky, ZAPIS=soubor.json výsledky. Podíl = kolik % bodů kusu je zřetelně jiných než okolí.
import { writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
void gunzipSync;
const lab = (r, g, b) => {
  const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
    R = f(r),
    G = f(g),
    B = f(b),
    h = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116),
    x = h((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047),
    y = h(0.2126 * R + 0.7152 * G + 0.0722 * B),
    z = h((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
void lab;
/** Mez zřetelnosti v jednotkách ΔE: pod ní oko na pohyblivé zemi rozdíl přehlédne. */
export const MEZ = 14;

export default async (p, T) => {
  const E = process.env,
    mapy = (E.KRAJ || 'hraz,zrcadlo,zebra,kotel').split(','),
    svetla = (E.SVETLO || '0,1').split(',').map(Number),
    out = {};
  for (const map of mapy) {
    await T.start({ map, fs: ['hut', 'priliv', 'chor'].slice(0, 2), noAI: true, light: { lock: 1 } });
    for (const L of svetla) {
      for (const co of (E.CO || 'hut,priliv,chor,zdroje').split(',')) {
        const r = await T.js(
          async ([L, co, obr]) => {
            const S = app.session,
              W = S.W,
              V = S.V,
              M = W.map,
              En = V.E;
            app.hold = true;
            V.all = true;
            V.barsAll = 'none';
            V.terrain.revealAll();
            W.light.lock = L;
            await V.models.load(Object.keys(app.UNITS).filter((k) => app.UNITS[k].f === co));
            let best = [1e9, 0, 0];
            const busy = (x, z) => [...W.ents.values()].some((e) => Math.hypot(e.x - x, e.z - z) < 12);
            for (let z = 12; z < M.h - 12; z += 2)
              for (let x = 14; x < M.w - 14; x += 2) {
                if (busy(x, z)) continue;
                const h = M.heightAt(x, z);
                let d = 0;
                for (let j = -8; j <= 8; j += 2)
                  for (let i = -12; i <= 12; i += 2) d = Math.max(d, Math.abs(M.heightAt(x + i, z + j) - h));
                if (h < 0) d += 9;
                if (d < best[0]) best = [d, x, z];
              }
            let [, cx, cz] = best;
            const kusy = [];
            if (co === 'zdroje') {
              const h = W.builds.find((b) => b.owner === 0 && b.def.hq);
              cx = h.x;
              cz = h.z;
              for (const t of W.trees) if (Math.hypot(t.x - cx, t.z - cz) < 13) kusy.push(['ruda', t]);
              for (const t of W.wells) if (Math.hypot(t.x - cx, t.z - cz) < 13) kusy.push(['pramen', t]);
            } else {
              const l = Object.keys(app.UNITS).filter(
                (k) => app.UNITS[k].f === co && !app.UNITS[k].neutral && k !== 'strazce'
              );
              l.forEach((k, i) => {
                const e = W.addUnit(k, 0, cx + ((i % 4) - 1.5) * 4.6, cz + ((i >> 2) - 0.5) * 5.4);
                e.order = { t: 'hold' };
                e.face = e.pface = 0.6;
                kusy.push([k, e]);
              });
            }
            V.cam.x = cx;
            V.cam.z = cz + 1;
            V.cam.d = V.cam.td = 34;
            V.sel.clear();
            for (let i = 0; i < 16; i++) S.frame(0.05);
            S.V.frame(0.001);
            V.render();
            const w = En.W,
              hh = En.H,
              cv = document.createElement('canvas');
            cv.width = w;
            cv.height = hh;
            const c = cv.getContext('2d', { willReadFrequently: true });
            c.drawImage(app.canvas, 0, 0);
            const A = c.getImageData(0, 0, w, hh).data;
            // maska: siluety jednotek a staveb, u zdrojů rozdíl proti snímku bez nich
            let mask;
            if (co === 'zdroje') {
              const tr = W.trees,
                we = W.wells;
              W.trees = [];
              W.wells = [];
              S.V.frame(0.001);
              V.render();
              W.trees = tr;
              W.wells = we;
              c.drawImage(app.canvas, 0, 0);
              const B = c.getImageData(0, 0, w, hh).data;
              mask = new Uint8Array(w * hh);
              for (let i = 0; i < mask.length; i++)
                mask[i] =
                  Math.abs(A[i * 4] - B[i * 4]) +
                    Math.abs(A[i * 4 + 1] - B[i * 4 + 1]) +
                    Math.abs(A[i * 4 + 2] - B[i * 4 + 2]) >
                  24
                    ? 1
                    : 0;
            } else {
              const r = En.r,
                t = V.tech;
              t.cile(En);
              t.prazdno.m.uniforms.uV.value = 0;
              t.prazdno.draw(r, t.tMaska);
              r.render(V.batch.maska, En.cam);
              const q = new Uint8Array(w * hh * 4);
              r.readRenderTargetPixels(t.tMaska, 0, 0, w, hh, q);
              mask = new Uint8Array(w * hh);
              for (let y = 0; y < hh; y++)
                for (let x = 0; x < w; x++) mask[y * w + x] = q[((hh - 1 - y) * w + x) * 4 + 3] > 127 ? 1 : 0;
            }
            const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
              h3 = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116),
              lab = (i) => {
                const R = f(A[i]),
                  G = f(A[i + 1]),
                  B = f(A[i + 2]),
                  x = h3((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047),
                  y = h3(0.2126 * R + 0.7152 * G + 0.0722 * B),
                  z = h3((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
                return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
              };
            const res = [];
            for (const [k, e] of kusy) {
              const ps = V.pos(e),
                s = V.project(ps.x, ps.y + (ps.h || 1) * 0.4, ps.z),
                sc = w / En.cssW,
                R = Math.round((k === 'pramen' ? 74 : k === 'ruda' ? 34 : 22 + e.r * 34) * sc),
                X = Math.round(s.x * sc),
                Y = Math.round(s.y * sc);
              if (X < R || Y < R || X > w - R || Y > hh - R - 190) continue;
              const ins = [],
                out = [];
              for (let y = Y - R; y < Y + R; y++)
                for (let x = X - R; x < X + R; x++) {
                  const i = y * w + x;
                  if (mask[i]) ins.push(lab(i * 4));
                  else {
                    // okolí: do 9 bodů od obrysu
                    let bl = false;
                    for (const [a, b] of [
                      [7, 0],
                      [-7, 0],
                      [0, 7],
                      [0, -7],
                      [5, 5],
                      [-5, 5],
                      [5, -5],
                      [-5, -5],
                    ])
                      if (mask[(y + b) * w + x + a]) {
                        bl = true;
                        break;
                      }
                    if (bl) out.push(lab(i * 4));
                  }
                }
              if (ins.length < 40 || out.length < 40) continue;
              const m = [0, 1, 2].map((j) => out.reduce((q, v) => q + v[j], 0) / out.length),
                d = ins.map((v) => Math.hypot(v[0] - m[0], v[1] - m[1], v[2] - m[2])),
                mi = [0, 1, 2].map((j) => ins.reduce((q, v) => q + v[j], 0) / ins.length);
              res.push({
                k,
                n: ins.length,
                podil: d.filter((v) => v > 14).length / d.length,
                dE: Math.hypot(...mi.map((v, j) => v - m[j])),
                Lu: mi[0],
                Lz: m[0],
              });
            }
            const url = obr ? app.canvas.toDataURL('image/jpeg', 0.9) : 0;
            if (obr && co === 'zdroje') {
              S.V.frame(0.001);
              V.render();
            }
            const url2 = obr ? app.canvas.toDataURL('image/jpeg', 0.9) : 0;
            void url;
            for (const [, e] of kusy) if (e.kind === 'u') e.dead = e.gone = true;
            W.deadAny = true;
            W.cleanup();
            return { res, url: url2 };
          },
          [L, co, !!E.OBR]
        );
        const id = `${map}_${L ? 'den' : 'noc'}_${co}`;
        if (r.url) writeFileSync(`out/cit_${id}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
        const g = {};
        for (const q of r.res) (g[q.k] ||= []).push(q);
        out[id] = Object.fromEntries(
          Object.entries(g).map(([k, l]) => [
            k,
            [
              l.reduce((s, q) => s + q.podil, 0) / l.length,
              l.reduce((s, q) => s + q.dE, 0) / l.length,
              l[0].Lu,
              l[0].Lz,
            ].map((v) => +v.toFixed(2)),
          ])
        );
        const v = Object.values(out[id]);
        T.log(
          id.padEnd(24),
          'podíl',
          Math.round((100 * v.reduce((s, q) => s + q[0], 0)) / v.length) + ' %',
          Object.entries(out[id])
            .map(([k, q]) => `${k} ${Math.round(q[0] * 100)}`)
            .join(' · ')
        );
      }
    }
  }
  writeFileSync(E.ZAPIS || 'out/citelnost.json', JSON.stringify(out, null, 1));
};
