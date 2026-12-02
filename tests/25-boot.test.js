// v1.17.6: Startfehler → Notseite statt weissem Bildschirm; «Ohne letzten Stand starten»; Fehler beim nächsten Start gemeldet;
const { launch, open } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch();
  try {
    await test('Start: Fehler in init → Notseite; danach normaler Start mit Hinweis', async () => {
      const pg = await open(b, { width: 1280, height: 800 });
      await pg.addInitScript(() => { if (sessionStorage.getItem('boom') === '1') { const o = EventTarget.prototype.addEventListener; EventTarget.prototype.addEventListener = function (t, ...a) { if (this === document && t === 'keydown') throw new Error('Testfehler beim Start'); return o.call(this, t, ...a); }; } });
      await pg.evaluate(() => sessionStorage.setItem('boom', '1'));
      pg.errs.length = 0; await pg.reload(); await pg.waitForSelector('#bootReload');
      ok(/Testfehler beim Start/.test(await pg.innerText('body')), 'Fehler angezeigt');
      eq(await pg.evaluate(() => localStorage.getItem('bt_bootErr')), 'Testfehler beim Start');
      await pg.evaluate(() => sessionStorage.removeItem('boom'));
      await pg.click('#bootClean'); await pg.waitForSelector('#songList', { state: 'attached' }); await pg.waitForTimeout(1200);
      ok(/letzten Start ist ein Fehler/.test(await pg.innerText('body')), 'Hinweis beim nächsten Start');
      eq(await pg.evaluate(() => localStorage.getItem('bt_bootErr')), null);
      eq(pg.csp, []); await pg.context().close();
    });
  } finally { await b.close(); }
};
