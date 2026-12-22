// Povrchy země a materiálů: hotové obrázky z tools/povrchy, tady se jen rozbalí do vrstev pro grafiku.
import * as T from 'three';
import z0 from '../../assets/tex/zem0.webp'; import z1 from '../../assets/tex/zem1.webp'; import z2 from '../../assets/tex/zem2.webp'; import z3 from '../../assets/tex/zem3.webp';
import l0 from '../../assets/tex/latka0.webp'; import l1 from '../../assets/tex/latka1.webp'; import l2 from '../../assets/tex/latka2.webp'; import l3 from '../../assets/tex/latka3.webp';

const G = 16;
async function plane(bytes) {
  const im = await createImageBitmap(new Blob([bytes], { type: 'image/webp' })), c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return x.getImageData(0, 0, c.width, c.height).data;
}
async function layers(list, S, aniso) {
  const im = await Promise.all(list.map(plane)), C = S + 2 * G, W = 2 * C, n = S * S * 4, d = new Uint8Array(n * list.length);
  im.forEach((a, l) => { for (let c = 0; c < 4; c++) { const ox = (c & 1) * C + G, oy = (c >> 1) * C + G; for (let y = 0; y < S; y++) { let i = ((oy + y) * W + ox) * 4 + 1, o = l * n + y * S * 4 + c; for (let k = 0; k < S; k++, i += 4, o += 4) d[o] = a[i]; } } });
  const t = new T.DataArrayTexture(d, S, S, list.length); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.colorSpace = T.NoColorSpace; t.needsUpdate = true; return t;
}
/** { ter, det }: čtyři vrstvy země a čtyři vrstvy materiálů. */
export const surfaces = async () => { const [ter, det] = await Promise.all([layers([z0, z1, z2, z3], 512, 4), layers([l0, l1, l2, l3], 256, 2)]); return { ter, det }; };
