// v1.35.0: Keyboard-Setup als ein Knopf (Song, Auftritt, Notenblatt), Schnellwahl entfernt
const { launch, open, pdf } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T; const b = await launch();
  const prep = async pg => { await pg.waitForSelector('#sTitle'); await pg.click('[data-act=tab][data-tab=blaetter]'); await pg.evaluate(() => { document.querySelector('#sheetAdd').open = true; }); await pg.setInputFiles('#sheetFile', { name: 'Bass.pdf', mimeType: 'application/pdf', buffer: pdf(3) }); await pg.waitForFunction(() => liveSheets(App.current()).length === 1);
    await pg.evaluate(() => { const s = App.current(), z = (n, l, a, b) => KbdSetup.zone({ name: n, layers: l, lo: a, hi: b }); s.kbd = { cur: 0, setups: [KbdSetup.setup('Strophe', [z('Links', ['bassRock'], 21, 52), z('Rechts', ['hammondR', 'hammondJ'], 53, 108)]), KbdSetup.setup('Solo', [z('Alles', ['piano'], 21, 108)])] }; Store.touch(s); UI.kbd(); }); };
  try {
    await test('Notenblatt zeigt das aktuelle Setup; Panel wechselt Setup und Klänge, Esc schliesst nur das Panel', async () => {
      const pg = await open(b, { width: 1200, height: 800 }, { hash: '#/song/seed-05' }); await prep(pg);
      await pg.evaluate(() => Viewer.open(App.current(), liveSheets(App.current())[0])); await pg.waitForFunction(() => Viewer.pageCv);
      eq(await pg.innerText('.viewer .kbdname'), 'Strophe'); eq(await pg.innerText('.viewer .kbdchip small'), 'E-Bass Rock | Hammond Rock + Hammond Jazz');
      await pg.click('.viewer .kbdchip'); await pg.click('#kbdPop [data-act=kbdLoff][data-k=hammondJ]'); eq(await pg.innerText('.viewer .kbdchip small'), 'E-Bass Rock | Hammond Rock');
      await pg.click('#kbdPop [data-act=kbdSet][data-i="1"]'); eq(await pg.innerText('.viewer .kbdname'), 'Solo'); await pg.keyboard.press('Escape');
      eq(await pg.evaluate(() => [!!document.querySelector('#kbdPop'), !!Viewer.el]), [false, true]); eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });
    await test('Auftritt: Setupwechsel lädt das Blatt nicht neu (Seite bleibt), Kopfzeile braucht nur eine Zeile, Statuspunkt', async () => {
      const pg = await open(b, { width: 1200, height: 800 }, { hash: '#/song/seed-05' }); await prep(pg);
      await pg.evaluate(() => { const s = App.current(); s.stageSheet = liveSheets(s)[0].id; location.hash = '#/stage/seed-05'; }); await pg.waitForFunction(() => Viewer.stage && Viewer.pageCv);
      await pg.evaluate(() => Viewer.go(1)); await pg.waitForFunction(() => Viewer.el.dataset.page === '2'); await pg.click('.stage [data-act=kbdStep]');
      eq(await pg.evaluate(() => [Viewer.page, document.querySelector('.stage .kbdname').textContent]), [2, 'Solo']); ok(await pg.evaluate(() => document.querySelector('.stage .vbar').getBoundingClientRect().top < 90), 'Blatt beginnt direkt unter der Kopfzeile');
      eq(await pg.getAttribute('.stage .kdot', 'class'), 'kdot '); await pg.click('.stage .kbdchip'); await pg.click('#kbdPop [data-act=kbdOn]'); await pg.waitForFunction(() => document.querySelector('.stage .kdot').className !== 'kdot ');
      await pg.click('#vWrap'); eq(await pg.locator('#kbdPop').count(), 0, 'Tippen daneben schliesst'); eq(pg.errs, []); await pg.context().close();
    });
    await test('Handy: Song, Notenblatt und Auftritt ohne Überlauf, Knopf erreichbar; keine Schnellwahl mehr', async () => {
      const pg = await open(b, { width: 390, height: 844 }, { hash: '#/song/seed-05' }); await prep(pg); const fit = () => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      eq(await pg.locator('[data-act=preset]').count(), 0); await pg.click('.top .kbdchip'); ok(await pg.evaluate(() => { const r = document.querySelector('#kbdPop').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }), 'Panel im Bild'); ok(await fit(), 'Song'); await pg.keyboard.press('Escape');
      await pg.evaluate(() => Viewer.open(App.current(), liveSheets(App.current())[0])); await pg.waitForFunction(() => Viewer.pageCv); ok(await pg.isVisible('.viewer .kbdchip')); ok(await fit(), 'Blatt');
      await pg.evaluate(() => { location.hash = '#/stage/seed-05'; }); await pg.waitForSelector('.stage .kbdchip'); await pg.waitForTimeout(300); ok(await pg.evaluate(() => [...document.querySelectorAll('.stage .shead > *, .stage .shead button')].every(e => { const r = e.getBoundingClientRect(); return !r.width || (r.left >= 0 && r.right <= innerWidth); })), 'Auftritt: alles im Bild'); await pg.context().close();
    });
  } finally { await b.close(); }
};
