// v1.30.0: MIDI-Trainer – Prüfung der Griffe, Wartemodus, Fehlerzählung, Mit Musik (Zeitleiste), Schliessen
const { launch, open, wav } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch(); const D = { width: 1280, height: 800 };
  const demo = async (pg, chords, extra) => {
    await pg.evaluate(([c, x]) => { const s = Store.data.songs.find(q => q.isDemo); s.chords = c; Object.assign(s, x || {}); location.hash = '#/song/' + s.id; }, [chords, extra]);
    await pg.waitForSelector('[data-act=trainer]');
  };
  const on = (pg, ...n) => pg.evaluate(a => a.forEach(x => Keys.onMsg([0x90, x, 90])), n), off = (pg, ...n) => pg.evaluate(a => a.forEach(x => Keys.onMsg([0x80, x, 0])), n);
  const cur = pg => pg.locator('#trCur').textContent();
  try {
    await test('Griffprüfung: Umkehrungen, Slash-Bass, fehlende Quinte/Grundton, fremde Töne, eine Hand', async () => {
      const pg = await open(b, D);
      const r = await pg.evaluate(() => { const c = (n, h, hd = 'b') => { const x = trCheck(parseChord(n), h, hd, 48); return [x.ok, x.l, x.r]; };
        return { inv:c('E', [40, 59, 64, 68]), noBass:c('E', [59, 64, 68]), wrongBass:c('E', [41, 59, 64, 68]), slash:c('D/F#', [42, 62, 66, 69]), slashRoot:c('D/F#', [38, 62, 66, 69]),
          sev:c('A7', [33, 61, 67]), sevR:c('A7', [61, 67], 'r'), sevR2:c('A7', [57, 61, 67], 'r'), tri:c('A', [33, 57, 61]), extra:c('E', [40, 59, 64, 68, 69]), min:c('Em', [40, 59, 64, 68]), left:c('Bb', [34], 'l'), oct:c('Bb', [34, 46], 'l') }; });
      eq(r, { inv:[true, true, true], noBass:[false, false, true], wrongBass:[false, false, true], slash:[true, true, true], slashRoot:[false, false, true],
        sev:[true, true, true], sevR:[false, true, false], sevR2:[true, true, true], tri:[false, true, false], extra:[false, true, false], min:[false, true, false], left:[true, true, true], oct:[true, true, true] });
      await pg.context().close();
    });
    await test('Warten: geht erst beim richtigen Griff weiter, gebundenes Spiel ist kein Fehler, falscher Ton zählt, Auswertung und Schliessen', async () => {
      const pg = await open(b, D); await demo(pg, '[Intro]\n| E | E | A |\n[Refrain]\n| B7 | E | (x2)');
      await pg.click('[data-act=trainer]'); await pg.waitForSelector('#trCur');
      eq(await cur(pg), 'E'); ok(/Intro · 1 \/ 6/.test(await pg.locator('.trinfo').textContent()), 'gleiche Nachbarn zusammengefasst, x2 ausgeschrieben: ' + await pg.locator('.trinfo').textContent());
      ok(await pg.locator('.trk .want').count() === 4, 'Griffvorschlag 3 rechts + 1 links');
      await on(pg, 40, 59, 64); eq(await cur(pg), 'E', 'unvollständig: bleibt'); ok(/fehlt: G#/.test(await pg.locator('#trMsg').textContent()), 'Hinweis fehlender Ton');
      await on(pg, 68); eq(await cur(pg), 'A', 'weiter');
      await on(pg, 45, 57, 61); await off(pg, 40, 59, 68); eq(await cur(pg), 'B7', 'gebunden gewechselt');
      await off(pg, 45, 57, 61, 64); await on(pg, 36); ok(/Falsch: C/.test(await pg.locator('#trMsg').textContent()), 'falscher Ton'); ok(await pg.locator('.trk .bad').count() === 1, 'rot markiert');
      await off(pg, 36); await on(pg, 35, 63, 69); eq(await cur(pg), 'E', 'B7 ohne Quinte und Grundton');
      await off(pg, 35, 63, 69); await pg.keyboard.press('ArrowRight'); eq(await cur(pg), 'B7', 'übersprungen');
      await on(pg, 35, 63, 66, 69); await off(pg, 35, 63, 66, 69); await on(pg, 40, 59, 64, 68);
      ok(/4 \/ 6/.test(await pg.locator('.trbig').textContent()), 'Auswertung: ' + await pg.locator('.trbig').textContent());
      ok(/B7/.test(await pg.locator('.trw').textContent()), 'B7 unter den schwierigen');
      await pg.click('[data-tr=weak]'); ok(/schwierige Wechsel/.test(await pg.locator('.trinfo').textContent()), 'Schwierige üben');
      await pg.keyboard.press('Escape'); eq(await pg.locator('#trainer').count(), 0, 'geschlossen'); eq(await pg.evaluate(() => Keys.held.size), 0, 'keine hängenden Töne');
      eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });
    await test('Einstellungen: Abschnitt, Hände, Klang aus, Transponieren; «Mit Musik» gesperrt ohne Zeitleiste; ohne Akkorde kein Start', async () => {
      const pg = await open(b, D); await demo(pg, '[Intro]\n| E |\n[Refrain]\n| B7 | E |', { transpose:-2 });
      await pg.click('[data-act=trainer]'); await pg.waitForSelector('#trCur'); eq(await cur(pg), 'D', 'transponiert');
      ok(await pg.locator('[data-tr=mode][data-v=music]').isDisabled(), 'Mit Musik gesperrt');
      await pg.selectOption('#trSect', { label:'Refrain' }); eq(await cur(pg), 'A7');
      await pg.click('[data-tr=hands][data-v=l]'); await pg.click('[data-tr=snd]'); await on(pg, 45); eq(await cur(pg), 'D', 'nur links: Basston genügt');
      eq(await pg.evaluate(() => Keys.held.size), 0, 'Klang der App aus: kein Ton'); await off(pg, 45);
      await pg.evaluate(() => { history.back(); location.hash = '#/'; }); await pg.waitForTimeout(150); eq(await pg.locator('#trainer').count(), 0, 'Songwechsel schliesst');
      await demo(pg, ''); await pg.click('[data-act=trainer]'); eq(await pg.locator('#trainer').count(), 0); await pg.context().close();
    });
    await test('Mit Musik: Wechsel der Zeitleiste werden als getroffen oder verpasst gewertet, am Ende Auswertung', async () => {
      const pg = await open(b, D); await demo(pg, '| E | A |', { transpose:0, bpm:240, tl:{ ev:[[0.2, 'E'], [1.2, 'A'], [2.2, 'B']] } });
      await pg.click('[data-act=tab][data-tab=audio]'); await pg.waitForTimeout(400);   // Laden der Spuren (IndexedDB) abwarten
      await pg.setInputFiles('#file-original', { name:'t.wav', mimeType:'audio/wav', buffer:wav(3) });
      await pg.waitForFunction(() => !!Player.master() && Player.duration() > 0, null, { timeout:5000 });
      await pg.click('[data-act=tab][data-tab=noten]'); await pg.click('[data-act=trainer]'); await pg.click('[data-tr=mode][data-v=music]'); await pg.click('[data-tr=play]');
      await pg.waitForFunction(() => Trainer.mi === 0); await on(pg, 40, 59, 64, 68);
      await pg.waitForFunction(() => Trainer.mi === 1); await off(pg, 40, 59, 64, 68);
      await pg.waitForFunction(() => Trainer.mi === 2); await on(pg, 35, 59, 63, 66);
      await pg.waitForSelector('.trbig', { timeout:8000 });
      eq(await pg.evaluate(() => [...Trainer.music.score.entries()]), [[0, 'ok'], [1, 'miss'], [2, 'ok']]);
      ok(/2 \/ 3/.test(await pg.locator('.trbig').textContent())); eq(pg.errs, []); await pg.context().close();
    });
  } finally { await b.close(); }
};
