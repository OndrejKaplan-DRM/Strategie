// Vypečené modely (assets/mod): síť, kostra a tři textury. Vznikají v dílně blender/, formát popisuje docs/GRAFIKA.md.
import * as T from 'three';
import { data, pixels } from '../core/data.js';

/** Zmenší obrázek na polovinu (průměr čtyř bodů). k = počet složek. */
function half(d, S, k) {
  const H = S >> 1,
    o = new Uint8Array(H * H * k),
    w = S * k;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < H; x++)
      for (let c = 0; c < k; c++) {
        const p = 2 * y * w + 2 * x * k + c;
        o[(y * H + x) * k + c] = (d[p] + d[p + k] + d[p + w] + d[p + w + k] + 2) >> 2;
      }
  return o;
}
function texture(d, S, f, cs, aniso) {
  const t = new T.DataTexture(d, S, S, f, T.UnsignedByteType);
  t.colorSpace = cs;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = aniso;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  t.onUpdate = () => {
    t.image.data = null;
    t.onUpdate = null;
  }; // po nahrání na kartu už data v paměti skriptu nepotřebujeme
  return t;
}
/** Rozbalí mozaiku odstínů šedi (2 × 3 pole) do textur: barva + kov, normála + drsnost + zastínění, záře + barva hráče. */
function split(A, D) {
  const R = A.w,
    H = R >> 1,
    W = D.w,
    a = A.d,
    d = D.d,
    t0 = new Uint8Array(R * R * 4),
    t1 = new Uint8Array(R * R * 4),
    t2 = new Uint8Array(H * H * 2);
  for (let y = 0; y < R; y++)
    for (
      let x = 0, i = y * R * 4, p = y * W * 4 + 1, q = (y + R) * W * 4 + 1, s = (y + 2 * R) * W * 4 + 1;
      x < R;
      x++, i += 4, p += 4, q += 4, s += 4
    ) {
      const v = d[q + R * 4];
      t0[i] = a[i];
      t0[i + 1] = a[i + 1];
      t0[i + 2] = a[i + 2];
      t0[i + 3] = d[s];
      t1[i] = d[p];
      t1[i + 1] = d[p + R * 4];
      t1[i + 2] = d[q];
      t1[i + 3] = (v * v) / 255;
    }
  for (let y = 0; y < H; y++)
    for (let x = 0, i = y * H * 2, p = ((y + 2 * R) * W + R) * 4 + 1; x < H; x++, i += 2, p += 4) {
      t2[i] = d[p];
      t2[i + 1] = d[p + H * 4];
    }
  return { R, H, t0, t1, t2 };
}
async function loadOne(type, aniso, small, odkud = 'mod') {
  const [b, A, D] = await Promise.all([
    data(`${odkud}/${type}.bin`),
    pixels(`${odkud}/${type}_a.webp`),
    pixels(`${odkud}/${type}_d.webp`),
  ]);
  const hl = new DataView(b).getUint32(0, true),
    h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))),
    g = new T.InstancedBufferGeometry();
  let o = 4 + hl;
  const at = (n, C, k, norm) => {
    const a = new C(b, o, h.v * k);
    o += a.byteLength;
    g.setAttribute(n, new T.BufferAttribute(a, k, norm));
  };
  at('aPos', Int16Array, 4, true);
  at('aNor', Int8Array, 4, true);
  at('aTan', Int8Array, 4, true);
  at('aUv', Uint16Array, 2, true);
  at('aBon', Uint8Array, 4, false);
  g.setIndex(new T.BufferAttribute(h.v < 65536 ? new Uint16Array(b, o, h.i) : new Uint32Array(b, o, h.i), 1));
  let { R, H, t0, t1, t2 } = split(A, D);
  if (small && R > 512) {
    t0 = half(t0, R, 4);
    t1 = half(t1, R, 4);
    t2 = half(t2, H, 2);
    R >>= 1;
    H >>= 1;
  }
  return {
    type,
    geo: g,
    bones: h.bones.length,
    rest: h.bones,
    skin: h.skin,
    R: h.R,
    H: h.H,
    tris: h.i / 3,
    verts: h.v,
    sc: h.sc,
    bi: Object.fromEntries(h.bones.map((q, i) => [q.n, i])),
    tex: [
      texture(t0, R, T.RGBAFormat, T.SRGBColorSpace, aniso),
      texture(t1, R, T.RGBAFormat, T.NoColorSpace, aniso),
      texture(t2, H, T.RGFormat, T.NoColorSpace, aniso),
    ],
  };
}

export class Models {
  constructor(defs) {
    this.defs = defs;
    this.cache = new Map();
    this.wait = new Map();
    this.aniso = 4;
    this.small = false;
    this.stare = new Set(); // co se má brát z původní sady vzhledu
  }
  /** Vymění vzhled vyjmenovaných druhů. Kdo je drží v rozehrané bitvě, drží je dál; nové se načtou při dalším load(). */
  vymen(list, puvodni) {
    this.stare = new Set(puvodni ? list : []);
    for (const k of list) {
      this.cache.delete(k);
      this.wait.delete(k);
    }
  }
  has(type) {
    return this.cache.has(type);
  }
  /** Načte modely, které ještě nejsou v paměti. step(podíl) hlásí průběh. */
  async load(list, step = () => 0) {
    const l = [...new Set(list)].filter((k) => this.defs[k] && !this.cache.has(k));
    let n = 0;
    const one = async (k) => {
      const puv = this.stare.has(k);
      const m = await loadOne(k, this.aniso, this.small, puv ? 'mod_puvodni' : 'mod').catch((e) => {
        if (!__DEV__) throw e;
        console.info('náhradní model za', k);
        return loadOne('houfnice', this.aniso, true).then((q) => {
          q.nahrada = true;
          return q;
        });
      });
      const d = (m.def = m.nahrada ? {} : this.defs[k]);
      m.pose = d.pose || null;
      m.puvodni = puv;
      for (const q of ['muzzle', 'muzzle2']) {
        const z = d[q];
        if (typeof z === 'string') d[q] = m.bi[z];
        else if (typeof z?.[0] === 'string') z[0] = m.bi[z[0]];
      }
      d.init?.(m);
      this.cache.set(k, m);
    };
    await Promise.all(
      l.map((k) => {
        let p = this.wait.get(k);
        if (!p) this.wait.set(k, (p = one(k)));
        return p.then(() => step(++n / l.length));
      })
    );
  }
  get(type) {
    const m = this.cache.get(type);
    if (!m) throw new Error('Model není načtený: ' + type);
    return m;
  }
}
