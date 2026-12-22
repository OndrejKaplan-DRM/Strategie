// Hlavní nabídka v čase: světlo prochází krajinou i nápisem.
export default async (p, T) => {
  for (const [i, t] of [
    [1, 4.5],
    [2, 12],
    [3, 22],
    [4, 34],
  ]) {
    await T.js((t) => {
      const s = app.stage;
      s.W.light.t = t;
      for (let k = 0; k < 20; k++) s.step();
      s.tt = -1;
    }, t);
    await T.wait(1500);
    await T.shot('titul' + i);
  }
};
