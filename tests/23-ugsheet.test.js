// v1.17.0: Akkordblatt im UG-Format (Akkordzeile über Textzeile) – Darstellung, Spalten, Transponieren, Abschnitte, Bassline
// Testtext frei erfunden (keine echten Songtexte im Repository).
const { launch, open } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch();
  const SHEET = [
    '[Intro]', 'Am  F  C    x4', '', '[Verse 1]',
    'Am                 F            C',
    'Lorem ipsum dolor sit amet, consectetur adipiscing.',
    '     Am            F',
    'Sed do eiusmod tempor incididunt',
    'Ut labore et dolore magna aliqua.',
    '', '[Chorus]', '[ch]G[/ch]   F', '(Quis nostrud)'
  ].join('\n');
  try {
    await test('UG-Blatt: Akkord über der Silbe, Text ohne Akkorde, Abschnitte, x4, Transponieren, Bassline aus den Akkorden', async () => {
      const pg = await open(b, { width: 390, height: 844 }, { hash: '#/song/seed-12' }); await pg.waitForSelector('#sTitle');
      await pg.evaluate(t => { const s = App.current(); s.chords = t; s.transpose = 0; Store.touch(s); UI.chords(); }, SHEET);
      eq(await pg.evaluate(() => [...document.querySelectorAll('#chordOut .sect')].map(x => x.textContent)), ['Intro', 'Verse 1', 'Chorus']);
      eq(await pg.locator('#chordOut .lyr').count(), 3, 'drei Akkord-über-Text-Zeilen');
      const segs = await pg.evaluate(() => [...document.querySelectorAll('#chordOut .lyr')[1].querySelectorAll('.lseg')].map(x => [x.querySelector('.lch').textContent.trim(), x.querySelector('.ltx').textContent]));
      eq(segs, [['', 'Sed '], ['Am', 'do eiusmod '], ['F', 'tempor incididunt']], 'an den Spalten geteilt, Wörter bleiben ganz');
      eq(await pg.evaluate(() => document.querySelector('#chordOut .lyl').textContent), 'Ut labore et dolore magna aliqua.');
      eq(await pg.evaluate(() => [...document.querySelectorAll('#chordOut .lyr')[2].querySelectorAll('.lch')].map(x => x.textContent.trim())), ['G', 'F'], '[ch]-Markierung entfernt');
      eq(await pg.evaluate(() => parseChords(App.current().chords).filter(r => r.t === 'flow' && r.ly == null).map(r => r.rep)), ['4'], 'x4 = Wiederholung');
      // Transponieren +2: Akkorde ändern sich, Text bleibt
      await pg.evaluate(() => { const s = App.current(); s.transpose = 2; Store.touch(s); UI.chords(); });
      eq(await pg.evaluate(() => [...document.querySelectorAll('#chordOut .lyr')[0].querySelectorAll('.lch')].map(x => x.textContent.trim())), ['Bm', 'G', 'D']);
      ok(/Lorem ipsum/.test(await pg.locator('#chordOut .lyr').first().innerText()));
      ok(await pg.evaluate(() => !!document.querySelector('#chordOut .lyr .chd[data-ch="Bm"]')), 'Akkord antippbar');
      // v1.17.1: Text ausblenden → nur Akkorde (als Folge), wieder einblenden; bleibt gespeichert; auch im Auftritt
      ok(await pg.locator('#bLyr').isVisible(), 'Knopf «Text» sichtbar');
      await pg.click('#bLyr');
      eq(await pg.evaluate(() => [document.querySelectorAll('#chordOut .lyr, #chordOut .lyl').length, document.querySelectorAll('#chordOut .fc').length > 6, /Lorem/.test(document.querySelector('#chordOut').textContent), Store.data.settings.lyrics]), [0, true, false, false]);
      await pg.evaluate(() => { location.hash = '#/stage/seed-12'; }); await pg.waitForSelector('#stageChords .cpage');
      eq(await pg.evaluate(() => [/Lorem/.test(document.querySelector('#stageChords').textContent), document.querySelector('.shead [data-act=lyrics]').getAttribute('aria-pressed')]), [false, 'false']);
      await pg.click('.shead [data-act=lyrics]'); await pg.waitForSelector('#stageChords .lyr');
      await pg.evaluate(() => { location.hash = '#/song/seed-12'; }); await pg.waitForSelector('#sTitle');
      eq(await pg.evaluate(() => Store.data.settings.lyrics), true);
      // Bassline-Vorschlag nutzt die Akkorde
      eq(await pg.evaluate(() => bassSuggest(App.current(), 'root5').length > 20), true);
      // kein seitlicher Überlauf am Handy
      ok(await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'kein Überlauf');
      // altes Format unverändert
      await pg.evaluate(() => { const s = App.current(); s.chords = '[Intro]\n| A7 | D7 |\nNur Orgel, leise'; s.transpose = 0; Store.touch(s); UI.chords(); });
      eq(await pg.evaluate(() => [document.querySelectorAll('#chordOut .bar').length, document.querySelectorAll('#chordOut .lyr, #chordOut .lyl').length]), [2, 0]);
      ok(await pg.locator('#bLyr').isHidden(), 'ohne Liedtext kein Knopf');
      eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });
  } finally { await b.close(); }
};
