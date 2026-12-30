// v1.34.0: Musik-Lautstärke für alle Stems gemeinsam
const { launch, open, wav } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T; const b = await launch();
  const set = (pg, sel, v) => pg.evaluate(([s, v]) => { const k = document.querySelector(s); k.value = v; k.dispatchEvent(new Event('input', { bubbles:true })); k.dispatchEvent(new Event('change', { bubbles:true })); }, [sel, v]);
  const g = pg => pg.evaluate(() => ['original', 'bass'].map(s => +Player.tracks[s].gain.gain.value.toFixed(3)));
  try {
    await test('Regler «Musik»: wirkt auf alle Spuren, lässt Mix und Keyboard unberührt, gilt auch im Auftritt und nach Neuladen', async () => {
      const pg = await open(b, { width: 1200, height: 800 }, { hash: '#/song/demo-blues' }); await pg.waitForSelector('#sTitle'); await pg.click('[data-act=tab][data-tab=audio]');
      for (const s of ['original', 'bass']) { await pg.setInputFiles('#file-' + s, { name: s + '.wav', mimeType: 'audio/wav', buffer: wav(20) }); await pg.waitForFunction(x => Player.tracks[x] && Player.duration() > 0, s); }
      await pg.evaluate(() => { const m = App.current().mix; m.original = { on:true, vol:1 }; m.bass = { on:true, vol:.5 }; return Player.play(); }); await pg.waitForFunction(() => Player.playing && Player.tracks.bass.gain);
      await pg.evaluate(() => { Sound.ac(); Player.applyMix(); }); eq(await g(pg), [1, .5]);
      const kb = await pg.evaluate(() => Sound.bus().gain.value); await set(pg, '.transport .musv', 50);
      eq(await g(pg), [.25, .125]); eq(await pg.textContent('.transport .muso'), '50 %'); eq(await pg.evaluate(() => [App.current().mix.original.vol, App.current().mix.bass.vol, Sound.bus().gain.value]), [1, .5, kb]);
      for (const t of ['noten', 'blaetter']) { await pg.click(`[data-act=tab][data-tab=${t}]`); ok(await pg.isVisible('.transport .musv'), t); }
      await pg.evaluate(() => { location.hash = '#/stage/demo-blues'; }); await pg.waitForSelector('.mpbar .musv'); eq(await pg.inputValue('.mpbar .musv'), '50');
      await set(pg, '.mpbar .musv', 20); eq(await g(pg), [.04, .02]); eq(await pg.evaluate(() => [App.songId, Player.playing]), ['demo-blues', true]);
      await pg.evaluate(() => { location.hash = '#/song/demo-blues'; }); await pg.reload(); await pg.waitForSelector('.transport .musv'); eq(await pg.inputValue('.transport .musv'), '20', 'gemerkt');
      eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });
    await test('Handy im Auftritt: Lautsprecher-Knopf klappt den Musik-Regler auf und zu', async () => {
      const pg = await open(b, { width: 390, height: 844 }, { hash: '#/song/demo-blues' }); await pg.waitForSelector('#sTitle'); await pg.click('[data-act=tab][data-tab=audio]');
      await pg.setInputFiles('#file-original', { name: 'o.wav', mimeType: 'audio/wav', buffer: wav(20) }); await pg.waitForFunction(() => Player.duration() > 0);
      await pg.evaluate(() => { location.hash = '#/stage/demo-blues'; }); await pg.waitForSelector('.mpbar .mpvol'); eq(await pg.isVisible('.mpbar .musv'), false);
      await pg.click('.mpvol'); eq(await pg.isVisible('.mpbar .musv'), true); eq(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); await pg.click('.mpvol'); eq(await pg.isVisible('.mpbar .musv'), false);
      eq(pg.errs, []); await pg.context().close();
    });
  } finally { await b.close(); }
};
