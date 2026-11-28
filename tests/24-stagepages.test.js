// v1.17.1: Auftrittsmodus – Akkordblatt als A4-Seiten, Doppelseite bei mehreren Seiten, eine Seite mittig, Blättern dann nächster Song
const { launch, open } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch();
  const block = ['Am                 F            C', 'Lorem ipsum dolor sit amet, consectetur adipiscing.', '     Am            F', 'Sed do eiusmod tempor incididunt'];
  const long = Array.from({ length: 14 }, (_, k) => ['[Teil ' + (k + 1) + ']', ...block, ...block].join('\n')).join('\n\n');
  try {
    await test('Auftritt: A4 (1:√2), eine Seite mittig; lang → Doppelseite, Blättern, dann nächster Song; zurück = letzte Seite', async () => {
      const pg = await open(b, { width: 1600, height: 900 }, { hash: '#/song/seed-12' }); await pg.waitForSelector('#sTitle');
      await pg.evaluate(() => { const s = App.current(); s.chords = '[Intro]\n| Am | F |'; s.notes = ''; Store.touch(s); location.hash = '#/stage/seed-12'; });
      await pg.waitForSelector('#stageChords .cpage');
      const r1 = await pg.evaluate(() => { const p = document.querySelector('.cpage').getBoundingClientRect(), w = document.querySelector('#stageChords').getBoundingClientRect(); return [document.querySelectorAll('.cpage').length, Math.round(p.height / p.width * 100), Math.round((p.left + p.width / 2) - (w.left + w.width / 2))]; });
      eq(r1[0], 1); ok(Math.abs(r1[1] - 141) <= 1, 'A4-Verhältnis: ' + r1[1]); ok(Math.abs(r1[2]) <= 2, 'mittig: ' + r1[2]);
      await pg.evaluate(t => { const s = App.current(); s.chords = t; Store.touch(s); UI.stage(); }, long);
      await pg.waitForSelector('#stageChords .cpage');
      const n = await pg.evaluate(() => ChordPages.pages.length); ok(n >= 3, 'mehrere Seiten: ' + n);
      eq(await pg.evaluate(() => [ChordPages.per, document.querySelectorAll('.cpage').length, document.querySelector('.cpnum').textContent]), [2, 2, '1 / ' + n]);
      ok(await pg.evaluate(() => [...document.querySelectorAll('.cpage')].every(p => p.querySelector('.chordview').scrollHeight <= p.clientHeight)), 'nichts läuft über');
      ok(await pg.evaluate(() => [...document.querySelectorAll('.cpage .chordview')].every(c => !c.lastElementChild.classList.contains('sect'))), 'kein Titel allein am Seitenende');
      const id0 = await pg.evaluate(() => App.songId);
      await pg.keyboard.press('PageDown'); eq(await pg.evaluate(() => [ChordPages.at, App.songId]), [2, id0], 'nächste Doppelseite');
      for (let k = 0; k < 10 && await pg.evaluate(i => App.songId === i, id0); k++) await pg.keyboard.press('PageDown');
      // zurück zum Song: letzte Seite
      const id1 = await pg.evaluate(() => App.songId);
      if (id1 !== id0) { await pg.keyboard.press('PageUp'); await pg.waitForFunction(i => App.songId === i, id0); eq(await pg.evaluate(() => ChordPages.at), Math.floor((n - 1) / 2) * 2, 'zurück auf letzter Doppelseite'); }
      eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });
    await test('Auftritt am Handy hochkant: eine Seite nach der anderen', async () => {
      const pg = await open(b, { width: 390, height: 844 }, { hash: '#/song/seed-12' }); await pg.waitForSelector('#sTitle');
      await pg.evaluate(t => { const s = App.current(); s.chords = t; s.notes = ''; Store.touch(s); location.hash = '#/stage/seed-12'; }, long);
      await pg.waitForSelector('#stageChords .cpage');
      eq(await pg.evaluate(() => [ChordPages.per, document.querySelectorAll('.cpage').length]), [1, 1]);
      ok(await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'kein Überlauf');
      eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });
  } finally { await b.close(); }
};
