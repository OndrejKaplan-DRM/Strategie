export default async (p, T) => {
  const only = process.env.ONLY?.split(',');
  const S = async (n, f, w = 900) => {
    if (only && !only.includes(n)) return;
    await T.js(f);
    await T.wait(Number(process.env.W) || w);
    await T.shot('s_' + n);
  };
  await S('bitva', () => app.menu.open('bitva'), 2500);
  await S(
    'kronika',
    () => {
      app.menu.open('kronika');
    },
    2500
  );
  await S(
    'kronika2',
    () => {
      app.menu.kro = { f: 'priliv', t: 'leviatan' };
      app.menu.open('kronika');
    },
    2500
  );
  await S(
    'kronika3',
    () => {
      app.menu.kro = { f: 'chor', t: 'klenba' };
      app.menu.open('kronika');
    },
    2500
  );
  await S('nastaveni', () => app.menu.open('nastaveni', () => 0));
  await S('ohre', () => app.menu.open('ohre'));
  await S(
    'pravidla',
    () => {
      app.menu.kro.rules = true;
      app.menu.open('kronika');
    },
    1500
  );
};
