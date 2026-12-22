export default async (p, T) => {
  const r = await T.js(() => app.selftest(6));
  T.log(r);
  await p.screenshot({ path: 'out/self.jpg', type: 'jpeg', quality: 88, timeout: 180000 });
};
