// v1.32.0: Hammond mit Leslie, E-Bässe, Tonlage und Pegel der Samples, Übersteuerungsschutz
const { launch, open } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch(); const D = { width: 1280, height: 800 };
  // Rendert Töne offline mit der echten Klang-Engine: [Klang, MIDI, Start, Dauer, Lautstärke]
  const render = (pg, ev, len) => pg.evaluate(async ([ev, len]) => {
    const c = new OfflineAudioContext(2, 48000 * len, 48000), old = Sound.ctx; Sound.ctx = c;
    for (const e of ev) await Sound.note(...e);
    const B = await c.startRendering(); Sound.ctx = old; const L = B.getChannelData(0), R = B.getChannelData(1);
    let pk = 0, sq = 0, df = 0; for (let i = 0; i < L.length; i++) { pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); sq += L[i] * L[i] + R[i] * R[i]; df += (L[i] - R[i]) ** 2; }
    const at = (f, h) => { let a = 0, b = 0; for (let i = 24000; i < 72000; i++) { const w = .5 - .5 * Math.cos(2 * Math.PI * (i - 24000) / 48000); a += w * L[i] * Math.cos(2 * Math.PI * f * h * i / 48000); b += w * L[i] * Math.sin(2 * Math.PI * f * h * i / 48000); } return Math.hypot(a, b); };
    const f = 440 * Math.pow(2, (ev[0][1] - 69) / 12);
    return { pk, rms: Math.sqrt(sq / L.length / 2), side: Math.sqrt(df / L.length), h: [.5, 1, 1.5, 2, 3, 5, 7].map(h => at(f, h)) };
  }, [ev, len]);
  try {
    await test('Bässe und Streicher klingen auf der gespielten Tonhöhe und nicht leiser als nötig', async () => {
      const pg = await open(b, D);
      for (const [i, m] of [['bassRock', 33], ['bassFlat', 33], ['bassJF', 33], ['bassJV', 33], ['bassJR', 33], ['bassJP', 33], ['strings', 69]]) {
        const r = await render(pg, [[i, m, 0, 2, .22]], 2);
        ok(r.h[1] + r.h[3] > 4 * r.h[0] && r.h[1] > r.h[2], i + ': Grundton stimmt ' + r.h.map(x => Math.round(x)));
        ok(r.rms > .02, i + ': hörbarer Pegel ' + r.rms.toFixed(3));
      }
      await pg.context().close();
    });
    await test('Hammond: Rock hat mehr Obertöne als Jazz; Leslie macht den Klang stereo', async () => {
      const pg = await open(b, D); const up = {};
      for (const i of ['hammondJ', 'hammondR']) { const r = await render(pg, [[i, 57, 0, 2, .22]], 2); up[i] = (r.h[5] + r.h[6]) / r.h[1]; ok(r.side > .004, i + ': stereo'); }
      ok(up.hammondJ < up.hammondR, JSON.stringify(up));
      await pg.context().close();
    });
    await test('Übersteuerungsschutz: zehn laute Töne bleiben unter Vollaussteuerung', async () => {
      const pg = await open(b, D);
      const r = await render(pg, [33, 45, 57, 60, 64, 67, 69, 72, 76, 79].flatMap(m => [['hammondR', m, 0, 2, .35], ['piano', m, 0, 2, .35]]), 2);
      ok(r.pk < 1, 'Spitze ' + r.pk.toFixed(2)); await pg.context().close();
    });
    await test('Leslie: Knopf im Auftritt und linkes Pedal schalten um; ohne Hammond kein Knopf', async () => {
      const pg = await open(b, D, { hash: '#/song/seed-05' }); await pg.waitForFunction(() => typeof Keys !== 'undefined' && App.current());
      const set = l => pg.evaluate(l => { const s = App.current(), k = KbdSetup.get(s); k.setups[k.cur].zones = [KbdSetup.zone({ name:'Alles', lo:21, hi:108, layers:[l] })]; Sound.ac(); return KbdSetup.bar(s).includes('data-act="leslie"'); }, l);
      eq([await set('piano'), await set('hammondR')], [false, true]);
      const r = await pg.evaluate(async () => { const o = []; const cc = v => Keys.onMsg([0xB0, 67, v]); Keys.on(57, 100); await new Promise(r => setTimeout(r, 100)); cc(127); o.push(Sound.leslieFast); cc(127); o.push(Sound.leslieFast); cc(0); o.push(Sound.leslieFast); cc(127); o.push(Sound.leslieFast); cc(0); Keys.off(57); await new Promise(r => setTimeout(r, 400)); o.push(Object.values(Sound._ham).reduce((a, h) => a + h.on, 0)); return o; });
      eq(r, [true, true, true, false, 0], 'Pedal schaltet pro Tritt einmal, keine hängenden Töne');
      await pg.evaluate(() => Dialogs.kbdEdit(App.current())); await pg.click('#kbdForm [data-v=leslie]'); eq(await pg.textContent('#kbdForm [data-v=leslie]'), 'Leslie: schnell');
      eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });
  } finally { await b.close(); }
};
