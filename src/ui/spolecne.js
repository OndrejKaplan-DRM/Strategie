// Drobnosti společné pro nabídky: čas m:ss a přepínač z několika možností.
export const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export const seg = (opts, cur, cls = '') =>
  `<div class="seg ${cls}">${opts.map(([v, n, t]) => `<button data-v="${v}" class="${v === cur ? 'on' : ''}"${t ? ` title="${t}"` : ''}>${n}</button>`).join('')}</div>`;
