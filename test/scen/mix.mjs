// Nahraje skutečný výstup zvuku během velké bitvy (bez kreslení, aby běžela v reálném čase): out/mix.wav
import { writeFileSync } from 'node:fs';
export default async (p, T) => {
  await p.mouse.click(5, 5);
  await T.start({ fs: ['hut', 'chor'], map: 'hraz', d: 1, light: { lock: 1 } });
  await T.js(async () => {
    const a = app.audio,
      c = a.ctx;
    await a.load('hlas_hut');
    const d = c.createScriptProcessor(4096, 2, 2);
    a.lim.connect(d);
    d.connect(c.destination);
    const r = (window.rec = { L: [], R: [], sr: c.sampleRate });
    d.onaudioprocess = (e) => {
      r.L.push(e.inputBuffer.getChannelData(0).slice());
      r.R.push(e.inputBuffer.getChannelData(1).slice());
    };
    const S = app.session;
    S.V.render = () => 0;
    S.V.E.lm && 0;
    const W = S.W,
      X = 48,
      Z = 30;
    S.V.cam.x = X;
    S.V.cam.z = Z + 2;
    S.V.cam.d = S.V.cam.td = 34;
    const put = (t, o, n, dx) => {
      for (let i = 0; i < n; i++)
        W.addUnit(t, o, X + dx + (i % 5) * 1.1 * Math.sign(dx), Z - 4 + Math.floor(i / 5) * 1.6);
    };
    put('nytar', 0, 14, -5);
    put('topic', 0, 4, -3);
    put('houfnice', 0, 3, -11);
    put('beran', 0, 3, -7);
    put('tenor', 1, 8, 5);
    put('sopran', 1, 9, 9);
    put('kanon', 1, 2, 13);
    put('fuga', 1, 4, 6);
  });
  await T.wait(5000);
  await T.js(() => {
    const S = app.session,
      u = S.W.units.find((q) => q.type === 'nytar' && q.owner === 0);
    if (u) app.audio.unit(u, 'utok', S);
  });
  await T.wait(5000);
  await T.js(() => app.audio.adviser('hut', 'zakladna', app.session));
  await T.wait(6000);
  const o = await T.js(() => {
    const r = window.rec,
      n = r.L.reduce((s, x) => s + x.length, 0),
      b = new Int16Array(n * 2);
    let k = 0;
    for (let i = 0; i < r.L.length; i++)
      for (let j = 0; j < r.L[i].length; j++) {
        b[k++] = Math.max(-32768, Math.min(32767, r.L[i][j] * 32767));
        b[k++] = Math.max(-32768, Math.min(32767, r.R[i][j] * 32767));
      }
    const u = new Uint8Array(b.buffer);
    let s = '';
    for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
    return {
      sr: r.sr,
      d: btoa(s),
      stat: app.audio.stat,
      t: app.session.W.t,
      mus: app.audio.mus && [
        app.audio.mus.n,
        app.audio.mus.a.volume,
        app.audio.mus.a.currentTime,
        app.audio.mus.a.paused,
      ],
      left: app.session.W.units.length,
    };
  });
  const d = Buffer.from(o.d, 'base64'),
    h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + d.length, 4);
  h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(2, 22);
  h.writeUInt32LE(o.sr, 24);
  h.writeUInt32LE(o.sr * 4, 28);
  h.writeUInt16LE(4, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(d.length, 40);
  writeFileSync('out/mix.wav', Buffer.concat([h, d]));
  T.log({ s: d.length / 4 / o.sr, stat: o.stat, simT: o.t, hudba: o.mus, jednotek: o.left });
};
