// Arch ikon všech jednotek a staveb: out/ikony.png
export default async (p, T) => {
  await T.js(() => {
    app.hold = true;
    const u = app.dbg?.UNITS || null;
    void u;
  });
  const n = await T.js(async () => {
    const ids = [
      'kovar',
      'nytar',
      'topic',
      'beran',
      'houfnice',
      'magnet',
      'vzducholod',
      'dural',
      'vyhen',
      'poustevnik',
      'hejno',
      'jezovka',
      'zelva',
      'pistolnice',
      'sirena',
      'manta',
      'nautilus',
      'leviatan',
      'stripek',
      'tenor',
      'sopran',
      'fuga',
      'kanon',
      'flazolet',
      'tesseract',
      'kantor',
      'requiem',
      'pec',
      'kotelna',
      'jimka',
      'kovarna',
      'valcovna',
      'dok',
      'rysovna',
      'baterie',
      'kasemata',
      'utes',
      'polyp',
      'vak',
      'lihen',
      'hlubina',
      'vir',
      'perlorodka',
      'sasanka',
      'klenba',
      'majak',
      'kalich',
      'zkusebna',
      'kur',
      'rozeta',
      'ladirna',
      'cocka',
      'brzda',
      'ladicka',
    ];
    const box = document.createElement('div');
    box.id = 'arch';
    box.style.cssText =
      'position:fixed;inset:0;z-index:99999;background:#111;display:grid;grid-template-columns:repeat(12,1fr);gap:4px;padding:6px;color:#ccc;font:11px sans-serif';
    const col = app.iconsFor(0);
    for (const i of ids) {
      const d = document.createElement('div');
      d.innerHTML = `<img src="${col[i]}" style="width:112px;height:112px;display:block">${i}`;
      box.append(d);
    }
    document.body.append(box);
    await new Promise((r) => setTimeout(r, 1500));
    return ids.length;
  });
  await p.screenshot({ path: 'out/ikony.png', timeout: 120000 });
  T.log(n);
};
