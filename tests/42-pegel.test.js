// v1.35.1: kein Ton lauter als vorgesehen – Aufnahmen angeglichen, Vorladen beim Songwechsel, keine gestapelten Töne
const { launch, open } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T; const b = await launch();
  const Z = (pg, id, l, o = {}) => pg.evaluate(([id, l, o]) => { const s = Store.get(id); s.kbd = { cur: 0, setups: [KbdSetup.setup('T', [KbdSetup.zone({ name: 'A', lo: 28, hi: 60, layers: l, ...o })])] }; }, [id, l, o]);
  try {
    await test('Nachbartasten klingen bei gleichem Anschlag etwa gleich laut (Klavier, Orgel, Streicher, Bässe)', async () => {
      const pg = await open(b, { width: 1200, height: 800 });
      const r = await pg.evaluate(async () => { const out = {}, old = Sound.ctx;
        for (const [i, lo, hi] of [['piano', 36, 84], ['organ', 36, 84], ['strings', 55, 84], ['bassRock', 28, 55], ['bassFlat', 28, 55], ['bassJF', 28, 55], ['bassJV', 28, 55], ['bassJR', 28, 55], ['bassJP', 28, 55]]) { let prev = null, mx = 0; for (let m = lo; m <= hi; m += 1) { const c = new OfflineAudioContext(1, 24000, 24000); Sound.ctx = c; const { b, base } = await Sound.buf(i, m); const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = Math.pow(2, (m - base) / 12); s.connect(c.destination); s.start(); const d = (await c.startRendering()).getChannelData(0); let e = 0; for (const x of d) e += x * x; const L = 10 * Math.log10(e / d.length + 1e-12); if (prev !== null) mx = Math.max(mx, Math.abs(L - prev)); prev = L; } out[i] = +mx.toFixed(1); }
        Sound.ctx = old; return out; });
      for (const [i, v] of Object.entries(r)) ok(v < 4.5, i + ': grösster Sprung ' + v + ' dB'); eq(pg.errs, []); await pg.context().close();
    });
    await test('Songwechsel (auch im Auftritt) und Oktavlage: Klänge sind vor dem ersten Anschlag geladen', async () => {
      const pg = await open(b, { width: 1200, height: 800 }, { hash: '#/song/seed-05' }); await pg.waitForFunction(() => App.current()); await Z(pg, 'seed-05', ['hammondR']); await Z(pg, 'seed-06', ['bassRock']); await Z(pg, 'seed-07', ['piano'], { oct: 1 });
      await pg.evaluate(() => { Sound.ac(); }); await pg.evaluate(() => { location.hash = '#/stage/seed-06'; }); await pg.waitForFunction(() => { for (let m = 28; m <= 60; m++) if (!Sound.ready('bassRock', m)) return false; return true; });
      await pg.evaluate(() => { location.hash = '#/song/seed-07'; }); await pg.waitForFunction(() => { for (let m = 40; m <= 72; m++) if (!Sound.ready('piano', m)) return false; return true; }); await pg.context().close();
    });
    await test('Gleiche Taste mit getretenem Pedal oder doppelter MIDI-Meldung stapelt sich nicht', async () => {
      const pg = await open(b, { width: 1200, height: 800 }, { hash: '#/song/seed-05' }); await pg.waitForFunction(() => App.current()); await Z(pg, 'seed-05', ['hammondR']);
      const r = await pg.evaluate(async () => { Sound.ac(); const w = ms => new Promise(r => setTimeout(r, ms)), on = () => Object.values(Sound._ham).reduce((a, h) => a + h.on, 0); Keys.setPedal(true); for (let i = 0; i < 6; i++) { Keys.on(50, 90); await w(30); Keys.off(50); } await w(250); const o = [Keys.sustained.length, on()]; Keys.on(55, 90); Keys.on(55, 90); await w(250); o.push(Keys.held.get(55).length, on()); Keys.off(55); Keys.setPedal(false); await w(300); o.push(on()); return o; });
      eq(r, [1, 1, 1, 2, 0]); eq(pg.errs, []); await pg.context().close();
    });
    await test('Bass reagiert halb so stark auf den Anschlag wie das Klavier', async () => {
      const pg = await open(b, { width: 1200, height: 800 });
      const r = await pg.evaluate(() => { const f = (i, v) => KbdSetup.voices(KbdSetup.setup('x', [KbdSetup.zone({ lo: 0, hi: 127, layers: [i] })]), 40, v)[0].vol, dB = i => 20 * Math.log10(f(i, 120) / f(i, 40)); return [dB('piano'), dB('bassRock'), dB('hammondR'), 20 * Math.log10(f('bassRock', 100) / f('piano', 100))].map(x => +x.toFixed(1)); });
      eq(r, [9.5, 4.8, 0, 0]); await pg.context().close();
    });
    await test('Entfernte Bass-Klänge: Setups werden umgestellt, Lautstärke und Stummschaltung bleiben (v1.37.0)', async () => {
      const pg = await open(b, { width: 1200, height: 800 });
      const r = await pg.evaluate(() => cleanKbd({ cur: 0, setups: [{ name: 'A', zones: [{ on: true, lo: 21, hi: 52, layers: ['piano', 'bass'], lv: { bass: .4 }, loff: ['bass'] }, { on: true, lo: 53, hi: 90, layers: ['bassPluck', 'bassPick', 'bass'] }] }] }).setups[0].zones.map(z => [z.layers, z.lv, z.loff]));
      eq(r, [[['piano', 'bassRock'], { bassRock: .4 }, ['bassRock']], [['bassFlat', 'bassRock'], {}, []]]); await pg.context().close();
    });
  } finally { await b.close(); }
};
