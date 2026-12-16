// v1.26.0: Mixer je Klang und Gesamtregler, Halbton, Anschlagbereich, MIDI-Kanal, Program Change, Pedal, Stummschalten, Speichern
const { launch, open } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch(); const D = { width: 1280, height: 800 };
  try {
    await test('Mixer: Gesamt, Klangregler, Halbton, Anschlagbereich und Stummschalten wirken auf die Stimmen; alles bleibt nach Bereinigung erhalten', async () => {
      const pg = await open(b, D, { hash: '#/song/seed-05' });
      const r = await pg.evaluate(() => {
        const s = App.current(), k = KbdSetup.get(s), st = k.setups[k.cur];
        st.master = 0.5;
        st.zones = [KbdSetup.zone({ name:'A', lo:21, hi:108, tr:2, vlo:40, vhi:100, layers:['piano', 'strings'], lv:{ strings:0.5 }, loff:['piano'], vol:1 })];
        const none = KbdSetup.voices(st, 60, 127).length;            // Anschlag 127 liegt außerhalb 40–100
        const v = KbdSetup.voices(st, 60, 80);                        // nur Streicher (Klavier stumm), Halbton +2
        const c = cleanKbd(JSON.parse(JSON.stringify(k))), cs = c.setups[k.cur];
        return { none, v: v.map(x => [x.inst, x.m, +x.vol.toFixed(4)]), exp: +((80 / 127) * 0.5 * 0.5).toFixed(4),
          master: cs.master, lv: cs.zones[0].lv, loff: cs.zones[0].loff, tr: cs.zones[0].tr, vr: [cs.zones[0].vlo, cs.zones[0].vhi] };
      });
      eq(r.none, 0, 'Anschlag außerhalb des Bereichs spielt nicht');
      eq(r.v, [['strings', 62, r.exp]], 'Stimme mit Halbton, Klangregler und Gesamtregler');
      eq([r.master, r.lv, r.loff, r.tr, r.vr], [0.5, { strings: 0.5 }, ['piano'], 2, [40, 100]], 'Bereinigung behält alle neuen Felder');
      await pg.context().close();
    });
    await test('MIDI: Kanalfilter, Program Change wählt Setup, Pedal abschaltbar', async () => {
      const pg = await open(b, D, { hash: '#/song/seed-05' });
      const r = await pg.evaluate(() => {
        Sound.ac();
        const s = App.current(), k = KbdSetup.get(s), st = k.setups[k.cur];
        st.zones = [KbdSetup.zone({ name:'A', lo:21, hi:108, layers:['strings'] })];
        st.mch = 2; Keys.onMsg([0x90, 60, 100]); const ch1 = Keys.held.has(60);   // Kanal 1: gefiltert
        Keys.onMsg([0x91, 62, 100]); const ch2 = Keys.held.has(62);              // Kanal 2: durch
        Keys.onMsg([0x81, 62, 0]);
        k.setups.push(KbdSetup.setup('B', [KbdSetup.zone({ name:'Z', layers:['strings'] })]));
        Keys.onMsg([0xC1, 1]); const pcCur = k.cur;                         // Program 1 = Setup 2, Kanal 2 (Filter steht auf Kanal 2)
        k.cur = 0; st.mch = 0; st.pedal = false; Keys.onMsg([0xB0, 64, 127]); const pedalOff = Keys.pedal;
        st.pedal = true; Keys.onMsg([0xB0, 64, 127]); const pedalOn = Keys.pedal; Keys.setPedal(false);
        return { ch1, ch2, pcCur, pedalOff, pedalOn };
      });
      eq([r.ch1, r.ch2], [false, true], 'Kanalfilter');
      eq(r.pcCur, 1, 'Program Change wählt Setup 2');
      eq([r.pedalOff, r.pedalOn], [false, true], 'Pedal ein/aus je Setup');
      await pg.context().close();
    });
    await test('Editor: Gesamtregler und Klangregler speichern; Stumm-Leiste schaltet einen Klang je Zone', async () => {
      const pg = await open(b, D, { hash: '#/song/seed-05' });
      await pg.evaluate(() => { const s = App.current(), k = KbdSetup.get(s); k.setups[k.cur].zones = [KbdSetup.zone({ name:'Z', lo:21, hi:108, layers:['piano', 'strings'] })]; Dialogs.kbdEdit(s); });
      await pg.waitForSelector('#kbdMaster');
      await pg.evaluate(() => { const i = document.getElementById('kbdMaster'); i.value = '0.4'; i.dispatchEvent(new Event('input', { bubbles: true })); });
      await pg.evaluate(() => { const i = document.querySelector('input[data-f=lv][data-k=strings]'); i.value = '0.6'; i.dispatchEvent(new Event('input', { bubbles: true })); });
      const st = await pg.evaluate(() => { const k = KbdSetup.get(App.current()), st = k.setups[k.cur]; return [st.master, st.zones[0].lv.strings]; });
      eq(st, [0.4, 0.6], 'Gesamt und Klangregler gespeichert');
      await pg.evaluate(() => { document.getElementById('dlg').close(); });
      const bar = await pg.evaluate(() => { const s = App.current(); const k = KbdSetup.get(s); const st = k.setups[k.cur]; st.zones[0].loff = ['strings']; return KbdSetup.bar(s); });
      ok(/data-act="kbdLoff"[^>]*data-k="piano"[^>]*class="kbdlt on"|class="kbdlt on"[^>]*data-k="piano"/.test(bar) && /data-k="strings"[^>]*aria-pressed="false"|aria-pressed="false"[^>]*data-k="strings"/.test(bar), 'Leiste zeigt Stumm-Zustand');
      await pg.context().close();
    });
  } finally { await b.close(); }
};
