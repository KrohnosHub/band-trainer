// v1.31.0: Mini-Player im Auftritt und im Notenblatt-Vollbild
const { launch, open, wav } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch();
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  const load = async (pg, slots, id = 'demo-blues') => {
    await pg.evaluate(i => { location.hash = '#/song/' + i; }, id); await pg.waitForSelector('#sTitle'); await pg.click('[data-act=tab][data-tab=audio]'); await pg.waitForFunction(() => Player.song && !Player.loading);
    for (const s of slots) { await pg.setInputFiles('#file-' + s, { name:s + '.wav', mimeType:'audio/wav', buffer:wav(20) }); await pg.waitForFunction(x => Player.tracks[x] && Player.duration() > 0, s); }
  };
  try {
    await test('Auftritt: abspielen, Spur und Tempo wählen, Position, Loop, Taste M; Leertaste blättert weiterhin; Wechsel zum Song läuft weiter', async () => {
      const pg = await open(b, { width: 1280, height: 800 }); await load(pg, ['original', 'nobass']);
      await pg.evaluate(() => { location.hash = '#/stage/demo-blues'; }); await pg.waitForSelector('.stage .mpplay');
      await pg.click('.mpplay'); await pg.waitForFunction(() => Player.playing && Player.time() > 0.2);
      eq(await pg.evaluate(() => document.activeElement === document.body), true, 'Fokus weg vom Knopf (Pedal)');
      await pg.selectOption('.mptrk', 'nobass'); eq(await pg.evaluate(() => { const m = App.current().mix; return [m.original.on, m.nobass.on, Player.playing]; }), [false, true, true]);
      await pg.selectOption('.mprate', '75'); eq(await pg.evaluate(() => [Player.rate, Player.tracks.nobass.el.playbackRate]), [0.75, 0.75]);
      await pg.evaluate(() => { const k = document.querySelector('.mpsk'); k.value = 10; k.dispatchEvent(new Event('input', { bubbles:true })); k.dispatchEvent(new Event('change', { bubbles:true })); });
      ok(await pg.evaluate(() => Math.abs(Player.time() - 10) < 0.8), 'Position');
      await pg.click('.mpbar [data-act=loopA]'); await pg.evaluate(() => Player.seek(14)); await pg.click('.mpbar [data-act=loopB]');
      ok(/0:1\d–0:14/.test(await pg.locator('.mpbar [data-act=loopClr]').innerText()), 'Loop angezeigt'); await pg.click('.mpbar [data-act=loopClr]'); eq(await pg.evaluate(() => App.current().loop), { a:null, b:null });
      await pg.keyboard.press('m'); eq(await pg.evaluate(() => Player.playing), false, 'M pausiert'); await pg.keyboard.press('m'); await pg.waitForFunction(() => Player.playing);
      await pg.keyboard.press(' '); ok(await pg.evaluate(() => Player.playing || App.songId !== 'demo-blues'), 'Leertaste steuert nicht den Player');
      await pg.evaluate(() => { location.hash = '#/stage/demo-blues'; }); await pg.waitForSelector('.mpplay');
      if (!await pg.evaluate(() => Player.playing)) { await pg.waitForFunction(() => Player.duration() > 0); await pg.click('.mpplay'); await pg.waitForFunction(() => Player.playing); }
      await pg.evaluate(() => { location.hash = '#/song/demo-blues'; }); await pg.waitForSelector('#sTitle'); ok(await pg.evaluate(() => Player.playing && Player.time() > 0), 'läuft im Song weiter');
      await pg.evaluate(() => { location.hash = '#/stage/seed-05'; }); await pg.waitForFunction(() => App.songId === 'seed-05'); eq(await pg.evaluate(() => [Player.playing, document.querySelector('.mpbar').hidden]), [false, true], 'anderer Song stoppt; ohne Audio keine Leiste');
      eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });
    await test('Ausblenden: runder Knopf, mehr Platz fürs Blatt, gemerkt; Handy ohne Überlauf; stummer Mix startet hörbar', async () => {
      const pg = await open(b, { width: 390, height: 844 }); await load(pg, ['bass']);
      await pg.evaluate(() => { location.hash = '#/stage/demo-blues'; }); await pg.waitForSelector('.mpplay'); await pg.waitForTimeout(150);
      ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'kein Überlauf');
      ok(await pg.evaluate(() => { const c = document.querySelector('.cpage').getBoundingClientRect(), m = document.querySelector('.mpbar').getBoundingClientRect(); return c.bottom <= m.top + 1; }), 'Blatt endet über der Leiste');
      await pg.evaluate(() => { App.current().loop = { a:72, b:134 }; UI.loop(); }); const hb = await pg.evaluate(() => document.querySelector('.mpbar').offsetHeight); ok(hb < 116, 'höchstens zwei Zeilen: ' + hb); await pg.evaluate(() => { App.current().loop = { a:null, b:null }; App.current().mix.bass.on = false; UI.loop(); }); await pg.waitForTimeout(150);
      await pg.click('.mpplay'); await pg.waitForFunction(() => Player.playing); eq(await pg.evaluate(() => App.current().mix.bass.on), true, 'geladene Spur eingeschaltet');
      const h = await pg.evaluate(() => document.querySelector('#stageChords').clientHeight);
      await pg.click('.mpbar [data-act=mpMin]'); await pg.waitForTimeout(150); ok(await pg.evaluate(x => document.querySelector('#stageChords').clientHeight > x + 30, h), 'mehr Platz'); ok(await pg.locator('.mpfab.on').count() === 1, 'Knopf zeigt: läuft');
      await pg.reload(); await pg.waitForSelector('.mpfab'); await pg.click('.mpfab'); await pg.waitForSelector('.mpplay'); eq(pg.errs, []); await pg.context().close();
    });
    await test('Notenblatt-Vollbild: Leiste unten, abspielen, Schliessen lässt die Musik laufen; Datei nur in Drive → Angebot zum Laden', async () => {
      const pg = await open(b, { width: 1280, height: 800 }); await load(pg, ['original']);
      await pg.click('[data-act=tab][data-tab=blaetter]'); await pg.setInputFiles('#sheetFile', { name:'n.png', mimeType:'image/png', buffer:PNG }); await pg.waitForFunction(() => liveSheets(App.current()).length === 1);
      await pg.click('[data-act=sheetOpen]'); await pg.waitForSelector('#viewer .mpplay'); await pg.waitForFunction(() => Viewer.ready);
      ok(await pg.evaluate(() => { const w = document.querySelector('#vWrap').getBoundingClientRect(), m = document.querySelector('.mpbar').getBoundingClientRect(); return w.bottom <= m.top + 1 && Math.abs(m.bottom - innerHeight) < 2; }), 'unten, überdeckt nichts');
      await pg.click('#viewer .mpplay'); await pg.waitForFunction(() => Player.playing && Player.time() > 0.2); ok(await pg.locator('.mpcur').innerText() !== '', 'Zeit');
      await pg.keyboard.press('Escape'); eq(await pg.evaluate(() => [!!Viewer.el, Player.playing]), [false, true]);
      await pg.evaluate(() => { const s = Store.get('seed-06'); s.stems.nobass = { name:'x.mp3', size:1000, type:'audio/mpeg', u:1, driveId:'abc' }; location.hash = '#/stage/seed-06'; });
      await pg.waitForSelector('[data-act=mpLoad]'); eq(pg.errs, []); await pg.context().close();
    });
  } finally { await b.close(); }
};
