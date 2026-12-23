// Zvukové soubory: ze složky, nebo vložené přímo ve stránce (verze pro přenos).
export const b64 = (s) => {
  const b = atob(s),
    a = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
  return a.buffer;
};
export const asset = async (n) => {
  const e = window.__ZVUK?.[n];
  if (e) return b64(e);
  // jména souborů se mezi verzemi nemění, výřezy v tabulce ano: prohlížeč se musí zeptat, jestli jeho kopie ještě platí
  const r = await fetch('audio/' + n, { cache: 'no-cache' });
  if (!r.ok) throw new Error(n + ' ' + r.status);
  return r.arrayBuffer();
};
