import { ICONS, icon, ICON_DEFS } from '../../src/ui/icons.js';
document.body.style.cssText = 'margin:0;background:#14161c;color:#efe6d6;font:11px sans-serif;--ac:#ff9a3c';
document.body.innerHTML =
  ICON_DEFS +
  '<div style="display:grid;grid-template-columns:repeat(13,84px)">' +
  Object.keys(ICONS)
    .map(
      (k) =>
        `<div style="text-align:center;padding:6px"><div style="width:64px;height:64px;margin:auto">${icon(k)}</div>${k}</div>`
    )
    .join('') +
  '</div>';
window.READY = true;
