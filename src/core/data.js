// Herní data (modely, textury, zvuk): v jednosouborové verzi jsou uvnitř stránky, jinak se stahují vedle ní.
const b64 = (s) => {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s).buffer;
  const b = atob(s),
    a = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
  return a.buffer;
};
/** Vrátí obsah souboru jako ArrayBuffer. Binární soubory leží na serveru jako text (base64), aby je podal každý hostitel. */
export async function data(name) {
  const e = window.__DATA?.[name];
  if (e) return b64(e);
  const txt = name.endsWith('.bin'),
    url = 'g/' + (txt ? name.slice(0, -4) + '.txt' : name);
  if (location.protocol === 'file:')
    return new Promise((ok, ko) => {
      const x = new XMLHttpRequest();
      x.open('GET', url);
      x.responseType = txt ? 'text' : 'arraybuffer';
      x.onload = () => ok(txt ? b64(x.response) : x.response);
      x.onerror = () => ko(new Error(name));
      x.send();
    });
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  return txt ? b64(await r.text()) : r.arrayBuffer();
}
/** Obrázek jako pole bodů RGBA. */
export async function pixels(name) {
  const im = await createImageBitmap(new Blob([await data(name)], { type: 'image/webp' }), {
      colorSpaceConversion: 'none',
      premultiplyAlpha: 'none',
    }),
    c = new OffscreenCanvas(im.width, im.height),
    x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height);
  im.close();
  return { d: d.data, w: c.width, h: c.height };
}
