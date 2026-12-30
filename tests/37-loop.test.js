// v1.32.1: Loop mit kurzem Stem (Ausschnitt) und mit trägen Sprüngen im Audio (Tablet)
const { launch, open, wav } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch(); const D = { width: 1200, height: 800 };
  const load = async (pg, list) => { await pg.waitForSelector('#sTitle'); await pg.click('[data-act=tab][data-tab=audio]');
    for (const [slot, sec, hz] of list) { await pg.setInputFiles('#file-' + slot, { name: slot + '.wav', mimeType: 'audio/wav', buffer: wav(sec, 8000, hz) }); await pg.waitForFunction(s => Player.tracks[s] && Player.tracks[s].el.duration > 0, slot); } };
  try {
    await test('Kurzer Stem endet vor B: Er spielt in jedem Loop-Durchgang wieder, auch nach −5 s', async () => {
      const pg = await open(b, D, { hash: '#/song/seed-01' }); await load(pg, [['original', 8, 220], ['keys', 1, 330]]);
      await pg.evaluate(() => { const s = App.current(); s.loop = { a: 0, b: 1.3 }; window.__n = 0; const f = Player.seek.bind(Player); Player.seek = t => { window.__n++; f(t); }; Player.play(); });
      for (const n of [1, 2, 3]) {
        await pg.waitForFunction(n => window.__n >= n && Player.time() > 0.3 && Player.time() < 0.8, n);
        const r = await pg.evaluate(() => { const k = Player.tracks.keys.el; return [k.paused, k.ended, Math.abs(k.currentTime - Player.time()) < 0.25]; });
        eq(r, [false, false, true], 'Durchgang ' + (n + 1));
      }
      await pg.evaluate(() => { App.current().loop = { a: null, b: null }; }); await pg.waitForFunction(() => Player.time() > 1.6);
      ok(await pg.evaluate(() => Player.tracks.keys.el.paused), 'Ausschnitt ist zu Ende'); await pg.evaluate(() => Player.seek(0.2)); await pg.waitForTimeout(250);
      eq(await pg.evaluate(() => Player.tracks.keys.el.paused), false, 'nach Zurückspringen wieder hörbar');
      await pg.evaluate(() => { Player.pause(); Player.seek(0.1); }); await pg.waitForTimeout(150); eq(await pg.evaluate(() => Object.values(Player.tracks).map(t => t.el.paused)), [true, true], 'in der Pause startet nichts');
      eq(pg.errs, []); await pg.context().close();
    });
    await test('Loop bis zum Dateiende springt zurück statt zu stoppen', async () => {
      const pg = await open(b, D, { hash: '#/song/seed-01' }); await load(pg, [['original', 1, 220]]);
      await pg.evaluate(() => { App.current().loop = { a: 0.2, b: Player.duration() }; Player.play(); }); await pg.waitForTimeout(2600);
      eq(await pg.evaluate(() => [Player.playing, Player.tracks.original.el.paused]), [true, false]); await pg.context().close();
    });
    await test('Träge Sprünge (300 ms, wie am Tablet): Nach dem Loop kommt die zweite Spur zur Ruhe, statt endlos neu zu springen', async () => {
      const pg = await open(b, D, { hash: '#/song/seed-01' }); await pg.waitForSelector('#sTitle');
      const r = await pg.evaluate(() => {
        // Attrappe eines Audio-Elements mit simulierter Uhr: Nach einem Sprung bleibt der Ton lag ms lang aus
        let now = 0; const mk = lag => ({ duration: 200, pos: 0, until: 0, jumps: 0, silent: 0, paused: false, ended: false, playbackRate: 1, get seeking() { return now < this.until; }, get currentTime() { return this.pos; }, set currentTime(v) { this.pos = v; this.until = now + lag; this.jumps++; }, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; }, step(dt) { if (this.seeking) this.silent += dt; else this.pos += dt / 1000; } });
        const A = mk(50), B = mk(300), keep = [Player.tracks, Player.playing, performance.now], s = App.current(); B.duration = 199;
        Player.tracks = { original: { el: A }, bass: { el: B } }; Player.playing = true; s.loop = { a: 0, b: 15 }; performance.now = () => now;
        const run = ms => { for (let e = now + ms; now < e; now += 20) { A.step(20); B.step(20); if (now % 60 === 0) Player.tick(); } };
        run(15100); B.silent = 0; B.jumps = 0; run(10000); const out = { silent: B.silent, jumps: B.jumps, drift: Math.abs(A.pos - B.pos) };
        [Player.tracks, Player.playing] = keep; performance.now = keep[2]; s.loop = { a: null, b: null }; return out;
      });
      ok(r.silent < 1500 && r.jumps <= 4, 'stumm ' + r.silent + ' ms, Sprünge ' + r.jumps); ok(r.drift < 0.1, 'Abstand ' + r.drift.toFixed(3)); await pg.context().close();
    });
  } finally { await b.close(); }
};
