// v1.29.0: Bühnen-Nachtmodus – drei Stufen, nur im Auftritt, pro Gerät gemerkt
const { launch, open } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch();
  try {
    await test('Nachtmodus: aus → Nacht → sehr dunkel → aus, schwarzer Hintergrund, nach Neuladen gemerkt, ausserhalb des Auftritts wirkungslos', async () => {
      const pg = await open(b, { width: 1280, height: 800 }, { hash: '#/stage/seed-05' }); await pg.waitForSelector('#bNight');
      const st = () => pg.evaluate(() => ({ c: [1, 2].filter(k => document.body.classList.contains('night' + k)), bg: getComputedStyle(document.body).backgroundColor, tc: document.querySelector('meta[name=theme-color]').content }));
      eq((await st()).c, [], 'Standard aus');
      await pg.click('#bNight'); let r = await st(); eq([r.c, r.bg, r.tc], [[1], 'rgb(0, 0, 0)', '#000000'], 'Stufe 1');
      await pg.click('#bNight'); eq((await st()).c, [2], 'Stufe 2');
      await pg.reload(); await pg.waitForSelector('#bNight'); eq((await st()).c, [2], 'nach Neuladen gemerkt');
      await pg.evaluate(() => { location.hash = '#/song/seed-05'; }); await pg.waitForSelector('#chordOut'); r = await st();
      eq([r.c, r.tc], [[], '#0B0D10'], 'im Song-Tab normales Thema');
      await pg.evaluate(() => { location.hash = '#/stage/seed-05'; }); await pg.waitForSelector('#bNight'); eq((await st()).c, [2], 'im Auftritt wieder aktiv');
      await pg.click('#bNight'); eq((await st()).c, [], 'wieder aus');
      eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });
    await test('Handy: Auftritt direkt aus der Liste zeigt das Akkordblatt', async () => {
      const pg = await open(b, { width: 390, height: 844 }); await pg.waitForTimeout(200);
      await pg.evaluate(() => { location.hash = '#/stage/' + Store.data.songs.find(x => x.isDemo).id; });
      await pg.waitForSelector('#stageChords .cpage'); ok(await pg.locator('#stageChords .bar').count() > 0, 'Akkorde sichtbar');
      await pg.context().close();
    });
  } finally { await b.close(); }
};
