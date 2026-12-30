// v1.23.0: Akkord-Zeitleiste – Einklopfen aus dem Akkordblatt, Anzeige läuft mit, Antippen springt, Bearbeiten, Einrasten, Transponieren
const { launch, open, wav } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch();
  try {
    await test('Zeitleiste: Einklopfen, Mitlaufen, Antippen, Bearbeiten, Einrasten, Transponieren, Abgleich-Daten', async () => {
      const pg = await open(b, { width: 1280, height: 800 }, { hash: '#/song/seed-01' }); await pg.waitForSelector('#sTitle');
      await pg.evaluate(() => { const s = App.current(); s.chords = '[Intro]\n| Am | F |  (x2)\n[Verse]\nC  G'; s.transpose = 0; s.bpm = 120; s.grid.offset = 0; Store.touch(s); UI.chords(); UI.tl(); });
      eq([await pg.locator('#tlCard [data-act=tlRec]').count(), await pg.evaluate(() => document.querySelector('#tlCard').offsetHeight < 50)], [0, true], 'v1.35.0: eingeklappt'); await pg.click('#tlCard [data-act=tlFold]');
      ok(await pg.locator('#tlCard [data-act=tlRec]').isDisabled(), 'ohne Audio gesperrt');
      await pg.evaluate(() => { const s = App.current(); s.chords = Array.from({ length: 80 }, () => '| Am | F |').join('\n'); Store.touch(s); UI.chords(); window.scrollTo(0, 2000); }); await pg.waitForTimeout(200);
      ok(await pg.evaluate(() => { const r = document.querySelector('#tlCard').getBoundingClientRect(), tb = document.querySelector('#main .tabs').getBoundingClientRect(); return r.top >= tb.bottom - 1 && r.top < tb.bottom + 20; }), 'auch ohne Wechsel oben fixiert');
      await pg.evaluate(() => { const s = App.current(); s.chords = '[Intro]\n| Am | F |  (x2)\n[Verse]\nC  G'; Store.touch(s); UI.chords(); window.scrollTo(0, 0); });
      eq(await pg.evaluate(() => tlSeq(App.current())), ['Am', 'F', 'Am', 'F', 'C', 'G'], 'Folge mit Wiederholung');
      await pg.click('[data-act=tab][data-tab=audio]');
      await pg.setInputFiles('#file-original', { name: 'o.wav', mimeType: 'audio/wav', buffer: wav(8, 8000, 220) }); await pg.waitForFunction(() => Player.tracks.original);
      await pg.click('[data-act=tab][data-tab=noten]'); await pg.waitForSelector('#tlCard [data-act=tlRec]:not([disabled])');
      await pg.click('#tlCard [data-act=tlRec]');
      // v1.25.1: zuerst Bedienung ohne Abspielen, dann Start mit Einzähler (1 Takt bei 120 BPM ≈ 2 s)
      eq(await pg.evaluate(() => [Player.playing, Player.counting]), [false, false]);
      ok(await pg.locator('[data-act=tlGo]').isVisible(), 'Start-Knopf'); ok(await pg.locator('[data-act=tlTap]').isDisabled(), 'Tippen vor dem Start gesperrt');
      await pg.click('[data-act=tlGo]'); await pg.waitForFunction(() => Player.counting);
      ok(/Einzählen/.test(await pg.innerText('#tlCard')), 'Einzählen angezeigt');
      await pg.waitForFunction(() => Player.playing && !Player.counting, null, { timeout: 6000 });
      await pg.waitForFunction(() => !document.querySelector('[data-act=tlTap]').disabled);
      { const tx = await pg.innerText('[data-act=tlTap]'); ok(/Wechsel ▸\s*Am/.test(tx), 'Tipp-Knopf: ' + tx); }
      await pg.waitForTimeout(400); await pg.click('[data-act=tlTap]');
      await pg.waitForTimeout(400); await pg.keyboard.press('Space');                 // Leertaste = Wechsel (F)
      await pg.waitForTimeout(300); await pg.click('[data-act=tlPick][data-c="C"]');  // abweichend: C antippen
      await pg.click('[data-act=tlUndo]');                                           // C wieder weg
      await pg.waitForTimeout(300); await pg.click('[data-act=tlTap]');                // Am
      await pg.click('[data-act=tlDone]');
      const ev = await pg.evaluate(() => App.current().tl.ev);
      eq(ev.map(e => e[1]), ['Am', 'F', 'Am']); ok(ev[0][0] < ev[1][0] && ev[1][0] < ev[2][0], 'Zeiten aufsteigend ' + JSON.stringify(ev));
      // Mitlaufen + Antippen springt
      await pg.evaluate(() => Player.pause());
      await pg.click('.tlc[data-i="1"]'); await pg.waitForTimeout(100);
      eq(await pg.evaluate(() => [document.querySelector('#tlCur').textContent, document.querySelector('.tlc.cur').dataset.i]), ['F', '1']);
      { const nx = await pg.textContent('#tlNext'); ok(/Am/.test(nx), 'nächster Akkord: ' + nx); } ok(await pg.locator('#tlKb svg').count() === 1, 'Griff');
      // v1.23.1: bleibt beim Scrollen oben
      await pg.evaluate(() => { const s = App.current(); s.chords = Array.from({ length: 80 }, (_, i) => '| Am | F | C | G |').join('\n'); Store.touch(s); UI.chords(); window.scrollTo(0, 2000); });
      await pg.waitForTimeout(200);
      ok(await pg.evaluate(() => { const r = document.querySelector('#tlCard').getBoundingClientRect(), tb = document.querySelector('#main .tabs').getBoundingClientRect(); return document.querySelector('#tlCard').classList.contains('tlfix') && r.top >= tb.bottom - 1 && r.top < tb.bottom + 20; }), 'Zeitleiste fixiert unter den Tabs');
      await pg.evaluate(() => window.scrollTo(0, 0));
      // Transponieren +2
      await pg.evaluate(() => { const s = App.current(); s.transpose = 2; Store.touch(s); UI.tl(); });
      await pg.waitForFunction(() => document.querySelector('#tlCur').textContent === 'G', null, { timeout: 3000 });
      await pg.evaluate(() => { const s = App.current(); s.transpose = 0; Store.touch(s); UI.tl(); });
      // Bearbeiten: Zeit setzen, Akkord ändern, einrasten (120 BPM → 0,5 s), löschen
      await pg.click('[data-act=tlEdit]'); await pg.waitForSelector('#tlForm');
      await pg.fill('.tlrow[data-i="0"] .tlt', '0:01.2'); await pg.locator('.tlrow[data-i="0"] .tlt').dispatchEvent('change');
      await pg.fill('.tlrow[data-i="1"] .tlch', 'Dm7'); await pg.locator('.tlrow[data-i="1"] .tlch').dispatchEvent('change');
      ok(await pg.evaluate(() => App.current().tl.ev.some(e => e[1] === 'Dm7')), 'Akkord geändert');
      await pg.click('#tlForm [data-v=snap]');
      ok(await pg.evaluate(() => App.current().tl.ev.every(e => Math.abs(e[0] * 2 - Math.round(e[0] * 2)) < 1e-6)), 'auf halbe Sekunden eingerastet');
      ok(await pg.evaluate(() => App.current().tl.ev.some(e => e[0] === 1)), '1,2 s → 1,0 s');
      const n = await pg.locator('.tlrow').count(); await pg.click('.tlrow[data-i="0"] [data-v=del]'); eq(await pg.locator('.tlrow').count(), n - 1);
      await pg.fill('.tlrow[data-i="0"] .tlch', 'xyz'); await pg.locator('.tlrow[data-i="0"] .tlch').dispatchEvent('change');
      ok(await pg.evaluate(() => App.current().tl.ev.every(e => e[1] !== 'xyz')), 'ungültiger Akkord abgelehnt');
      await pg.click('#tlForm [type=submit]');
      // Daten bereinigt und im Song (Abgleich)
      eq(await pg.evaluate(() => cleanTl({ ev: [[3, 'C'], [1, 'Am'], [-1, 'G'], [2, '<b>'], [4, 'N.C.']] })), [[1, 'Am'], [3, 'C'], [4, 'N.C.']]);
      ok(await pg.evaluate(() => JSON.stringify(Store.snapshot()).includes('"tl":{"ev":[[')), 'im Abgleich enthalten');
      eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });
  } finally { await b.close(); }
};
