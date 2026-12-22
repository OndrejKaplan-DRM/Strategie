export default async (p, T) => {
  await T.wait(1500);
  const o = await T.js(() => {
    const b = [...document.querySelectorAll('.menu button')].find((q) => /Vlastní hra/.test(q.textContent)),
      r = b.getBoundingClientRect(),
      x = r.left + 40,
      y = r.top + r.height / 2,
      L = document.elementsFromPoint(x, y).map((e) => e.tagName + '.' + e.className + '#' + e.id),
      c = (e) => {
        const s = getComputedStyle(e);
        return `${e.tagName}.${e.className} pe=${s.pointerEvents} z=${s.zIndex} pos=${s.position} vis=${s.visibility} op=${s.opacity}`;
      };
    return {
      x,
      y,
      L,
      chain: [b, b.parentNode, b.closest('.menu'), document.getElementById('ui'), document.getElementById('gl')].map(c),
    };
  });
  T.log(o);
  await p.mouse.move(o.x, o.y);
  await p.mouse.click(o.x, o.y);
  await T.wait(900);
  const t = await T.js(() => document.querySelector('.menu')?.innerText.slice(0, 60));
  T.log('po kliknutí', t);
  if (!/Vlastní hra/.test(t)) T.errs.push('NABÍDKA NEREAGUJE NA MYŠ');
};
