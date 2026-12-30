// v1.33.0: Klang-Engine bleibt sauber und erholt sich; Lautstärke je Zone unabhängig; Keyboard-Leiste auf der Songseite
const { launch, open } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch(); const D = { width: 1280, height: 800 };
  const start = async (pg, zones) => { await pg.waitForFunction(() => typeof Keys !== 'undefined' && App.current()); await pg.evaluate(async zs => { const s = App.current(), k = KbdSetup.get(s); k.setups[k.cur].zones = zs.map(z => KbdSetup.zone(z)); Sound.ac(); Keys.warm(s); await Sound.preload('bassRock', 28, 40); }, zones); };
  const Z = [{ name:'Links', lo:21, hi:52, layers:['bassRock', 'hammondR'], vol:.4 }, { name:'Rechts', lo:53, hi:108, layers:['hammondR'], vol:.9 }];
  try {
    await test('Verklungene Töne werden aus der Klang-Engine getrennt; hängendes Pedal ist begrenzt', async () => {
      const pg = await open(b, D, { hash: '#/song/seed-05' }); await start(pg, Z);
      const r = await pg.evaluate(async () => {
        let on = 0, off = 0; const mk = Sound.make.bind(Sound);
        Sound.make = async (...a) => { const g = await mk(...a); on++; const d = g.disconnect.bind(g); g.disconnect = (...x) => { off++; return d(...x); }; return g; };
        for (let i = 0; i < 30; i++) { Keys.on(33 + i % 5, 90); Keys.on(60 + i % 12, 90); await new Promise(r => setTimeout(r, 10)); Keys.off(33 + i % 5); Keys.off(60 + i % 12); }
        await new Promise(r => setTimeout(r, 900)); const o = [on, off];
        Keys.setPedal(true); for (let i = 0; i < 60; i++) { Keys.on(60 + i % 12, 90); Keys.off(60 + i % 12); } Keys.on(60, 90); Keys.off(60); o.push(Keys.sustained.length <= KBD_MAX_SUST + 2); Keys.setPedal(false); return o; });
      eq(r, [90, 90, true]); eq(pg.errs, []); await pg.context().close();
    });
    await test('Gleicher Hammond-Klang in zwei Zonen: jede Zone behält ihre Lautstärke', async () => {
      const pg = await open(b, D, { hash: '#/song/seed-05' }); await start(pg, Z);
      const r = await pg.evaluate(async () => { const zs = KbdSetup.active(App.current()).zones, v = z => Sound._ham['hammondR|' + z.id].v; Keys.on(60, 90); await new Promise(r => setTimeout(r, 60)); const a = v(zs[1]); Keys.on(40, 90); await new Promise(r => setTimeout(r, 60)); return [a === v(zs[1]), v(zs[0]) < v(zs[1])]; });
      eq(r, [true, true]); await pg.context().close();
    });
    await test('Bleibt der Tonausgang stehen, baut die App den Klang selbst neu auf; danach klingt es wieder', async () => {
      const pg = await open(b, D, { hash: '#/song/seed-05' }); await start(pg, Z);
      const r = await pg.evaluate(async () => { const old = Sound.ctx; old.resume = () => Promise.resolve(); await old.suspend(); Sound.check(); Sound.check(); const neu = Sound.ctx !== old; await new Promise(r => setTimeout(r, 300)); Keys.on(60, 90); await new Promise(r => setTimeout(r, 80));
        const o = [neu, Sound.ctx.state, Sound.restarts, Object.values(Sound._ham).some(h => h.on > 0)]; Keys.off(60); Sound.check(); await new Promise(r => setTimeout(r, 300)); Sound.check(); Sound.check(); o.push(Sound.restarts); return o; });
      eq(r, [true, 'running', 1, true, 1]); eq(pg.errs, []); await pg.context().close();
    });
    await test('Songseite: Keyboard-Leiste in jedem Tab – Setup wechseln, bearbeiten, stumm, Leslie; Puffer wählbar', async () => {
      const pg = await open(b, D, { hash: '#/song/seed-05' }); await start(pg, Z);
      await pg.evaluate(() => { const k = KbdSetup.get(App.current()); k.setups.push(KbdSetup.setup('Solo', [KbdSetup.zone({ layers:['piano'] })])); UI.kbd(); });
      for (const t of ['audio', 'blaetter', 'noten']) { await pg.click(`[data-act=tab][data-tab=${t}]`); ok(await pg.isVisible('.top .kbdchip'), t); }
      ok(/E-Bass Rock \+ Hammond Rock \| Hammond Rock/.test(await pg.textContent('.top .kbdchip small')), 'klingende Instrumente'); await pg.click('.top .kbdchip');
      await pg.click('#kbdPop [data-act=leslie]'); eq(await pg.evaluate(() => Sound.leslieFast), true);
      await pg.click('#kbdPop [data-act=kbdLoff] >> nth=0'); eq(await pg.evaluate(() => KbdSetup.active(App.current()).zones[0].loff), ['bassRock']);
      await pg.click('#kbdPop [data-act=kbdSet][data-i="1"]'); ok(/Solo/.test(await pg.textContent('.top .kbdname')));
      await pg.click('#kbdPop [data-act=kbdEdit]'); eq(await pg.locator('#kbdPop').count(), 0); await pg.selectOption('#kbdBuf', 'mittel'); eq(await pg.evaluate(() => [LS.get('kbdBuf'), Sound.restarts]), ['mittel', 1]);
      eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });
  } finally { await b.close(); }
};
