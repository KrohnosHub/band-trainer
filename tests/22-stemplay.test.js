// v1.16.0: Audiodatei direkt in der Liste abspielen (allein), nochmals tippen = Pause, Wechsel auf andere Datei
const { launch, open, wav } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch();
  try {
    await test('Audio: ▶ pro Datei spielt sie allein, ⏸ pausiert, ▶ bei anderer Datei wechselt ohne Stopp', async () => {
      const pg = await open(b, { width: 390, height: 844 }, { hash: '#/song/seed-01' }); await pg.waitForSelector('#sTitle');
      await pg.click('[data-act=tab][data-tab=audio]');
      ok(await pg.locator('[data-act=stemPlay][data-slot=original]').isDisabled(), 'ohne Datei gesperrt');
      await pg.setInputFiles('#file-original', { name: 'o.wav', mimeType: 'audio/wav', buffer: wav(6, 8000, 220) }); await pg.waitForFunction(() => Player.tracks.original);
      await pg.setInputFiles('#file-bass', { name: 'b.wav', mimeType: 'audio/wav', buffer: wav(6, 8000, 110) }); await pg.waitForFunction(() => Player.tracks.bass);
      await pg.click('[data-act=stemPlay][data-slot=original]'); await pg.waitForFunction(() => Player.playing && Player.time() > 0.2);
      eq(await pg.evaluate(() => [App.current().mix.original.on, App.current().mix.bass.on]), [true, false], 'Original allein');
      eq(await pg.getAttribute('[data-act=stemPlay][data-slot=original]', 'aria-label'), 'Pause: Original');
      await pg.click('[data-act=stemPlay][data-slot=bass]'); await pg.waitForTimeout(150);
      eq(await pg.evaluate(() => [Player.playing, App.current().mix.original.on, App.current().mix.bass.on]), [true, false, true], 'gewechselt, läuft weiter');
      await pg.click('[data-act=stemPlay][data-slot=bass]'); await pg.waitForFunction(() => !Player.playing);
      eq(await pg.getAttribute('[data-act=stemPlay][data-slot=bass]', 'aria-label'), 'Abspielen: Bass-Stem');
      eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });
  } finally { await b.close(); }
};
