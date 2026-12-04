// Kein Google-Fenster beim Üben (v1.18.0)
const { launch, open } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch();
  try {
    await test('Auth: Tippen in der Liste erneuert, im offenen Song nicht', async () => {
      const pg = await open(b, { width: 1280, height: 800 }); await pg.waitForSelector('.sbfoot');
      const prep = () => pg.evaluate(() => { window.__rq = 0; Cloud.tokenClient = { requestAccessToken() { window.__rq++; } }; Cloud.token = null; Cloud.exp = 0; Cloud.busy = false; Cloud.cooldown = 0; LS.set('hadlogin', '1'); });
      await prep(); await pg.mouse.click(3, 400); await pg.waitForTimeout(200);
      eq(await pg.evaluate(() => [window.__rq, Cloud.practiceBusy()]), [1, false]);
      await pg.evaluate(() => { location.hash = '#/song/seed-12'; }); await pg.waitForSelector('#sTitle'); await pg.waitForTimeout(150);
      await prep(); await pg.mouse.click(3, 400); await pg.waitForTimeout(200);
      eq(await pg.evaluate(() => [window.__rq, Cloud.practiceBusy()]), [0, true]);
      eq(pg.errs, []); eq(pg.csp, []); await pg.context().close();
    });
  } finally { await b.close(); }
};
