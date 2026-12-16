// v1.27.0: Keyboard-Vorlagen sind Teil der synchronisierten Daten und werden geräteübergreifend zusammengeführt
const { launch, open } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch(); const D = { width: 1280, height: 800 };
  try {
    await test('Vorlage wird mit den Daten zusammengeführt; Löschmarke wirkt auf dem anderen Gerät', async () => {
      const pg = await open(b, D, { hash: '#/song/seed-05' });
      const r = await pg.evaluate(() => {
        const t = Store.addTpl('Test', KbdSetup.setup('X', [KbdSetup.zone({ name: 'Z', layers: ['strings'] })]));
        const a = JSON.parse(JSON.stringify(Store.payload()));          // Gerät A: mit Vorlage
        const bb = Object.assign({}, a, { kbdTpl: [] });                  // Gerät B: noch ohne Vorlage
        const inAB = mergeData(a, bb).kbdTpl.some(x => x.id === t.id);
        const inBA = mergeData(bb, a).kbdTpl.some(x => x.id === t.id);
        const del = Object.assign({}, a, { kbdTpl: [], deleted: Object.assign({}, a.deleted, { ['tpl:' + t.id]: Date.now() + 1000 }) });
        const gone = !mergeData(a, del).kbdTpl.some(x => x.id === t.id);
        const back = cleanData(JSON.parse(JSON.stringify(Store.payload()))).kbdTpl.some(x => x.id === t.id);
        Store.removeTpl(t.id);
        return { inAB, inBA, gone, back, afterRemove: Store.tpls().some(x => x.id === t.id) };
      });
      eq([r.inAB, r.inBA, r.gone, r.back, r.afterRemove], [true, true, true, true, false], 'Abgleich, Löschen, Speichern');
      await pg.context().close();
    });
  } finally { await b.close(); }
};
