// v1.19.0: Netzstatus-Pille – Online bei erreichbarer Anfrage, Offline bei Fehler/offline-Ereignis, wieder Online; Nachsynchronisieren
const { launch, open } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch();
  try {
    await test('Netzstatus: Online/Offline je nach echter Anfrage, offline-Ereignis, Rückkehr; am Handy im Song-Kopf', async () => {
      const pg = await open(b, { width: 1280, height: 800 });
      let up = true;
      await pg.context().route(/^https:\/\/www\.googleapis\.com\/drive\/v3\/about/, r => up ? r.fulfill({ status: 200, body: '{}' }) : r.abort());
      await pg.evaluate(() => netCheck()); await pg.waitForFunction(() => NET.shown);
      eq(await pg.evaluate(() => [NET.ok, document.querySelector('.sidetop [data-net]').className, document.querySelector('.sidetop [data-net]').textContent]), [true, 'net on', 'Online']);
      up = false; await pg.evaluate(() => netCheck());
      eq(await pg.evaluate(() => [NET.ok, document.querySelector('.sidetop [data-net]').className, document.querySelector('.sidetop [data-net]').textContent]), [false, 'net off', 'Offline']);
      ok(/Hotspot/.test(await pg.getAttribute('.sidetop [data-net]', 'title')));
      // Rückkehr mit offenen Änderungen → Abgleich angestossen
      up = true; await pg.evaluate(() => { localStorage.setItem('bt_dirty', '1'); window.__syncs = 0; Cloud.canSync = () => true; Cloud.syncAll = async () => { window.__syncs++; }; });
      await pg.evaluate(() => netCheck());
      eq(await pg.evaluate(() => [NET.ok, window.__syncs]), [true, 1]);
      await pg.evaluate(() => dispatchEvent(new Event('offline'))); eq(await pg.evaluate(() => document.querySelector('.sidetop [data-net]').textContent), 'Offline');
      eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
      const m = await open(b, { width: 390, height: 844 }, { hash: '#/song/seed-12' }); await m.waitForSelector('#sTitle');
      ok(await m.locator('#main .top [data-net]').isVisible(), 'am Handy im Song-Kopf sichtbar (als Punkt)');
      ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'kein Überlauf');
      eq(m.errs, []); eq(m.csp, []); await m.context().close();
    });
  } finally { await b.close(); }
};
