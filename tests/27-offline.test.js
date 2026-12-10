// v1.20.0/v1.21.0: Offline-Kopie – Offline-Listen (für alle Geräte) und zuletzt geöffnete Songs werden auf jedem Gerät automatisch geladen
const { launch, open, wav, FakeDrive } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch(); const D = { width: 1280, height: 800 };
  const signIn = async pg => { await pg.click('[data-act=menu]'); await pg.click('[data-act=signIn]'); await pg.waitForFunction(() => !!localStorage.getItem('bt_libId')); await pg.settle(); };
  try {
    await test('Offline: Liste auf B markiert → lädt; Markierung gilt auf A; zuletzt geöffnete Songs; neue Datei nach Abgleich', async () => {
      const drive = new FakeDrive();
      const A = await open(b, D, { drive }); await signIn(A); await A.click('#dlg [data-act=close]');
      await A.evaluate(() => { location.hash = '#/song/seed-01'; }); await A.waitForSelector('#sTitle'); await A.click('[data-act=tab][data-tab=audio]');
      await A.setInputFiles('#file-bass', { name: 'bass.wav', mimeType: 'audio/wav', buffer: wav(2, 8000, 110) }); await A.waitForFunction(() => Player.tracks.bass);
      await A.evaluate(() => { const l = Store.addList('Setliste Test'); Store.setMembers(l, ['seed-01', 'seed-02']); });
      await A.syncNow(); await A.waitForFunction(() => !!App.current().stems.bass.driveId, null, { timeout: 20000 }); await A.syncNow();
      const B = await open(b, D, { drive }); await signIn(B); await B.click('#dlg [data-act=close]');
      const lid = await B.evaluate(() => Store.data.lists.find(l => l.name === 'Setliste Test').id);
      await B.evaluate(id => { location.hash = '#/'; App.filter = id; UI.counts(); UI.listItems(); }, lid);
      await B.waitForSelector('[data-act=listOffline]');
      eq(await B.getAttribute('[data-act=listOffline]', 'aria-pressed'), 'false');
      await B.click('[data-act=listOffline]');
      await B.waitForFunction(async () => { const r = await IDB.get(stemKey('seed-01', 'bass')); return !!(r && r.blob); }, null, { timeout: 20000 });
      await B.waitForFunction(() => !Offline.busy && /2 von 2 Songs vollständig/.test(document.querySelector('#offStat').textContent), null, { timeout: 10000 });
      eq(await B.evaluate(id => Store.list(id).offline, lid), true);
      // Markierung in der Listenübersicht
      await B.evaluate(() => { App.filter = 'lists'; UI.counts(); });
      ok(/⤓ offline/.test(await B.locator('.lcard', { hasText: 'Setliste Test' }).innerText()), 'Liste als offline markiert');
      // Neue Datei auf A → nach Abgleich auf B automatisch geladen
      await A.setInputFiles('#file-nobass', { name: 'nobass.wav', mimeType: 'audio/wav', buffer: wav(2, 8000, 220) }); await A.waitForFunction(() => Player.tracks.nobass);
      await A.syncNow(); await A.waitForFunction(() => !!App.current().stems.nobass.driveId, null, { timeout: 20000 }); await A.syncNow();
      await B.syncNow();
      await B.waitForFunction(async () => { const r = await IDB.get(stemKey('seed-01', 'nobass')); return !!(r && r.blob); }, null, { timeout: 20000 });
      // Markierung kommt per Abgleich auf A (gilt für alle Geräte)
      await B.syncNow(); await A.syncNow();
      eq(await A.evaluate(() => Offline.ids()), [lid], 'Offline-Liste auch auf A');
      // Zuletzt geöffnet: A lädt Audio zu seed-05 (nicht in der Liste) und öffnet den Song → B lädt es automatisch
      await A.evaluate(() => { location.hash = '#/song/seed-05'; }); await A.waitForFunction(() => App.songId === 'seed-05'); await A.click('[data-act=tab][data-tab=audio]');
      await A.setInputFiles('#file-original', { name: 'o.wav', mimeType: 'audio/wav', buffer: wav(2, 8000, 330) }); await A.waitForFunction(() => Player.tracks.original);
      ok(await A.evaluate(() => !!Store.data.recent['seed-05']), 'als geöffnet gemerkt');
      await A.syncNow(); await A.waitForFunction(() => !!Store.get('seed-05').stems.original.driveId, null, { timeout: 20000 }); await A.syncNow();
      await B.syncNow();
      await B.waitForFunction(async () => { const r = await IDB.get(stemKey('seed-05', 'original')); return !!(r && r.blob); }, null, { timeout: 20000 });
      ok(await B.evaluate(() => Offline.recentIds().includes('seed-05')), 'B kennt «zuletzt geöffnet» von A');
      // Älter als 14 Tage zählt nicht
      eq(await B.evaluate(() => Object.keys(cleanRecent({ a: Date.now() - 15 * 86400000, b: Date.now() }))), ['b']);
      // Menü zeigt Gesamtstand
      await B.click('[data-act=menu]'); await B.waitForFunction(() => /Songs vollständig/.test((document.querySelector('#offAll') || {}).textContent || ''), null, { timeout: 10000 }); await B.click('#dlg [data-act=close]');
      // Ausschalten
      await B.evaluate(id => { App.filter = id; UI.counts(); UI.listItems(); }, lid); await B.click('[data-act=listOffline]');
      await B.waitForFunction(() => Offline.ids().length === 0); await B.syncNow(); await A.syncNow(); eq(await A.evaluate(() => Offline.ids()), [], 'Aus gilt auch auf A');
      eq(A.errs, []); eq(B.errs, []); eq(B.csp, []);
      await A.context().close(); await B.context().close();
    });
  } finally { await b.close(); }
};
