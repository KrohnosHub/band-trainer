// v1.24.0: Keyboard-Setup – Setups pro Song, Zonen mit Layern, Übernahme aus dem alten Sound-Feld, Leiste im Auftrittsmodus, Editor
const { launch, open } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch(); const D = { width: 1280, height: 800 };
  try {
    await test('Keyboard-Setup: Noten lesen, Daten bereinigen, altes Sound-Feld übernehmen, Stimmen je Taste', async () => {
      const pg = await open(b, D);
      const r = await pg.evaluate(() => {
        const k = KbdSetup.fromSound({ split: 'C3', left: 'Synth-Bass', right: 'Hammond-Orgel', drawbars: '', notes: '' });
        const dirty = cleanKbd({ cur: 9, setups: [{ name: 'x', zones: [{ lo: 70, hi: 40, layers: ['piano', 'gibtsnicht', 'organ'], oct: 5, vol: 3 }] }] });
        const one = cleanKbd({ setups: [{ zones: [] }] });
        return {
          n: [parseNote('C3'), parseNote('F#3'), parseNote('Bb2'), parseNote('H9'), parseNote('C4')],
          k, dirty, one, nulls: [cleanKbd(null), cleanKbd({ setups: [] }), cleanKbd('x')],
          hi: KbdSetup.voices(k.setups[0], 60, 127), lo: KbdSetup.voices(k.setups[0], 30, 100), none: KbdSetup.voices(k.setups[0], 10, 100),
        };
      });
      eq(r.n, [48, 54, 46, null, 60], 'Notennamen');
      eq(r.k.setups[0].zones.map(z => [z.name, z.lo, z.hi, z.layers]), [['Links', 21, 47, ['bassRock']], ['Rechts', 48, 108, ['hammond']]], 'Übernahme Split C3');
      eq(r.dirty.cur, 0, 'ungültiger Index → 0');
      const z = r.dirty.setups[0].zones[0];
      eq([z.lo, z.hi, z.oct, z.vol, z.layers], [40, 70, 0, 0.8, ['piano', 'organ']], 'Bereich getauscht, Oktave/Lautstärke/Layer bereinigt');
      eq(r.one.setups[0].zones, [], 'leeres Setup bleibt gültig');
      eq(r.nulls, [null, null, null], 'Müll wird verworfen');
      eq(r.hi.map(v => [v.zi, v.inst, v.m]), [[1, 'hammond', 60]], 'Rechts-Zone mit Hammond');
      eq(r.lo.map(v => [v.zi, v.inst, v.m]), [[0, 'bassRock', 30]], 'Links-Zone mit Synth-Bass');
      eq(r.none, [], 'Taste außerhalb aller Zonen: kein Klang');
      eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });

    await test('Keyboard-Setup im Auftrittsmodus: Leiste zeigt Setup, ‹ › wechseln ohne Songwechsel', async () => {
      const pg = await open(b, D, { hash: '#/stage/seed-05' }); await pg.waitForSelector('.kbdchip');
      await pg.evaluate(() => {
        const s = App.current();
        s.kbd = { cur: 0, setups: [{ id: 'a', name: 'Strophe', zones: [KbdSetup.zone({ name: 'Z' })] }, { id: 'b', name: 'Refrain', zones: [] }] };
        Store.touch(s); UI.stage();
      });
      ok(/Strophe/.test(await pg.locator('.kbdname').textContent()), 'erstes Setup angezeigt');
      await pg.click('.kbdc [data-act=kbdStep][data-d="1"]'); await pg.waitForTimeout(100);
      ok(/Refrain/.test(await pg.locator('.kbdname').textContent()), 'zum nächsten Setup gewechselt');
      eq(await pg.evaluate(() => App.current().kbd.cur), 1, 'Auswahl gespeichert');
      await pg.click('.kbdc [data-act=kbdStep][data-d="1"]'); await pg.waitForTimeout(100);
      eq(await pg.evaluate(() => App.current().kbd.cur), 0, 'Rundlauf');
      eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });

    await test('Keyboard-Setup-Editor: Layer, Zone und Setup anlegen, speichern', async () => {
      const pg = await open(b, D, { hash: '#/song/seed-05' }); await pg.waitForSelector('#sTitle');
      await pg.click('#sDet summary'); await pg.click('[data-act=kbdEdit]'); await pg.waitForSelector('#kbdForm');
      const before = await pg.evaluate(() => App.current().kbd.setups[0].zones.length);
      await pg.locator('#kbdForm .kzone[data-i="0"] [data-f=layer][data-k=organ]').check(); await pg.waitForTimeout(100);
      eq(await pg.evaluate(() => App.current().kbd.setups[0].zones[0].layers.includes('organ')), true, 'Layer gespeichert');
      await pg.click('#kbdForm [data-v=zoneAdd]'); await pg.waitForTimeout(100);
      eq(await pg.evaluate(() => App.current().kbd.setups[0].zones.length), before + 1, 'Zone angelegt');
      await pg.click('#kbdForm [data-v=setAdd]'); await pg.waitForTimeout(100);
      eq(await pg.evaluate(() => [App.current().kbd.setups.length, App.current().kbd.cur]), [2, 1], 'Setup angelegt und gewählt');
      await pg.fill('#kbdSetName', 'Solo'); await pg.waitForTimeout(100);
      eq(await pg.evaluate(() => App.current().kbd.setups[1].name), 'Solo', 'Name gespeichert');
      eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });
    await test('Neue Klänge (v1.25.0): Synthese-Stimmen und Hammond-Presets klingen ohne Samples, Layer kombinierbar', async () => {
      const pg = await open(b, D, { hash: '#/stage/seed-05' }); await pg.waitForSelector('.kbdchip');
      await pg.click('.kbdchip'); await pg.click('#kbdPop [data-act=kbdOn]'); await pg.waitForTimeout(200);
      const r = await pg.evaluate(async () => {
        const out = {}, names = Object.keys(KEY_INST);
        for (const inst of names) {
          const g = await Sound.live(inst, 52, 0.3);
          out[inst] = !!(g && g._srcs && g._srcs.length > 0);
          Sound.release(Promise.resolve(g));
        }
        const setup = { zones: [KbdSetup.zone({ lo: 21, hi: 108, layers: ['strings', 'bassRock', 'hammondJ'] })] };
        out.layers = KbdSetup.voices(setup, 60, 100).map(v => v.inst);
        out.names = names;
        return out;
      });
      eq(r.names, ['piano', 'epiano', 'wurli', 'organ', 'hammond', 'hammondJ', 'hammondR', 'hammondB', 'bassRock', 'bassFlat', 'bassJF', 'bassJV', 'bassJR', 'bassJP', 'strings', 'choir'], 'Klangliste');
      r.names.forEach(n => ok(r[n], 'Klang spielt: ' + n));
      eq(r.layers, ['strings', 'bassRock', 'hammondJ'], 'Layer in der Reihenfolge der Zone');
      eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });
    await test('MIDI-Nachrichten: Note an/aus, Sustain-Pedal hält, Panic stoppt alles (mit Audio-Kontext)', async () => {
      const pg = await open(b, D, { hash: '#/stage/seed-05' }); await pg.waitForSelector('.kbdchip');
      await pg.click('.kbdchip'); await pg.click('#kbdPop [data-act=kbdOn]'); await pg.waitForTimeout(200);
      const r = await pg.evaluate(() => {
        const out = {};
        out.ctx = !!Sound.ctx;
        Keys.onMsg([0x90, 60, 100]); out.heldOn = Keys.held.has(60) && Keys.held.get(60).length;
        Keys.onMsg([0x80, 60, 0]); out.heldOff = Keys.held.has(60);
        Keys.onMsg([0xB0, 64, 127]); Keys.onMsg([0x90, 62, 90]); Keys.onMsg([0x80, 62, 0]); out.pedalSustained = Keys.sustained.length;
        Keys.onMsg([0xB0, 64, 0]); out.afterPedal = Keys.sustained.length;
        Keys.onMsg([0x90, 64, 90]); Keys.onMsg([0xB0, 123, 0]); out.panicHeld = Keys.held.size;
        out.last = Keys.lastTxt;
        return out;
      });
      ok(r.ctx, 'Audio-Kontext gestartet');
      ok(r.heldOn >= 1, 'Note gehalten: ' + r.heldOn);
      eq(r.heldOff, false, 'Note losgelassen');
      eq(r.pedalSustained, 1, 'Pedal hält den Ton');
      eq(r.afterPedal, 0, 'Pedal los → Ton ausgeklungen');
      eq(r.panicHeld, 0, 'Panic leert alle Haltestellen');
      ok(/^E4 → /.test(r.last), 'Anzeige: ' + r.last);
      eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });
  } finally { await b.close(); }
};
