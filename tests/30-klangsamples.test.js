// v1.25.2: Streicher- und Bass-Samples (VSCO 2 CE, CC0), Vorladen und Synth-Ersatz bei noch fehlendem Download
const { launch, open } = require('./fixture.js');
const fs = require('fs'), path = require('path');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch(); const D = { width: 1280, height: 800 };
  try {
    await test('Sample-Gitter: jede Datei für Streicher und Bass existiert, Lizenzen liegen bei', async () => {
      const pg = await open(b, D);
      const files = await pg.evaluate(() => { const o = new Set(); for (const i of ['strings', 'bassRock', 'bassFlat', 'bassJF', 'bassJV', 'bassJR', 'bassJP']) for (let m = 21; m <= 108; m++) o.add(Sound.smpFile(i, m).url); return [...o]; });
      const root = path.join(__dirname, '..');
      eq(files.filter(f => !fs.existsSync(path.join(root, f))), [], 'fehlende Dateien');
      ok(fs.existsSync(path.join(root, 'samples/strings/LICENSE.txt')) && ['bassRock', 'bassFlat', 'bassJF', 'bassJV', 'bassJR', 'bassJP'].every(d => fs.existsSync(path.join(root, 'samples', d, 'LICENSE.txt'))));
      eq(await pg.evaluate(() => [Sound.smpFile('strings', 73).base, Sound.smpFile('strings', 73).url]), [72, 'samples/strings/C4.mp3']);
      await pg.context().close();
    });
    await test('Live-Ton ohne geladenes Sample startet sofort mit Synth-Ersatz; danach wird das Sample genutzt', async () => {
      const pg = await open(b, D, { hash: '#/song/seed-05' });
      await pg.waitForFunction(() => typeof Keys !== 'undefined');
      const r = await pg.evaluate(async () => {
        Sound.ac(); const out = {};
        out.notReady = !Sound.ready('strings', 60);
        const g = await Sound.live('strings', 60, 0.3); out.gotNode = !!g; out.srcs = g && g._srcs ? g._srcs.length : 0;
        out.synthUsed = !!(g && g._srcs && g._srcs.length === 3);   // Synth-Ersatz hat drei Oszillatoren
        await Sound.buf('strings', 60); out.readyAfter = Sound.ready('strings', 60);
        const g2 = await Sound.live('strings', 60, 0.3); out.sampleUsed = !!(g2 && g2._srcs && g2._srcs.length === 1);
        return out;
      });
      ok(r.notReady, 'Sample ist vor dem ersten Anschlag noch nicht geladen');
      ok(r.gotNode && r.synthUsed, 'Ersatz-Klang startet sofort');
      ok(r.readyAfter && r.sampleUsed, 'nach dem Laden kommt das Sample');
      await pg.context().close();
    });
    await test('Vorladen: Setup mit Streichern lädt die Dateien im Hintergrund', async () => {
      const pg = await open(b, D, { hash: '#/song/seed-05' });
      await pg.waitForFunction(() => typeof Keys !== 'undefined');
      await pg.evaluate(async () => { Sound.ac(); const s = App.current(); const k = KbdSetup.get(s); k.setups[k.cur].zones = [KbdSetup.zone({ name:'Alles', lo:21, hi:108, layers:['strings'] })]; Keys.warm(s); });
      await pg.waitForFunction(() => Sound.smp.strings.size >= 11, null, { timeout: 15000 });
      ok(await pg.evaluate(() => Sound.smp.strings.size >= 11), 'Streicher geladen');
      await pg.context().close();
    });
  } finally { await b.close(); }
};
