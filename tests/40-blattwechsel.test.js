// v1.34.0: zwischen mehreren Blättern eines Songs wechseln (Blattansicht und Auftritt)
const { launch, open, pdf, png } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T; const b = await launch();
  const on = (pg, id, page) => pg.waitForFunction(([i, p]) => Viewer.el && Viewer.ready && Viewer.pageCv && Viewer.meta.id === i && Viewer.el.dataset.page === String(p), [id, page], { timeout: 20000 });
  const add = async pg => { await pg.waitForSelector('#sTitle'); await pg.click('[data-act=tab][data-tab=blaetter]');
    for (const n of ['Bass', 'Orgelsolo']) { const c = await pg.evaluate(() => liveSheets(App.current()).length); await pg.evaluate(() => { document.querySelector('#sheetAdd').open = true; }); await pg.fill('#shLabel', ''); await pg.setInputFiles('#sheetFile', { name: 'EAGLES - Hotel California _' + n + '.pdf', mimeType: 'application/pdf', buffer: pdf(3) }); await pg.waitForFunction(x => liveSheets(App.current()).length > x, c); }
    return pg.evaluate(() => liveSheets(App.current()).map(x => x.id)); };
  try {
    await test('Kurznamen der Reiter: ohne Interpret, Titel, Endung; eindeutig', async () => {
      const pg = await open(b, { width: 1200, height: 800 });
      eq(await pg.evaluate(() => { const f = (t, a, ...n) => sheetTabs({ title: t, artist: a, sheets: n.map((x, i) => ({ id: 'i' + i, name: x, kind: 'lead' })) }).map(x => x.name); return [
        f('Waiting for the Thunder', 'Blackberry Smoke', 'BLACKBERRY SMOKE - Waiting for the Thunder _Bass.pdf', 'Blackberry Smoke_Waiting for the Thunder - Orgel-Solo.pdf'), f('X', 'Y', 'Scan 1.jpg', 'Scan 2.jpg'), f('Heroes', 'David Bowie', 'Heroes.pdf', 'Heroes.pdf').length === 2 && new Set(f('Heroes', 'David Bowie', 'Heroes.pdf', 'Heroes.pdf')).size]; }), [['Bass', 'Orgel Solo'], ['Scan 1', 'Scan 2'], 2]);
      await pg.context().close();
    });
    await test('Blattansicht: Reiter wechselt, jedes Blatt merkt sich die Seite, Taste B, ein Blatt = Name statt Reiter', async () => {
      const pg = await open(b, { width: 1200, height: 800 }, { hash: '#/song/seed-05' }); const [x, y] = await add(pg);
      await pg.evaluate(i => Viewer.open(App.current(), liveSheets(App.current()).find(m => m.id === i)), x); await on(pg, x, 1);
      eq(await pg.locator('#vSheets button').allInnerTexts(), ['Bass', 'Orgelsolo']); await pg.click('#vNext'); await on(pg, x, 2);
      await pg.click('#vSheets button >> nth=1'); await on(pg, y, 1); eq(await pg.getAttribute('#vSheets button >> nth=1', 'aria-selected'), 'true');
      await pg.click('#vSheets button >> nth=0'); await on(pg, x, 2); await pg.evaluate(() => document.activeElement.blur()); await pg.keyboard.press('b'); await on(pg, y, 1);
      eq(await pg.locator('.viewer').count(), 1); eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });
    await test('Auftritt: Wechsel vorübergehend, gespeichertes Auftrittsblatt bleibt; nach Songwechsel wieder das gespeicherte', async () => {
      const pg = await open(b, { width: 1200, height: 800 }, { hash: '#/song/seed-05' }); const [x, y] = await add(pg);
      await pg.evaluate(i => { const s = App.current(); s.stageSheet = i; Store.touch(s); location.hash = '#/stage/seed-05'; }, x); await on(pg, x, 1);
      await pg.evaluate(() => Viewer.go(1)); await on(pg, x, 2); const u = await pg.evaluate(() => App.current().updatedAt);
      await pg.click('#vSheets button >> nth=1'); await on(pg, y, 1); eq(await pg.evaluate(() => [App.current().stageSheet, App.current().updatedAt, Viewer.alive()]), [x, u, true]);
      await pg.click('#vSheets button >> nth=0'); await on(pg, x, 2); await pg.click('#vSheets button >> nth=1'); await on(pg, y, 1);
      await pg.evaluate(() => { location.hash = '#/stage/seed-06'; }); await pg.waitForFunction(() => App.songId === 'seed-06'); await pg.evaluate(() => { location.hash = '#/stage/seed-05'; }); await on(pg, x, 1);
      eq(pg.errs, []); await pg.context().close();
    });
    await test('Handy: Reiter laufen nicht über', async () => {
      const pg = await open(b, { width: 390, height: 844 }, { hash: '#/song/seed-05' }); const [x] = await add(pg);
      await pg.evaluate(i => Viewer.open(App.current(), liveSheets(App.current()).find(m => m.id === i)), x); await on(pg, x, 1); ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('.vbar').scrollWidth <= innerWidth)); await pg.context().close();
    });
  } finally { await b.close(); }
};
