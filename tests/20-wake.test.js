// v1.15.0: Bildschirm wach halten – Standard pro Gerät (Handy an, PC aus), Knopf schaltet um und merkt sich die Wahl
const { launch, open } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch();
  try {
    await test('Wach: PC standardmässig aus, Knopf schaltet ein und aus, Wahl bleibt nach Neuladen', async () => {
      const pg = await open(b, { width: 1280, height: 800 }); await pg.waitForSelector('.sbfoot .wakebtn');
      eq(await pg.evaluate(() => window.__wake.req), 0, 'am PC kein Wake Lock beim Start');
      eq(await pg.getAttribute('.sbfoot .wakebtn', 'aria-pressed'), 'false');
      await pg.click('.sbfoot .wakebtn'); await pg.waitForTimeout(100);
      ok(await pg.evaluate(() => window.__wake.req >= 1 && !!App.wake), 'eingeschaltet');
      eq(await pg.getAttribute('.sbfoot .wakebtn', 'aria-pressed'), 'true');
      await pg.reload(); await pg.waitForSelector('.sbfoot .wakebtn'); await pg.waitForTimeout(200);
      ok(await pg.evaluate(() => window.__wake.req >= 1 && !!App.wake), 'nach Neuladen weiter an');
      await pg.click('.sbfoot .wakebtn'); await pg.waitForTimeout(100);
      ok(await pg.evaluate(() => !App.wake && window.__wake.rel >= 1), 'ausgeschaltet');
      await pg.evaluate(() => { location.hash = '#/stage/seed-12'; }); await pg.waitForSelector('.stage'); await pg.waitForTimeout(100);
      ok(await pg.evaluate(() => !!App.wake), 'Auftrittsmodus hält trotzdem wach');
      await pg.evaluate(() => { location.hash = '#/song/seed-12'; }); await pg.waitForSelector('#sTitle'); await pg.waitForTimeout(100);
      ok(await pg.evaluate(() => !App.wake), 'nach Auftritt wieder aus');
      eq(await pg.getAttribute('#bWake', 'aria-pressed'), 'false');
      eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });
    await test('Wach: Handy standardmässig an, Seitenleisten-Fusszeile passt', async () => {
      const pg = await open(b, { width: 375, height: 740 }); await pg.waitForSelector('.sbfoot .wakebtn'); await pg.waitForTimeout(200);
      ok(await pg.evaluate(() => window.__wake.req >= 1 && !!App.wake), 'am Handy beim Start wach');
      eq(await pg.getAttribute('.sbfoot .wakebtn', 'aria-pressed'), 'true');
      ok(await pg.evaluate(() => { const f = document.querySelector('.sbfoot'); return f.scrollWidth <= f.clientWidth + 1; }), 'Fusszeile ohne Überlauf');
      eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });
  } finally { await b.close(); }
};
