// v1.15.2: Nach Beenden im Hintergrund (Neustart auf der Startseite) geht es im selben Song, Tab und Notenblatt (Seite) weiter
const { launch, open, pdf } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch(); const M = { width: 390, height: 844 };
  const rendered = (pg, page) => pg.waitForFunction(p => Viewer.el && Viewer.ready && Viewer.pageCv && Viewer.el.dataset.page === String(p), page, { timeout: 20000 });
  try {
    await test('Weitermachen: Song + Tab + Blatt Seite 2 nach Neustart ohne Ziel; Startseite bleibt Startseite; alter Stand verfällt', async () => {
      const pg = await open(b, M, { hash: '#/song/seed-12' }); await pg.waitForSelector('#sTitle');
      await pg.click('[data-act=tab][data-tab=blaetter]');
      await pg.evaluate(() => { document.querySelector('#sheetAdd').open = true; });
      await pg.setInputFiles('#sheetFile', { name: 'Lead.pdf', mimeType: 'application/pdf', buffer: pdf(3) }); await pg.waitForFunction(() => liveSheets(App.current()).length === 1);
      await pg.locator('#sheetList [data-act=sheetOpen]').first().click(); await rendered(pg, 1);
      await pg.click('#vNext'); await rendered(pg, 2);
      await pg.evaluate(() => Resume.save());   // entspricht «App geht in den Hintergrund»
      // Handy beendet die App; beim nächsten Öffnen startet sie auf start_url (ohne #)
      await pg.goto(pg.url().split('#')[0]); await pg.waitForSelector('#songList', { state: 'attached' });
      await rendered(pg, 2);
      eq(await pg.evaluate(() => [location.hash, App.songId, App.tab, Viewer.meta.name]), ['#/song/seed-12', 'seed-12', 'blaetter', 'Lead']);
      // Blatt schliessen, zur Startseite: dann startet sie auch dort
      await pg.click('[data-act=vClose]'); await pg.evaluate(() => { location.hash = '#/'; }); await pg.waitForTimeout(100);
      await pg.evaluate(() => Resume.save());
      await pg.goto(pg.url().split('#')[0]); await pg.waitForSelector('#songList', { state: 'attached' }); await pg.waitForTimeout(200);
      eq(await pg.evaluate(() => App.songId), null, 'Startseite bleibt Startseite');
      // zu alter Stand wird nicht wiederhergestellt
      await pg.evaluate(() => localStorage.setItem('bt_resume', JSON.stringify({ hash: '#/song/seed-12', tab: 'audio', sheet: null, scroll: 0, at: Date.now() - 13 * 3600 * 1000 })));
      await pg.reload(); await pg.waitForSelector('#songList', { state: 'attached' }); await pg.waitForTimeout(200);
      eq(await pg.evaluate(() => App.songId), null, 'nach 13 h nicht mehr');
      // gezielter Link auf anderen Song hat Vorrang
      await pg.evaluate(() => localStorage.setItem('bt_resume', JSON.stringify({ hash: '#/song/seed-12', tab: 'audio', sheet: null, scroll: 0, at: Date.now() })));
      await pg.goto(pg.url().split('#')[0] + '#/song/seed-05'); await pg.waitForSelector('#sTitle'); await pg.waitForTimeout(150);
      eq(await pg.evaluate(() => App.songId), 'seed-05');
      eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });
  } finally { await b.close(); }
};
